import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nodemailer from 'nodemailer';
import type { FirebaseAppletConfig } from './discordBridge.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const KALMA_LOGO_FILE = path.resolve(
  __dirname,
  '..',
  'public',
  'assets',
  'aistudio',
  '1797133209992_7581f070.png'
);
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

export function hasKalmaLogoFile(): boolean {
  try {
    return fs.existsSync(KALMA_LOGO_FILE);
  } catch {
    return false;
  }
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

  const attachments =
    opts.includeLogo && hasKalmaLogoFile()
      ? [
          {
            filename: 'kalma-logo.png',
            path: KALMA_LOGO_FILE,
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
