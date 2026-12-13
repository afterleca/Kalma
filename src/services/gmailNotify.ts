import { auth, clearGmailAccessToken, getGmailAccessToken } from '../firebase';
import { Order } from '../types';
import { formatCurrency } from '../utils/shopLogic';

export interface AutoEmailStatus {
  configured: boolean;
  reachable: boolean;
  senderHint: string | null;
}

export interface AutoEmailResult {
  ok: boolean;
  skipped?: boolean;
  messageId?: string;
  to?: string;
  error?: string;
}

export interface EmailDraft {
  kind: 'invoice' | 'status';
  orderId: string;
  to: string;
  subject: string;
  html: string;
  targetStatus?: Order['status'];
}

export interface GmailSendResult {
  ok: boolean;
  messageId?: string;
  needsReauth?: boolean;
  error?: string;
}

export const KALMA_LOGO_TOKEN = '__KALMA_LOGO_SRC__';
const KALMA_LOGO_PATH = '/assets/aistudio/1797133209992_7581f070.png';
const KALMA_LOGO_CID = 'kalma-logo@kalma.archive';

const MAILED_INVOICES_KEY = 'kalma_mailed_invoices';
const MAILED_STATUSES_KEY = 'kalma_mailed_statuses';

let cachedLogoBase64: string | null = null;
let logoLoadPromise: Promise<string | null> | null = null;

/**
 * Loads the Kalma KA monogram logo and resizes it cleanly to 160x160 PNG
 * (~8-14 KB) so it embeds reliably as an inline CID image in Gmail
 * and renders sharply in live confirmation previews.
 */
export async function getKalmaLogoBase64(): Promise<string | null> {
  if (cachedLogoBase64) return cachedLogoBase64;
  if (typeof window === 'undefined') return null;

  if (!logoLoadPromise) {
    logoLoadPromise = new Promise<string | null>((resolve) => {
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          try {
            const size = 160;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(null);
              return;
            }
            ctx.clearRect(0, 0, size, size);
            const ratio = Math.min(size / img.width, size / img.height);
            const w = img.width * ratio;
            const h = img.height * ratio;
            ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
            const dataUrl = canvas.toDataURL('image/png');
            const base64 = dataUrl.split(',')[1] || null;
            cachedLogoBase64 = base64;
            resolve(base64);
          } catch {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = KALMA_LOGO_PATH;
      } catch {
        resolve(null);
      }
    });
  }

  return logoLoadPromise;
}

if (typeof window !== 'undefined') {
  void getKalmaLogoBase64();
}

export async function renderDraftHtmlForPreview(draft: EmailDraft): Promise<string> {
  const b64 = await getKalmaLogoBase64();
  if (b64) {
    return draft.html.split(KALMA_LOGO_TOKEN).join(`data:image/png;base64,${b64}`);
  }
  return stripLogoImageTag(draft.html);
}

function stripLogoImageTag(html: string): string {
  return html.replace(/<img[^>]*__KALMA_LOGO_SRC__[^>]*\/?>/gi, '');
}

export function getMailedInvoicesMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(MAILED_INVOICES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function markInvoiceMailed(orderId: string): Record<string, string> {
  const map = getMailedInvoicesMap();
  map[orderId] = new Date().toISOString();
  try {
    localStorage.setItem(MAILED_INVOICES_KEY, JSON.stringify(map));
  } catch {}
  return map;
}

export function getMailedStatusesMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(MAILED_STATUSES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function markStatusMailed(
  orderId: string,
  status: Order['status']
): Record<string, string> {
  const map = getMailedStatusesMap();
  map[orderId] = status;
  try {
    localStorage.setItem(MAILED_STATUSES_KEY, JSON.stringify(map));
  } catch {}
  return map;
}

function escapeHtml(value: unknown): string {
  const str = value == null ? '' : String(value);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function utf8ToBase64Url(str: string): string {
  return utf8ToBase64(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function wrapBase64Lines(b64: string): string {
  return b64.replace(/.{1,76}/g, '$&\r\n').trimEnd();
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function formatDestinationLines(order: Order): string[] {
  const region = [
    order.customer.city,
    order.customer.zilla ? `${order.customer.zilla} Zilla` : '',
    order.customer.postalCode,
  ]
    .filter(Boolean)
    .join(', ');

  return [
    order.customer.address,
    region,
    order.customer.country,
  ].filter(Boolean);
}

function renderGarmentRowsHtml(order: Order): string {
  if (!order.items || order.items.length === 0) {
    return `
      <tr>
        <td style="padding:16px 0;border-bottom:1px solid #E5E1D8;vertical-align:top;">
          <div style="font-size:14px;font-weight:600;color:#0A0A0A;letter-spacing:0.01em;">
            KALMA Archival Allocation
          </div>
          <div style="margin-top:3px;font-family:'Courier New',Courier,monospace;font-size:11px;color:#6E6B65;text-transform:uppercase;letter-spacing:0.06em;">
            ATELIER EDITION &middot; DROP 04
          </div>
        </td>
        <td align="center" style="padding:16px 8px;border-bottom:1px solid #E5E1D8;vertical-align:top;font-family:'Courier New',Courier,monospace;font-size:12px;color:#3E3C38;">
          01
        </td>
        <td align="right" style="padding:16px 0;border-bottom:1px solid #E5E1D8;vertical-align:top;font-family:'Courier New',Courier,monospace;font-size:13px;font-weight:700;color:#0A0A0A;white-space:nowrap;">
          ${escapeHtml(formatCurrency(order.totalUSD, order.currency))}
        </td>
      </tr>
    `;
  }

  return order.items
    .map((item) => {
      const lineTotal = formatCurrency(item.product.priceUSD * item.quantity, order.currency);
      const unitPrice = formatCurrency(item.product.priceUSD, order.currency);
      const qtyPadded = String(item.quantity).padStart(2, '0');
      return `
        <tr>
          <td style="padding:18px 12px 18px 0;border-bottom:1px solid #E5E1D8;vertical-align:top;">
            <div style="font-size:14px;font-weight:600;color:#0A0A0A;line-height:1.35;">
              ${escapeHtml(item.product.name)}
            </div>
            <div style="margin-top:4px;font-family:'Courier New',Courier,monospace;font-size:11px;color:#6E6B65;letter-spacing:0.07em;text-transform:uppercase;">
              ${escapeHtml(item.selectedColor)} &nbsp;/&nbsp; SIZE ${escapeHtml(item.selectedSize)} &nbsp;&middot;&nbsp; ${escapeHtml(unitPrice)} EA
            </div>
          </td>
          <td align="center" style="padding:18px 8px;border-bottom:1px solid #E5E1D8;vertical-align:top;font-family:'Courier New',Courier,monospace;font-size:12px;color:#2E2D2A;white-space:nowrap;">
            ${qtyPadded}
          </td>
          <td align="right" style="padding:18px 0;border-bottom:1px solid #E5E1D8;vertical-align:top;font-family:'Courier New',Courier,monospace;font-size:13px;font-weight:700;color:#0A0A0A;white-space:nowrap;">
            ${escapeHtml(lineTotal)}
          </td>
        </tr>
      `;
    })
    .join('');
}

function buildStationeryShell(opts: {
  documentType: string;
  titleSerif: string;
  leadCopy: string;
  bodyHtml: string;
  order: Order;
}): string {
  const logoImgSrc = cachedLogoBase64
    ? `data:image/png;base64,${cachedLogoBase64}`
    : KALMA_LOGO_TOKEN;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(opts.titleSerif)} — KALMA</title>
</head>
<body style="margin:0;padding:0;background-color:#ECEAE4;color:#111111;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue','Segoe UI',Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#ECEAE4;padding:32px 12px;">
    <tr>
      <td align="center">
        <!-- Main Architectural Paper Sheet -->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:640px;background-color:#FAF9F6;border:1px solid #D6D2C9;">

          <!-- Deep Obsidian Atelier Crest Header -->
          <tr>
            <td style="background-color:#070809;padding:28px 34px;border-bottom:2px solid #070809;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td style="vertical-align:middle;padding-right:14px;">
                          <img src="${logoImgSrc}" alt="KALMA" width="42" height="42" style="display:block;width:42px;height:42px;object-fit:contain;border:0;" />
                        </td>
                        <td style="vertical-align:middle;">
                          <div style="font-size:20px;font-weight:700;letter-spacing:0.28em;color:#FFFFFF;line-height:1;text-transform:uppercase;">
                            KALMA
                          </div>
                          <div style="margin-top:5px;font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:0.2em;color:#8D9992;text-transform:uppercase;">
                            ATELIER &amp; TECHNICAL ARCHIVE
                          </div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <div style="font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:0.18em;color:#8D9992;text-transform:uppercase;">
                      ${escapeHtml(opts.documentType)}
                    </div>
                    <div style="margin-top:4px;font-family:'Courier New',Courier,monospace;font-size:13px;font-weight:700;letter-spacing:0.1em;color:#FFFFFF;">
                      ${escapeHtml(opts.order.orderId)}
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Editorial Serif Heading -->
          <tr>
            <td style="padding:34px 34px 24px;border-bottom:1px solid #E2DED4;">
              <div style="font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:#6E6B65;margin-bottom:10px;">
                DROP 04 // CLIENT DOSSIER &middot; ${escapeHtml(opts.order.date)}
              </div>
              <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:28px;line-height:1.2;color:#0A0A0A;letter-spacing:-0.01em;">
                ${escapeHtml(opts.titleSerif)}
              </h1>
              <p style="margin:12px 0 0;font-size:14px;line-height:1.65;color:#4A4843;">
                ${opts.leadCopy}
              </p>
            </td>
          </tr>

          <!-- Document Body -->
          <tr>
            <td style="padding:28px 34px 34px;">
              ${opts.bodyHtml}
            </td>
          </tr>

          <!-- Understated Couture Colophon Footer -->
          <tr>
            <td style="padding:22px 34px;border-top:1px solid #DCD7CD;background-color:#F2EFE8;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="vertical-align:top;font-family:'Courier New',Courier,monospace;font-size:10px;line-height:1.7;color:#65625C;letter-spacing:0.08em;text-transform:uppercase;">
                    KALMA ARCHIVE &mdash; DHAKA, BANGLADESH<br />
                    WAYBILL REF: <span style="color:#111111;font-weight:700;">${escapeHtml(opts.order.trackingNumber)}</span>
                  </td>
                  <td align="right" style="vertical-align:top;font-family:'Courier New',Courier,monospace;font-size:10px;line-height:1.7;color:#65625C;letter-spacing:0.12em;text-transform:uppercase;">
                    CLIENT RECORD<br />
                    <span style="color:#111111;">${escapeHtml(opts.order.currency)} LEDGER</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildInvoiceEmailDraft(order: Order): EmailDraft {
  const totalFormatted = formatCurrency(order.totalUSD, order.currency);
  const subtotalFormatted = formatCurrency(order.subtotalUSD, order.currency);
  const discountFormatted = formatCurrency(order.discountUSD, order.currency);
  const shippingFormatted =
    order.shippingUSD === 0 ? 'COMPLIMENTARY' : formatCurrency(order.shippingUSD, order.currency);

  const destinationLines = formatDestinationLines(order);
  const paymentLabel = order.paymentLabel || 'Cash on Delivery';
  const paymentStatus =
    order.paymentStatus || (order.paymentMethod === 'cod' ? 'COD · Pay on Delivery' : 'Authorized');
  const settlementHeading =
    order.paymentMethod === 'cod' ? 'Payable Upon Delivery' : 'Total Settled';

  const bodyHtml = `
    <!-- Clean Two-Column Architectural Ledger -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:28px;">
      <tr>
        <td width="50%" style="vertical-align:top;padding-right:18px;">
          <div style="font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:#6E6B65;padding-bottom:8px;border-bottom:1px solid #0A0A0A;margin-bottom:10px;">
            01 / Consignee
          </div>
          <div style="font-size:14px;font-weight:700;color:#0A0A0A;">
            ${escapeHtml(order.customer.fullName)}
          </div>
          <div style="margin-top:4px;font-size:12px;color:#4A4843;word-break:break-all;">
            ${escapeHtml(order.customer.email)}
          </div>
          ${
            order.customer.phone
              ? `<div style="margin-top:2px;font-family:'Courier New',Courier,monospace;font-size:12px;color:#111111;">${escapeHtml(order.customer.phone)}</div>`
              : ''
          }
          <div style="margin-top:8px;font-size:12px;line-height:1.6;color:#595650;">
            ${destinationLines.map((line) => escapeHtml(line)).join('<br />')}
          </div>
        </td>

        <td width="50%" style="vertical-align:top;padding-left:18px;">
          <div style="font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:#6E6B65;padding-bottom:8px;border-bottom:1px solid #0A0A0A;margin-bottom:10px;">
            02 / Dispatch &amp; Payment
          </div>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size:12px;line-height:1.65;color:#4A4843;">
            <tr>
              <td style="color:#6E6B65;padding:1px 0;">Waybill</td>
              <td align="right" style="font-family:'Courier New',Courier,monospace;color:#0A0A0A;font-weight:700;">${escapeHtml(order.trackingNumber)}</td>
            </tr>
            <tr>
              <td style="color:#6E6B65;padding:1px 0;">Courier</td>
              <td align="right" style="color:#111111;">${escapeHtml(order.shippingMethod || 'KALMA Express')}</td>
            </tr>
            <tr>
              <td style="color:#6E6B65;padding:1px 0;">Method</td>
              <td align="right" style="color:#111111;">${escapeHtml(paymentLabel)}</td>
            </tr>
            <tr>
              <td style="color:#6E6B65;padding:1px 0;">Status</td>
              <td align="right" style="color:#111111;font-weight:600;">${escapeHtml(paymentStatus)}</td>
            </tr>
            ${
              order.paymentTxId
                ? `<tr>
                    <td style="color:#6E6B65;padding:1px 0;">TrxID</td>
                    <td align="right" style="font-family:'Courier New',Courier,monospace;color:#0A0A0A;font-weight:700;">${escapeHtml(order.paymentTxId)}</td>
                  </tr>`
                : ''
            }
          </table>
        </td>
      </tr>
    </table>

    <!-- Itemized Garment Schedule -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
      <thead>
        <tr>
          <th align="left" style="padding:0 0 10px;border-bottom:1.5px solid #0A0A0A;font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:#6E6B65;font-weight:400;">
            Garment Allocation
          </th>
          <th align="center" style="padding:0 8px 10px;border-bottom:1.5px solid #0A0A0A;font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:#6E6B65;font-weight:400;">
            Qty
          </th>
          <th align="right" style="padding:0 0 10px;border-bottom:1.5px solid #0A0A0A;font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:#6E6B65;font-weight:400;">
            Amount
          </th>
        </tr>
      </thead>
      <tbody>
        ${renderGarmentRowsHtml(order)}
      </tbody>
    </table>

    <!-- Swiss Right-Aligned Settlement Summary -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:22px;">
      <tr>
        <td width="46%" style="vertical-align:bottom;padding-right:16px;">
          <div style="border-left:2px solid #0A0A0A;padding-left:12px;font-size:11px;line-height:1.6;color:#6E6B65;">
            Inspection-cleared archival pieces.<br />
            Track progress with order reference <strong style="color:#111111;">${escapeHtml(order.orderId)}</strong>.
          </div>
        </td>
        <td width="54%" style="vertical-align:top;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td style="padding:5px 0;font-size:12px;color:#595650;">Subtotal</td>
              <td align="right" style="padding:5px 0;font-family:'Courier New',Courier,monospace;font-size:12px;color:#111111;">
                ${escapeHtml(subtotalFormatted)}
              </td>
            </tr>
            ${
              order.discountUSD > 0
                ? `<tr>
                    <td style="padding:5px 0;font-size:12px;color:#595650;">Archive Privilege</td>
                    <td align="right" style="padding:5px 0;font-family:'Courier New',Courier,monospace;font-size:12px;color:#0F5132;">
                      -${escapeHtml(discountFormatted)}
                    </td>
                  </tr>`
                : ''
            }
            <tr>
              <td style="padding:5px 0 12px;font-size:12px;color:#595650;">Courier Dispatch</td>
              <td align="right" style="padding:5px 0 12px;font-family:'Courier New',Courier,monospace;font-size:12px;color:#111111;">
                ${escapeHtml(shippingFormatted)}
              </td>
            </tr>
            <tr>
              <td style="padding:14px 0 0;border-top:1.5px solid #0A0A0A;font-family:'Courier New',Courier,monospace;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#0A0A0A;font-weight:700;">
                ${escapeHtml(settlementHeading)}
              </td>
              <td align="right" style="padding:14px 0 0;border-top:1.5px solid #0A0A0A;font-family:Georgia,'Times New Roman',serif;font-size:21px;font-weight:400;color:#0A0A0A;white-space:nowrap;">
                ${escapeHtml(totalFormatted)}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `;

  const html = buildStationeryShell({
    documentType: 'OFFICIAL INVOICE',
    titleSerif: 'Archive Purchase Invoice',
    leadCopy: `Prepared for <strong style="color:#0A0A0A;">${escapeHtml(
      order.customer.fullName
    )}</strong>. Your garment allocation is logged in the Kalma registry under order reference <strong style="color:#0A0A0A;">${escapeHtml(
      order.orderId
    )}</strong>.`,
    bodyHtml,
    order,
  });

  return {
    kind: 'invoice',
    orderId: order.orderId,
    to: order.customer.email.trim(),
    subject: `KALMA — Official Invoice (${order.orderId}) · ${totalFormatted}`,
    html,
  };
}

const STATUS_EDITORIAL: Record<
  Order['status'],
  { headline: string; note: string; tag: string }
> = {
  Confirmed: {
    headline: 'Allocation Confirmed',
    note: 'Your order dossier has been verified by the atelier and queued for hardware inspection.',
    tag: 'STAGE 01 · CONFIRMED',
  },
  'In Production': {
    headline: 'Atelier Preparation & QC',
    note: 'Your garments are undergoing seam calibration, metallic hardware inspection, and archival casket packaging.',
    tag: 'STAGE 02 · IN PRODUCTION',
  },
  Dispatched: {
    headline: 'Parcel Dispatched',
    note: 'Your shipment has left the Kalma Dhaka vault and is currently in courier transit to your destination.',
    tag: 'STAGE 03 · IN TRANSIT',
  },
  Delivered: {
    headline: 'Delivery Completed',
    note: 'Courier records confirm your Kalma parcel has arrived safely at the destination address.',
    tag: 'STAGE 04 · DELIVERED',
  },
  Cancelled: {
    headline: 'Allocation Cancelled',
    note: 'This order dossier has been closed in our dispatch terminal. Reply directly to this email if you need atelier assistance.',
    tag: 'STATUS · CANCELLED',
  },
};

export function buildStatusUpdateEmailDraft(
  order: Order,
  nextStatus: Order['status']
): EmailDraft {
  const meta = STATUS_EDITORIAL[nextStatus] || STATUS_EDITORIAL.Confirmed;
  const stages: Array<Exclude<Order['status'], 'Cancelled'>> = [
    'Confirmed',
    'In Production',
    'Dispatched',
    'Delivered',
  ];
  const activeIdx = stages.indexOf(nextStatus as Exclude<Order['status'], 'Cancelled'>);
  const destinationLines = formatDestinationLines(order);

  const milestoneHtml =
    nextStatus === 'Cancelled'
      ? `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #B43232;background-color:#FDF3F3;margin-bottom:26px;">
        <tr>
          <td style="padding:14px 18px;font-family:'Courier New',Courier,monospace;font-size:11px;letter-spacing:0.14em;color:#8E1F1F;text-transform:uppercase;">
            ORDER CANCELLED &mdash; NO FURTHER DISPATCH SCHEDULED
          </td>
        </tr>
      </table>
    `
      : `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:28px;">
        <tr>
          ${stages
            .map((stage, idx) => {
              const reached = activeIdx >= idx;
              const isCurrent = activeIdx === idx;
              return `
                <td width="25%" style="vertical-align:top;padding-right:${idx < 3 ? '8px' : '0'};">
                  <div style="height:2px;background-color:${reached ? '#0A0A0A' : '#DAD6CD'};margin-bottom:10px;"></div>
                  <div style="font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:0.1em;text-transform:uppercase;color:${
                    isCurrent ? '#0A0A0A' : reached ? '#4A4843' : '#9E9A92'
                  };font-weight:${isCurrent ? '700' : '400'};">
                    0${idx + 1}. ${escapeHtml(stage)}
                  </div>
                </td>
              `;
            })
            .join('')}
        </tr>
      </table>
    `;

  const bodyHtml = `
    <!-- Stark Architectural Status Callout -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F3F1EC;border-left:3px solid #0A0A0A;margin-bottom:26px;">
      <tr>
        <td style="padding:18px 22px;">
          <div style="font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#595650;">
            ${escapeHtml(meta.tag)}
          </div>
          <div style="margin-top:6px;font-family:Georgia,'Times New Roman',serif;font-size:21px;color:#0A0A0A;line-height:1.25;">
            ${escapeHtml(meta.headline)}
          </div>
          <div style="margin-top:8px;font-size:13px;line-height:1.65;color:#3E3C38;">
            ${escapeHtml(meta.note)}
          </div>
        </td>
      </tr>
    </table>

    ${milestoneHtml}

    <!-- Consignment Ledger -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:26px;">
      <tr>
        <td width="50%" style="vertical-align:top;padding-right:18px;">
          <div style="font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:#6E6B65;padding-bottom:8px;border-bottom:1px solid #0A0A0A;margin-bottom:10px;">
            Waybill &amp; Carrier
          </div>
          <div style="font-family:'Courier New',Courier,monospace;font-size:14px;font-weight:700;color:#0A0A0A;letter-spacing:0.05em;">
            ${escapeHtml(order.trackingNumber)}
          </div>
          <div style="margin-top:5px;font-size:12px;color:#4A4843;">
            ${escapeHtml(order.shippingMethod || 'KALMA Dispatch Courier')}
          </div>
        </td>
        <td width="50%" style="vertical-align:top;padding-left:18px;">
          <div style="font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:#6E6B65;padding-bottom:8px;border-bottom:1px solid #0A0A0A;margin-bottom:10px;">
            Delivery Destination
          </div>
          <div style="font-size:13px;font-weight:600;color:#0A0A0A;">
            ${escapeHtml(order.customer.fullName)}
          </div>
          <div style="margin-top:4px;font-size:12px;line-height:1.55;color:#595650;">
            ${destinationLines.map((line) => escapeHtml(line)).join('<br />')}
          </div>
        </td>
      </tr>
    </table>

    <!-- Allocated Garments -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;">
      <thead>
        <tr>
          <th align="left" style="padding:0 0 10px;border-bottom:1.5px solid #0A0A0A;font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:#6E6B65;font-weight:400;">
            Shipment Contents
          </th>
          <th align="center" style="padding:0 8px 10px;border-bottom:1.5px solid #0A0A0A;font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:#6E6B65;font-weight:400;">
            Qty
          </th>
          <th align="right" style="padding:0 0 10px;border-bottom:1.5px solid #0A0A0A;font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:#6E6B65;font-weight:400;">
            Value
          </th>
        </tr>
      </thead>
      <tbody>
        ${renderGarmentRowsHtml(order)}
      </tbody>
    </table>
  `;

  const html = buildStationeryShell({
    documentType: 'DISPATCH NOTICE',
    titleSerif: `Order ${order.orderId} — ${nextStatus}`,
    leadCopy: `Dear <strong style="color:#0A0A0A;">${escapeHtml(
      order.customer.fullName
    )}</strong>, please find the updated status of your Kalma archive allocation below.`,
    bodyHtml,
    order,
  });

  return {
    kind: 'status',
    orderId: order.orderId,
    to: order.customer.email.trim(),
    subject: `KALMA — Order ${order.orderId} Status: ${nextStatus}`,
    html,
    targetStatus: nextStatus,
  };
}

export async function sendEmailViaGmail(draft: EmailDraft): Promise<GmailSendResult> {
  const accessToken = getGmailAccessToken();
  if (!accessToken) {
    return {
      ok: false,
      needsReauth: true,
      error: 'Connect your Gmail account first to grant permission to send emails.',
    };
  }

  const recipient = sanitizeHeaderValue(draft.to);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(recipient)) {
    return {
      ok: false,
      error: `Invalid client email address: "${recipient || 'empty'}".`,
    };
  }

  const logoBase64 = await getKalmaLogoBase64();
  const cleanSubject = sanitizeHeaderValue(draft.subject);
  const encodedSubject = `=?UTF-8?B?${utf8ToBase64(cleanSubject)}?=`;

  let mimeMessage: string;

  if (logoBase64) {
    // Replace any data URL or placeholder token with inline MIME Content-ID
    const htmlWithCid = draft.html
      .replace(/data:image\/png;base64,[A-Za-z0-9+/=]+/g, `cid:${KALMA_LOGO_CID}`)
      .split(KALMA_LOGO_TOKEN)
      .join(`cid:${KALMA_LOGO_CID}`);
    const encodedHtmlBody = wrapBase64Lines(utf8ToBase64(htmlWithCid));
    const encodedLogoBody = wrapBase64Lines(logoBase64);
    const boundary = `kalma_related_${Date.now().toString(36)}`;

    mimeMessage = [
      `To: ${recipient}`,
      `Subject: ${encodedSubject}`,
      'MIME-Version: 1.0',
      `Content-Type: multipart/related; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/html; charset="UTF-8"',
      'Content-Transfer-Encoding: base64',
      '',
      encodedHtmlBody,
      '',
      `--${boundary}`,
      'Content-Type: image/png; name="kalma-logo.png"',
      'Content-Transfer-Encoding: base64',
      `Content-ID: <${KALMA_LOGO_CID}>`,
      'Content-Disposition: inline; filename="kalma-logo.png"',
      '',
      encodedLogoBody,
      '',
      `--${boundary}--`,
    ].join('\r\n');
  } else {
    const htmlWithoutLogo = stripLogoImageTag(draft.html);
    const encodedHtmlBody = wrapBase64Lines(utf8ToBase64(htmlWithoutLogo));

    mimeMessage = [
      `To: ${recipient}`,
      `Subject: ${encodedSubject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/html; charset="UTF-8"',
      'Content-Transfer-Encoding: base64',
      '',
      encodedHtmlBody,
    ].join('\r\n');
  }

  const raw = utf8ToBase64Url(mimeMessage);

  try {
    const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
    });

    if (res.status === 401 || res.status === 403) {
      clearGmailAccessToken();
      return {
        ok: false,
        needsReauth: true,
        error:
          'Your Gmail session expired or lacks send permission. Please sign in with Google again.',
      };
    }

    const data = (await res.json().catch(() => ({}))) as {
      id?: string;
      error?: { message?: string };
    };

    if (!res.ok) {
      return {
        ok: false,
        error: data?.error?.message || `Gmail could not send email (HTTP ${res.status}).`,
      };
    }

    return {
      ok: true,
      messageId: data.id,
    };
  } catch {
    return {
      ok: false,
      error: 'Network error while reaching Gmail. Please check your connection and try again.',
    };
  }
}

function isJsonRes(res: Response): boolean {
  return (res.headers.get('content-type') || '').toLowerCase().includes('application/json');
}

export async function checkAutoEmailStatus(): Promise<AutoEmailStatus> {
  try {
    const res = await fetch('/api/email/status', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok || !isJsonRes(res)) {
      return { configured: false, reachable: false, senderHint: null };
    }
    const data = (await res.json()) as { configured?: boolean; senderHint?: string | null };
    return {
      configured: Boolean(data.configured),
      reachable: true,
      senderHint: data.senderHint ?? null,
    };
  } catch {
    return { configured: false, reachable: false, senderHint: null };
  }
}

export async function triggerAutoInvoiceEmail(order: Order): Promise<AutoEmailResult> {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    const currentUser = auth.currentUser;
    if (currentUser) {
      const idToken = await currentUser.getIdToken().catch(() => null);
      if (idToken) headers.Authorization = `Bearer ${idToken}`;
    }

    const res = await fetch('/api/email/send-invoice', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        orderId: order.orderId,
        trackingNumber: order.trackingNumber,
        status: order.status,
        currency: order.currency,
        date: order.date,
        subtotalUSD: order.subtotalUSD,
        discountUSD: order.discountUSD,
        shippingUSD: order.shippingUSD,
        totalUSD: order.totalUSD,
        paymentMethod: order.paymentMethod,
        paymentLabel: order.paymentLabel,
        paymentStatus: order.paymentStatus,
        paymentTxId: order.paymentTxId,
        shippingMethod: order.shippingMethod,
        customer: order.customer,
        items: order.items,
      }),
    });

    if (!isJsonRes(res)) {
      return { ok: false, skipped: true };
    }

    const data = (await res.json().catch(() => ({}))) as AutoEmailResult;
    return {
      ok: Boolean(data.ok),
      skipped: Boolean(data.skipped),
      messageId: data.messageId,
      to: data.to,
      error: data.error,
    };
  } catch {
    return { ok: false, error: 'Network error while attempting automatic invoice email.' };
  }
}

export async function triggerAutoStatusEmail(
  order: Order,
  nextStatus: Order['status']
): Promise<AutoEmailResult> {
  try {
    const user = auth.currentUser;
    if (!user) {
      return { ok: false, skipped: true, error: 'Admin sign-in required for status emails.' };
    }
    const idToken = await user.getIdToken();
    const res = await fetch('/api/email/send-status', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        orderId: order.orderId,
        status: nextStatus,
        orderFallback: order,
      }),
    });

    if (!isJsonRes(res)) {
      return { ok: false, skipped: true };
    }

    const data = (await res.json().catch(() => ({}))) as AutoEmailResult;
    return {
      ok: Boolean(data.ok),
      skipped: Boolean(data.skipped),
      messageId: data.messageId,
      to: data.to,
      error: data.error,
    };
  } catch {
    return { ok: false, error: 'Network error while sending automatic status update email.' };
  }
}

export async function sendAutoEmailTest(): Promise<AutoEmailResult> {
  try {
    const user = auth.currentUser;
    if (!user) {
      return { ok: false, error: 'Sign in with your verified Google owner account first.' };
    }
    const idToken = await user.getIdToken();
    const res = await fetch('/api/email/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
    });

    if (!isJsonRes(res)) {
      return { ok: false, error: 'Auto-email endpoint unreachable on this host.' };
    }

    const data = (await res.json().catch(() => ({}))) as AutoEmailResult;
    return {
      ok: Boolean(data.ok),
      messageId: data.messageId,
      to: data.to,
      error: data.error,
    };
  } catch {
    return { ok: false, error: 'Network error while reaching auto-email endpoint.' };
  }
}
