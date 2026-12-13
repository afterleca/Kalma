import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';
import {
  checkRateLimit,
  isValidOrderIdFormat,
  verifyAdminFirebaseIdToken,
  type FirebaseAppletConfig,
} from './discordBridge.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const KALMA_LOGO_CANDIDATES = [
  path.resolve(__dirname, '..', 'public', 'assets', 'aistudio', '1797133209992_7581f070.png'),
  path.resolve(process.cwd(), 'public', 'assets', 'aistudio', '1797133209992_7581f070.png'),
];
const KALMA_LOGO_CID = 'kalma-logo@kalma.archive';

const ORDER_ID_PATTERN = /^KLM-[0-9]{4,8}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const CURRENCY_SYMBOLS: Record<string, string> = {
  BDT: '৳',
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
};

const CURRENCY_RATES: Record<string, number> = {
  BDT: 120,
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 154,
};

export interface EmailOrderItem {
  name: string;
  selectedColor: string;
  selectedSize: string;
  quantity: number;
  unitPriceUSD: number;
}

export interface EmailCustomerDetails {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zilla: string;
  postalCode: string;
  country: string;
}

export interface EmailOrderPayload {
  orderId: string;
  trackingNumber: string;
  status: 'Confirmed' | 'In Production' | 'Dispatched' | 'Delivered' | 'Cancelled';
  currency: string;
  date: string;
  subtotalUSD: number;
  discountUSD: number;
  shippingUSD: number;
  totalUSD: number;
  paymentMethod: string;
  paymentLabel: string;
  paymentStatus: string;
  paymentTxId: string;
  shippingMethod: string;
  destinationZone: string;
  createdAtMs: number;
  customer: EmailCustomerDetails;
  items: EmailOrderItem[];
}

interface FirestoreFieldValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  timestampValue?: string;
  mapValue?: { fields?: Record<string, FirestoreFieldValue> };
  arrayValue?: { values?: FirestoreFieldValue[] };
}

// Track emailed order invoices in memory so unauthenticated callers can trigger auto-send at most once per orderId
const emailedInvoiceOrders = new Map<string, number>();

export function wasInvoiceAlreadySent(orderId: string): boolean {
  const now = Date.now();
  if (emailedInvoiceOrders.size > 1000) {
    for (const [k, ts] of emailedInvoiceOrders.entries()) {
      if (now - ts > 24 * 60 * 60_000) emailedInvoiceOrders.delete(k);
    }
  }
  return emailedInvoiceOrders.has(orderId);
}

export function markInvoiceSent(orderId: string): void {
  emailedInvoiceOrders.set(orderId, Date.now());
}

export function getSmtpCredentials(): { user: string; pass: string } | null {
  const user = (process.env.GMAIL_USER || '').trim();
  const rawPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '').trim();
  if (!user || !rawPass || !EMAIL_PATTERN.test(user)) {
    return null;
  }
  return { user, pass: rawPass };
}

export function sanitizeEmailAddress(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.replace(/[\r\n]+/g, '').trim().slice(0, 160);
  if (!EMAIL_PATTERN.test(clean)) return null;
  return clean;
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

function formatMoney(amountUSD: number, currency: string): string {
  const rate = CURRENCY_RATES[currency] ?? 120;
  const symbol = CURRENCY_SYMBOLS[currency] ?? '৳';
  const converted = amountUSD * rate;
  if (currency === 'JPY' || currency === 'BDT') {
    return `${symbol}${Math.round(converted).toLocaleString('en-US')}`;
  }
  return `${symbol}${converted.toFixed(2)}`;
}

function readNum(val?: FirestoreFieldValue): number {
  if (!val) return 0;
  if (typeof val.doubleValue === 'number') return val.doubleValue;
  if (typeof val.integerValue === 'string') return Number(val.integerValue) || 0;
  return 0;
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseFirestoreOrderFields(
  f: Record<string, FirestoreFieldValue>,
  fallbackOrderId: string
): Omit<EmailOrderPayload, 'customer'> & { customer?: Partial<EmailCustomerDetails> } {
  const rawItems = f.items?.arrayValue?.values || [];
  const items: EmailOrderItem[] = rawItems.slice(0, 20).map((entry) => {
    const itemFields = entry.mapValue?.fields || {};
    const prodFields = itemFields.product?.mapValue?.fields || {};
    return {
      name: (prodFields.name?.stringValue || 'Kalma Piece').slice(0, 120),
      selectedColor: (itemFields.selectedColor?.stringValue || 'Standard').slice(0, 60),
      selectedSize: (itemFields.selectedSize?.stringValue || 'M').slice(0, 40),
      quantity: Math.max(1, Math.min(99, Math.round(readNum(itemFields.quantity) || 1))),
      unitPriceUSD: Math.max(0, readNum(prodFields.priceUSD)),
    };
  });

  const cFields = f.customer?.mapValue?.fields;
  const customer: Partial<EmailCustomerDetails> | undefined = cFields
    ? {
        fullName: (cFields.fullName?.stringValue || 'Valued Client').slice(0, 120),
        email: (cFields.email?.stringValue || '').slice(0, 160),
        phone: (cFields.phone?.stringValue || '').slice(0, 32),
        address: (cFields.address?.stringValue || '').slice(0, 240),
        city: (cFields.city?.stringValue || '').slice(0, 100),
        zilla: (cFields.zilla?.stringValue || '').slice(0, 60),
        postalCode: (cFields.postalCode?.stringValue || '').slice(0, 32),
        country: (cFields.country?.stringValue || 'Bangladesh').slice(0, 80),
      }
    : undefined;

  const totalUSD = Math.max(0, readNum(f.totalUSD));
  const subtotalFromItems = items.reduce((acc, it) => acc + it.unitPriceUSD * it.quantity, 0);
  const subtotalUSD = f.subtotalUSD ? readNum(f.subtotalUSD) : subtotalFromItems || totalUSD;
  const discountUSD = f.discountUSD ? readNum(f.discountUSD) : 0;
  const shippingUSD = f.shippingUSD
    ? readNum(f.shippingUSD)
    : Math.max(0, Math.round((totalUSD - Math.max(0, subtotalUSD - discountUSD)) * 100) / 100);

  const createdAtStr = f.createdAt?.timestampValue || '';
  const createdAtMs = createdAtStr ? Date.parse(createdAtStr) : 0;

  return {
    orderId: (f.orderId?.stringValue || fallbackOrderId).slice(0, 24),
    trackingNumber: (f.trackingNumber?.stringValue || 'Pending').slice(0, 32),
    status: (f.status?.stringValue || 'Confirmed') as EmailOrderPayload['status'],
    currency: (f.currency?.stringValue || 'BDT').slice(0, 8),
    date: (f.date?.stringValue || new Date().toLocaleDateString('en-US')).slice(0, 32),
    subtotalUSD,
    discountUSD,
    shippingUSD,
    totalUSD,
    paymentMethod: (f.paymentMethod?.stringValue || 'cod').slice(0, 20),
    paymentLabel: (f.paymentLabel?.stringValue || 'Cash on Delivery (COD)').slice(0, 60),
    paymentStatus: (f.paymentStatus?.stringValue || 'COD · Pay on Delivery').slice(0, 60),
    paymentTxId: (f.paymentTxId?.stringValue || '').slice(0, 40),
    shippingMethod: (f.shippingMethod?.stringValue || 'KALMA Courier').slice(0, 80),
    destinationZone: (f.destinationZone?.stringValue || 'Bangladesh').slice(0, 120),
    createdAtMs: Number.isFinite(createdAtMs) ? createdAtMs : 0,
    customer,
    items,
  };
}

export async function fetchOrderFromFirestoreForEmail(
  orderId: string,
  config: FirebaseAppletConfig,
  options: { collectionName: 'orders' | 'orderTracking'; bearerIdToken?: string }
): Promise<(Omit<EmailOrderPayload, 'customer'> & { customer?: Partial<EmailCustomerDetails> }) | null> {
  const cleanOrderId = orderId.trim().toUpperCase();
  if (!ORDER_ID_PATTERN.test(cleanOrderId)) return null;

  const databaseIds = Array.from(
    new Set(
      [
        '(default)',
        config.firestoreDatabaseId,
        'ai-studio-kalmaavantgardea-a2134527-146e-49b0-9f2a-c1213deb4252',
      ].filter(Boolean)
    )
  );

  const retryDelaysMs = [0, 350, 800, 1400];
  let docJson: { fields?: Record<string, FirestoreFieldValue> } | null = null;

  for (let attempt = 0; attempt < retryDelaysMs.length; attempt++) {
    if (retryDelaysMs[attempt] > 0) {
      await sleep(retryDelaysMs[attempt]);
    }

    let found = false;
    for (const dbId of databaseIds) {
      const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        config.projectId
      )}/databases/${encodeURIComponent(dbId)}/documents/${options.collectionName}/${encodeURIComponent(
        cleanOrderId
      )}`;

      const headers: Record<string, string> = { Accept: 'application/json' };
      if (options.bearerIdToken) {
        headers.Authorization = `Bearer ${options.bearerIdToken}`;
      }

      const res = await fetch(url, { method: 'GET', headers });
      if (res.ok) {
        docJson = (await res.json()) as { fields?: Record<string, FirestoreFieldValue> };
        found = true;
        break;
      }
    }

    if (found && docJson?.fields) {
      return parseFirestoreOrderFields(docJson.fields, cleanOrderId);
    }
  }

  return null;
}

function formatDestinationLines(customer: EmailCustomerDetails, destinationZone: string): string[] {
  const region = [
    customer.city,
    customer.zilla ? `${customer.zilla} Zilla` : '',
    customer.postalCode,
  ]
    .filter(Boolean)
    .join(', ');

  const lines = [customer.address, region, customer.country].filter(Boolean);
  return lines.length > 0 ? lines : [destinationZone || 'Bangladesh'];
}

function renderGarmentRowsHtml(order: EmailOrderPayload): string {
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
          ${escapeHtml(formatMoney(order.totalUSD, order.currency))}
        </td>
      </tr>
    `;
  }

  return order.items
    .map((item) => {
      const lineTotal = formatMoney(item.unitPriceUSD * item.quantity, order.currency);
      const unitPrice = formatMoney(item.unitPriceUSD, order.currency);
      const qtyPadded = String(item.quantity).padStart(2, '0');
      return `
        <tr>
          <td style="padding:18px 12px 18px 0;border-bottom:1px solid #E5E1D8;vertical-align:top;">
            <div style="font-size:14px;font-weight:600;color:#0A0A0A;line-height:1.35;">
              ${escapeHtml(item.name)}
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
  order: EmailOrderPayload;
  hasLogo: boolean;
}): string {
  const logoCell = opts.hasLogo
    ? `<td style="vertical-align:middle;padding-right:14px;">
         <img src="cid:${KALMA_LOGO_CID}" alt="KALMA" width="42" height="42" style="display:block;width:42px;height:42px;object-fit:contain;border:0;" />
       </td>`
    : '';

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
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:640px;background-color:#FAF9F6;border:1px solid #D6D2C9;">
          <tr>
            <td style="background-color:#070809;padding:28px 34px;border-bottom:2px solid #070809;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        ${logoCell}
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

          <tr>
            <td style="padding:28px 34px 34px;">
              ${opts.bodyHtml}
            </td>
          </tr>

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

export function buildServerInvoiceHtml(
  order: EmailOrderPayload,
  hasLogo: boolean
): { subject: string; html: string } {
  const totalFormatted = formatMoney(order.totalUSD, order.currency);
  const subtotalFormatted = formatMoney(order.subtotalUSD, order.currency);
  const discountFormatted = formatMoney(order.discountUSD, order.currency);
  const shippingFormatted =
    order.shippingUSD === 0 ? 'COMPLIMENTARY' : formatMoney(order.shippingUSD, order.currency);

  const destinationLines = formatDestinationLines(order.customer, order.destinationZone);
  const settlementHeading =
    order.paymentMethod === 'cod' ? 'Payable Upon Delivery' : 'Total Settled';

  const bodyHtml = `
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
              <td align="right" style="color:#111111;">${escapeHtml(order.paymentLabel)}</td>
            </tr>
            <tr>
              <td style="color:#6E6B65;padding:1px 0;">Status</td>
              <td align="right" style="color:#111111;font-weight:600;">${escapeHtml(order.paymentStatus)}</td>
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

  return {
    subject: `KALMA — Official Invoice (${order.orderId}) · ${totalFormatted}`,
    html: buildStationeryShell({
      documentType: 'OFFICIAL INVOICE',
      titleSerif: 'Archive Purchase Invoice',
      leadCopy: `Prepared for <strong style="color:#0A0A0A;">${escapeHtml(
        order.customer.fullName
      )}</strong>. Your garment allocation is logged in the Kalma registry under order reference <strong style="color:#0A0A0A;">${escapeHtml(
        order.orderId
      )}</strong>.`,
      bodyHtml,
      order,
      hasLogo,
    }),
  };
}

const STATUS_EDITORIAL: Record<
  EmailOrderPayload['status'],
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

export function buildServerStatusUpdateHtml(
  order: EmailOrderPayload,
  nextStatus: EmailOrderPayload['status'],
  hasLogo: boolean
): { subject: string; html: string } {
  const meta = STATUS_EDITORIAL[nextStatus] || STATUS_EDITORIAL.Confirmed;
  const stages: Array<Exclude<EmailOrderPayload['status'], 'Cancelled'>> = [
    'Confirmed',
    'In Production',
    'Dispatched',
    'Delivered',
  ];
  const activeIdx = stages.indexOf(nextStatus as Exclude<EmailOrderPayload['status'], 'Cancelled'>);
  const destinationLines = formatDestinationLines(order.customer, order.destinationZone);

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

  return {
    subject: `KALMA — Order ${order.orderId} Status: ${nextStatus}`,
    html: buildStationeryShell({
      documentType: 'DISPATCH NOTICE',
      titleSerif: `Order ${order.orderId} — ${nextStatus}`,
      leadCopy: `Dear <strong style="color:#0A0A0A;">${escapeHtml(
        order.customer.fullName
      )}</strong>, please find the updated status of your Kalma archive allocation below.`,
      bodyHtml,
      order,
      hasLogo,
    }),
  };
}

export function resolveKalmaLogoFile(): string | null {
  try {
    for (const candidate of KALMA_LOGO_CANDIDATES) {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function hasKalmaLogoFile(): boolean {
  return Boolean(resolveKalmaLogoFile());
}

export async function sendMailViaGmailSmtp(opts: {
  to: string;
  subject: string;
  html: string;
  includeLogo: boolean;
}): Promise<{ messageId: string; from: string }> {
  const creds = getSmtpCredentials();
  if (!creds) {
    throw new Error('Server Gmail SMTP credentials are not configured.');
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: creds.user,
      pass: creds.pass,
    },
  });

  const logoPath = opts.includeLogo ? resolveKalmaLogoFile() : null;
  const attachments = logoPath
    ? [
        {
          filename: 'kalma-logo.png',
          path: logoPath,
          cid: KALMA_LOGO_CID,
        },
      ]
    : [];

  const info = await transporter.sendMail({
    from: `"KALMA Atelier" <${creds.user}>`,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    attachments,
  });

  return {
    messageId: info.messageId || 'sent',
    from: creds.user,
  };
}

const ALLOWED_ORDER_STATUSES = new Set<EmailOrderPayload['status']>([
  'Confirmed',
  'In Production',
  'Dispatched',
  'Delivered',
  'Cancelled',
]);

export function emailJsonResponse(statusCode: number, data: unknown): {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
} {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  };
}

export function getEmailStatusPayload(): { configured: boolean; senderHint: string | null } {
  const creds = getSmtpCredentials();
  if (!creds) {
    return { configured: false, senderHint: null };
  }
  const [localPart, domainPart] = creds.user.split('@');
  const maskedLocal =
    localPart.length <= 2
      ? `${localPart[0] || '*'}*`
      : `${localPart.slice(0, 2)}***${localPart.slice(-1)}`;
  return {
    configured: true,
    senderHint: `${maskedLocal}@${domainPart}`,
  };
}

export async function executeSendInvoice(opts: {
  clientIp: string;
  authHeader?: string;
  body: any;
  firebaseConfig: FirebaseAppletConfig;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  try {
    if (!checkRateLimit(`email-inv:${opts.clientIp}`, 6, 60_000)) {
      return { status: 429, body: { ok: false, error: 'Too many email requests.' } };
    }

    const creds = getSmtpCredentials();
    if (!creds) {
      return {
        status: 200,
        body: {
          ok: false,
          skipped: true,
          reason: 'Automatic Gmail SMTP is not configured on the server.',
        },
      };
    }

    const rawOrderId = opts.body?.orderId;
    if (!isValidOrderIdFormat(rawOrderId)) {
      return { status: 400, body: { ok: false, error: 'Invalid orderId format.' } };
    }
    const orderId = rawOrderId.trim().toUpperCase();

    const hasBearer = Boolean(opts.authHeader?.startsWith('Bearer '));
    let isAdminCaller = false;
    let bearerIdToken: string | undefined;

    if (hasBearer) {
      const authResult = await verifyAdminFirebaseIdToken(opts.authHeader, opts.firebaseConfig);
      if (authResult.authorized) {
        isAdminCaller = true;
        bearerIdToken = opts.authHeader!.slice('Bearer '.length).trim();
      }
    }

    if (!isAdminCaller && wasInvoiceAlreadySent(orderId)) {
      return { status: 200, body: { ok: true, deduplicated: true } };
    }

    let orderPayload: EmailOrderPayload | null = null;

    if (isAdminCaller && bearerIdToken) {
      const fullDoc = await fetchOrderFromFirestoreForEmail(orderId, opts.firebaseConfig, {
        collectionName: 'orders',
        bearerIdToken,
      });
      if (fullDoc && fullDoc.customer?.email) {
        const email = sanitizeEmailAddress(fullDoc.customer.email);
        if (email) {
          orderPayload = {
            ...fullDoc,
            customer: {
              fullName: fullDoc.customer.fullName || 'Valued Client',
              email,
              phone: fullDoc.customer.phone || '',
              address: fullDoc.customer.address || '',
              city: fullDoc.customer.city || '',
              zilla: fullDoc.customer.zilla || '',
              postalCode: fullDoc.customer.postalCode || '',
              country: fullDoc.customer.country || 'Bangladesh',
            },
          };
        }
      } else if (opts.body?.customer?.email && Array.isArray(opts.body?.items)) {
        const fallbackEmail = sanitizeEmailAddress(opts.body.customer.email);
        if (fallbackEmail) {
          orderPayload = {
            orderId,
            trackingNumber: String(opts.body.trackingNumber || 'Pending').slice(0, 32),
            status: ALLOWED_ORDER_STATUSES.has(opts.body.status) ? opts.body.status : 'Confirmed',
            currency: String(opts.body.currency || 'BDT').slice(0, 8),
            date: String(opts.body.date || new Date().toLocaleDateString('en-US')).slice(0, 32),
            subtotalUSD: Math.max(0, Number(opts.body.subtotalUSD) || 0),
            discountUSD: Math.max(0, Number(opts.body.discountUSD) || 0),
            shippingUSD: Math.max(0, Number(opts.body.shippingUSD) || 0),
            totalUSD: Math.max(0, Number(opts.body.totalUSD) || 0),
            paymentMethod: String(opts.body.paymentMethod || 'cod').slice(0, 20),
            paymentLabel: String(opts.body.paymentLabel || 'Cash on Delivery').slice(0, 60),
            paymentStatus: String(opts.body.paymentStatus || 'Confirmed').slice(0, 60),
            paymentTxId: String(opts.body.paymentTxId || '').slice(0, 40),
            shippingMethod: String(opts.body.shippingMethod || 'KALMA Courier').slice(0, 80),
            destinationZone: String(opts.body.customer.country || 'Bangladesh').slice(0, 120),
            createdAtMs: Date.now(),
            customer: {
              fullName: String(opts.body.customer.fullName || 'Valued Client').slice(0, 120),
              email: fallbackEmail,
              phone: String(opts.body.customer.phone || '').slice(0, 32),
              address: String(opts.body.customer.address || '').slice(0, 240),
              city: String(opts.body.customer.city || '').slice(0, 100),
              zilla: String(opts.body.customer.zilla || '').slice(0, 60),
              postalCode: String(opts.body.customer.postalCode || '').slice(0, 32),
              country: String(opts.body.customer.country || 'Bangladesh').slice(0, 80),
            },
            items: opts.body.items.slice(0, 20).map((it: any) => ({
              name: String(it?.product?.name || 'Kalma Piece').slice(0, 120),
              selectedColor: String(it?.selectedColor || 'Standard').slice(0, 60),
              selectedSize: String(it?.selectedSize || 'M').slice(0, 40),
              quantity: Math.max(1, Math.min(99, Math.round(Number(it?.quantity) || 1))),
              unitPriceUSD: Math.max(0, Number(it?.product?.priceUSD) || 0),
            })),
          };
        }
      }
    } else {
      const trackingDoc = await fetchOrderFromFirestoreForEmail(orderId, opts.firebaseConfig, {
        collectionName: 'orderTracking',
      });
      if (!trackingDoc) {
        return { status: 404, body: { ok: false, error: 'Order not found in archive.' } };
      }

      const ageMs = trackingDoc.createdAtMs > 0 ? Date.now() - trackingDoc.createdAtMs : 0;
      if (trackingDoc.createdAtMs > 0 && ageMs > 15 * 60_000) {
        return {
          status: 403,
          body: {
            ok: false,
            error: 'Automatic checkout invoice window expired. Resend from Operator Dashboard.',
          },
        };
      }

      const customerBody = opts.body?.customer;
      const recipientEmail = sanitizeEmailAddress(customerBody?.email);
      if (!recipientEmail) {
        return { status: 400, body: { ok: false, error: 'Valid client email is required.' } };
      }

      const subtotalUSD = Math.max(
        0,
        Number(opts.body?.subtotalUSD) || trackingDoc.subtotalUSD || trackingDoc.totalUSD
      );
      const discountUSD = Math.max(0, Number(opts.body?.discountUSD) || 0);
      const shippingUSD = Math.max(0, Number(opts.body?.shippingUSD) || 0);

      orderPayload = {
        ...trackingDoc,
        subtotalUSD,
        discountUSD,
        shippingUSD,
        customer: {
          fullName: String(customerBody?.fullName || 'Valued Client').slice(0, 120),
          email: recipientEmail,
          phone: String(customerBody?.phone || '').slice(0, 32),
          address: String(customerBody?.address || '').slice(0, 240),
          city: String(customerBody?.city || '').slice(0, 100),
          zilla: String(customerBody?.zilla || '').slice(0, 60),
          postalCode: String(customerBody?.postalCode || '').slice(0, 32),
          country: String(customerBody?.country || 'Bangladesh').slice(0, 80),
        },
      };
    }

    if (!orderPayload) {
      return {
        status: 404,
        body: { ok: false, error: 'Order email details could not be verified.' },
      };
    }

    const includeLogo = hasKalmaLogoFile();
    const { subject, html } = buildServerInvoiceHtml(orderPayload, includeLogo);
    const sent = await sendMailViaGmailSmtp({
      to: orderPayload.customer.email,
      subject,
      html,
      includeLogo,
    });

    markInvoiceSent(orderId);
    return { status: 200, body: { ok: true, messageId: sent.messageId, to: orderPayload.customer.email } };
  } catch (err) {
    console.error('Auto email invoice error:', err);
    return {
      status: 502,
      body: {
        ok: false,
        error: 'Automatic Gmail SMTP delivery failed. Verify GMAIL_USER and GMAIL_APP_PASSWORD.',
      },
    };
  }
}

export async function executeSendStatus(opts: {
  authHeader?: string;
  body: any;
  firebaseConfig: FirebaseAppletConfig;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  try {
    const authResult = await verifyAdminFirebaseIdToken(opts.authHeader, opts.firebaseConfig);
    if (!authResult.authorized || !authResult.email) {
      return {
        status: 403,
        body: { ok: false, error: authResult.reason || 'Admin Google authentication required.' },
      };
    }

    const creds = getSmtpCredentials();
    if (!creds) {
      return {
        status: 200,
        body: {
          ok: false,
          skipped: true,
          reason: 'Automatic Gmail SMTP is not configured on the server.',
        },
      };
    }

    const rawOrderId = opts.body?.orderId;
    const nextStatus = opts.body?.status as EmailOrderPayload['status'];
    if (!isValidOrderIdFormat(rawOrderId) || !ALLOWED_ORDER_STATUSES.has(nextStatus)) {
      return { status: 400, body: { ok: false, error: 'Invalid orderId or status.' } };
    }
    const orderId = rawOrderId.trim().toUpperCase();
    const bearerIdToken = opts.authHeader!.slice('Bearer '.length).trim();

    let orderPayload: EmailOrderPayload | null = null;
    const fullDoc = await fetchOrderFromFirestoreForEmail(orderId, opts.firebaseConfig, {
      collectionName: 'orders',
      bearerIdToken,
    });

    if (fullDoc && fullDoc.customer?.email) {
      const email = sanitizeEmailAddress(fullDoc.customer.email);
      if (email) {
        orderPayload = {
          ...fullDoc,
          status: nextStatus,
          customer: {
            fullName: fullDoc.customer.fullName || 'Valued Client',
            email,
            phone: fullDoc.customer.phone || '',
            address: fullDoc.customer.address || '',
            city: fullDoc.customer.city || '',
            zilla: fullDoc.customer.zilla || '',
            postalCode: fullDoc.customer.postalCode || '',
            country: fullDoc.customer.country || 'Bangladesh',
          },
        };
      }
    } else if (opts.body?.orderFallback?.customer?.email) {
      const fb = opts.body.orderFallback;
      const email = sanitizeEmailAddress(fb.customer.email);
      if (email) {
        orderPayload = {
          orderId,
          trackingNumber: String(fb.trackingNumber || 'Pending').slice(0, 32),
          status: nextStatus,
          currency: String(fb.currency || 'BDT').slice(0, 8),
          date: String(fb.date || new Date().toLocaleDateString('en-US')).slice(0, 32),
          subtotalUSD: Math.max(0, Number(fb.subtotalUSD) || 0),
          discountUSD: Math.max(0, Number(fb.discountUSD) || 0),
          shippingUSD: Math.max(0, Number(fb.shippingUSD) || 0),
          totalUSD: Math.max(0, Number(fb.totalUSD) || 0),
          paymentMethod: String(fb.paymentMethod || 'cod').slice(0, 20),
          paymentLabel: String(fb.paymentLabel || 'Cash on Delivery').slice(0, 60),
          paymentStatus: String(fb.paymentStatus || 'Confirmed').slice(0, 60),
          paymentTxId: String(fb.paymentTxId || '').slice(0, 40),
          shippingMethod: String(fb.shippingMethod || 'KALMA Courier').slice(0, 80),
          destinationZone: String(fb.customer.country || 'Bangladesh').slice(0, 120),
          createdAtMs: Date.now(),
          customer: {
            fullName: String(fb.customer.fullName || 'Valued Client').slice(0, 120),
            email,
            phone: String(fb.customer.phone || '').slice(0, 32),
            address: String(fb.customer.address || '').slice(0, 240),
            city: String(fb.customer.city || '').slice(0, 100),
            zilla: String(fb.customer.zilla || '').slice(0, 60),
            postalCode: String(fb.customer.postalCode || '').slice(0, 32),
            country: String(fb.customer.country || 'Bangladesh').slice(0, 80),
          },
          items: Array.isArray(fb.items)
            ? fb.items.slice(0, 20).map((it: any) => ({
                name: String(it?.product?.name || 'Kalma Piece').slice(0, 120),
                selectedColor: String(it?.selectedColor || 'Standard').slice(0, 60),
                selectedSize: String(it?.selectedSize || 'M').slice(0, 40),
                quantity: Math.max(1, Math.min(99, Math.round(Number(it?.quantity) || 1))),
                unitPriceUSD: Math.max(0, Number(it?.product?.priceUSD) || 0),
              }))
            : [],
        };
      }
    }

    if (!orderPayload) {
      return { status: 404, body: { ok: false, error: 'Order recipient email not found.' } };
    }

    const includeLogo = hasKalmaLogoFile();
    const { subject, html } = buildServerStatusUpdateHtml(orderPayload, nextStatus, includeLogo);
    const sent = await sendMailViaGmailSmtp({
      to: orderPayload.customer.email,
      subject,
      html,
      includeLogo,
    });

    return { status: 200, body: { ok: true, messageId: sent.messageId, to: orderPayload.customer.email } };
  } catch (err) {
    console.error('Auto status email error:', err);
    return { status: 502, body: { ok: false, error: 'Automatic Gmail SMTP delivery failed.' } };
  }
}

export async function executeSendTestEmail(opts: {
  authHeader?: string;
  firebaseConfig: FirebaseAppletConfig;
}): Promise<{ status: number; body: Record<string, unknown> }> {
  try {
    const authResult = await verifyAdminFirebaseIdToken(opts.authHeader, opts.firebaseConfig);
    if (!authResult.authorized || !authResult.email) {
      return {
        status: 403,
        body: { ok: false, error: authResult.reason || 'Admin Google authentication required.' },
      };
    }

    const creds = getSmtpCredentials();
    if (!creds) {
      return {
        status: 400,
        body: {
          ok: false,
          error:
            'GMAIL_USER and GMAIL_APP_PASSWORD are not configured yet. Add both in hosting Environment Variables / Secrets.',
        },
      };
    }

    const sampleOrder: EmailOrderPayload = {
      orderId: 'KLM-000000',
      trackingNumber: 'DHL-EXP-TEST0001',
      status: 'Confirmed',
      currency: 'BDT',
      date: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      subtotalUSD: 145,
      discountUSD: 0,
      shippingUSD: 0,
      totalUSD: 145,
      paymentMethod: 'cod',
      paymentLabel: 'Cash on Delivery (COD)',
      paymentStatus: 'Auto-Mailer Active',
      paymentTxId: '',
      shippingMethod: 'Dhaka Metro Courier',
      destinationZone: 'Banani, Dhaka Zilla, Bangladesh',
      createdAtMs: Date.now(),
      customer: {
        fullName: 'KALMA Store Owner',
        email: authResult.email,
        phone: '01700000000',
        address: 'Atelier Verification Dispatch',
        city: 'Banani',
        zilla: 'Dhaka',
        postalCode: '1213',
        country: 'Bangladesh',
      },
      items: [
        {
          name: 'Baddie Bhabhi Ka Top',
          selectedColor: 'Obsidian Rib',
          selectedSize: 'S',
          quantity: 1,
          unitPriceUSD: 98,
        },
      ],
    };

    const includeLogo = hasKalmaLogoFile();
    const { html } = buildServerInvoiceHtml(sampleOrder, includeLogo);
    const sent = await sendMailViaGmailSmtp({
      to: authResult.email,
      subject: 'KALMA — Automatic Gmail SMTP Verified',
      html,
      includeLogo,
    });

    return { status: 200, body: { ok: true, messageId: sent.messageId, to: authResult.email } };
  } catch (err) {
    console.error('Email test error:', err);
    return {
      status: 502,
      body: {
        ok: false,
        error:
          'Gmail SMTP rejected credentials. Ensure 2-Step Verification and a valid 16-char App Password are used.',
      },
    };
  }
}
