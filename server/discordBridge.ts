export interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

interface FirestoreFieldValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  mapValue?: { fields?: Record<string, FirestoreFieldValue> };
  arrayValue?: { values?: FirestoreFieldValue[] };
}

export interface VerifiedOrderSummary {
  orderId: string;
  trackingNumber: string;
  destinationZone: string;
  totalUSD: number;
  currency: string;
  date: string;
  status: string;
  paymentMethod: string;
  paymentLabel: string;
  paymentStatus: string;
  paymentTxId: string;
  paymentAccountMasked: string;
  shippingMethod: string;
  itemsSummary: string[];
}

const OWNER_ADMIN_EMAIL = 'entonleca@gmail.com';
const DISCORD_WEBHOOK_PATTERN =
  /^https:\/\/(?:discord\.com|discordapp\.com|ptb\.discord\.com|canary\.discord\.com)\/api\/webhooks\/\d{15,25}\/[A-Za-z0-9_-]{30,120}$/;
const ORDER_ID_PATTERN = /^KLM-[0-9]{4,8}$/;

// In-memory dedupe & rate limit stores (prevent spam on persistent Node servers)
const notifiedOrderCache = new Map<string, number>();
const ipRateWindow = new Map<string, { count: number; resetAt: number }>();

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

export function getValidatedDiscordWebhookUrl(): string | null {
  const raw = (
    process.env.DISCORD_WEBHOOK_URL ||
    'https://discord.com/api/webhooks/1581512317051609088/dHtbOM7Sxu10L3b9CWY5n2PJ3DPlDzReef5BPUBpWqhnOoaNmvVT3mM3ZyZIZbdLdkIF'
  ).trim();
  if (!raw || !DISCORD_WEBHOOK_PATTERN.test(raw)) {
    return null;
  }
  return raw;
}

export function isValidOrderIdFormat(orderId: unknown): orderId is string {
  return typeof orderId === 'string' && ORDER_ID_PATTERN.test(orderId.trim().toUpperCase());
}

export function checkRateLimit(clientKey: string, maxRequests = 12, windowMs = 60_000): boolean {
  const now = Date.now();
  if (ipRateWindow.size > 500) {
    for (const [k, v] of ipRateWindow.entries()) {
      if (v.resetAt <= now) ipRateWindow.delete(k);
    }
  }

  const entry = ipRateWindow.get(clientKey);
  if (!entry || entry.resetAt <= now) {
    ipRateWindow.set(clientKey, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

export function wasOrderRecentlyNotified(orderId: string): boolean {
  const now = Date.now();
  if (notifiedOrderCache.size > 500) {
    for (const [k, ts] of notifiedOrderCache.entries()) {
      if (now - ts > 10 * 60_000) notifiedOrderCache.delete(k);
    }
  }
  const ts = notifiedOrderCache.get(orderId);
  return Boolean(ts && now - ts < 10 * 60_000);
}

export function markOrderNotified(orderId: string): void {
  notifiedOrderCache.set(orderId, Date.now());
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

export async function fetchVerifiedOrderFromFirestore(
  orderId: string,
  config: FirebaseAppletConfig
): Promise<VerifiedOrderSummary | null> {
  const cleanOrderId = orderId.trim().toUpperCase();
  if (!ORDER_ID_PATTERN.test(cleanOrderId)) return null;

  const databaseIds = [
    '(default)',
    config.firestoreDatabaseId,
    'ai-studio-kalmaavantgardea-a2134527-146e-49b0-9f2a-c1213deb4252',
  ].filter(Boolean);

  // Retry brief delays in case Firestore REST read occurs immediately after client batch.commit()
  const retryDelaysMs = [0, 350, 800, 1500];
  let docJson: { fields?: Record<string, FirestoreFieldValue> } | null = null;

  for (let attempt = 0; attempt < retryDelaysMs.length; attempt++) {
    if (retryDelaysMs[attempt] > 0) {
      await sleep(retryDelaysMs[attempt]);
    }

    let fetched = false;
    for (const dbId of Array.from(new Set(databaseIds))) {
      const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        config.projectId
      )}/databases/${encodeURIComponent(
        dbId
      )}/documents/orderTracking/${encodeURIComponent(cleanOrderId)}`;

      const res = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });

      if (res.ok) {
        docJson = (await res.json()) as { fields?: Record<string, FirestoreFieldValue> };
        fetched = true;
        break;
      }
      if (res.status === 404) {
        // Document not found in this database ID yet, try next or retry
        continue;
      }
    }

    if (fetched && docJson) {
      break;
    }

    if (attempt === retryDelaysMs.length - 1) {
      return null;
    }
  }

  const f = docJson?.fields;
  if (!f) return null;

  const rawItems = f.items?.arrayValue?.values || [];
  const itemsSummary = rawItems.slice(0, 10).map((entry) => {
    const itemFields = entry.mapValue?.fields || {};
    const qty = Math.max(1, Math.round(readNum(itemFields.quantity) || 1));
    const prodFields = itemFields.product?.mapValue?.fields || {};
    const name = (prodFields.name?.stringValue || 'Kalma Piece').slice(0, 80);
    const color = (itemFields.selectedColor?.stringValue || '').slice(0, 40);
    const size = (itemFields.selectedSize?.stringValue || '').slice(0, 40);
    const meta = [color, size].filter(Boolean).join(' · ');
    return meta ? `${qty}x ${name} (${meta})` : `${qty}x ${name}`;
  });

  return {
    orderId: (f.orderId?.stringValue || cleanOrderId).slice(0, 24),
    trackingNumber: (f.trackingNumber?.stringValue || 'Pending').slice(0, 32),
    destinationZone: (f.destinationZone?.stringValue || 'Bangladesh').slice(0, 120),
    totalUSD: readNum(f.totalUSD),
    currency: (f.currency?.stringValue || 'BDT').slice(0, 8),
    date: (f.date?.stringValue || '').slice(0, 32),
    status: (f.status?.stringValue || 'Confirmed').slice(0, 32),
    paymentMethod: (f.paymentMethod?.stringValue || 'cod').slice(0, 20),
    paymentLabel: (f.paymentLabel?.stringValue || 'Cash on Delivery (COD)').slice(0, 60),
    paymentStatus: (f.paymentStatus?.stringValue || 'COD · Pay on Delivery').slice(0, 60),
    paymentTxId: (f.paymentTxId?.stringValue || '').slice(0, 40),
    paymentAccountMasked: (f.paymentAccountMasked?.stringValue || '').slice(0, 32),
    shippingMethod: (f.shippingMethod?.stringValue || 'Bangladesh Courier').slice(0, 80),
    itemsSummary,
  };
}

export function buildVerifiedOrderSummaryFromClient(raw: any): VerifiedOrderSummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const orderId = String(raw.orderId || '').trim().toUpperCase();
  if (!ORDER_ID_PATTERN.test(orderId)) return null;

  const cust = raw.customer || {};
  const country = String(cust.country || 'Bangladesh');
  const city = String(cust.city || 'Dhaka');
  const zilla = String(cust.zilla || cust.city || 'Dhaka');
  const destinationZone =
    country === 'Bangladesh'
      ? `${city}, ${zilla} Zilla, Bangladesh`
      : `${city}, ${country}`;

  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const itemsSummary = rawItems.slice(0, 10).map((item: any) => {
    const qty = Math.max(1, Math.round(Number(item.quantity) || 1));
    const prod = item.product || {};
    const name = String(prod.name || 'Kalma Piece').slice(0, 80);
    const color = String(item.selectedColor || '').slice(0, 40);
    const size = String(item.selectedSize || '').slice(0, 40);
    const meta = [color, size].filter(Boolean).join(' · ');
    return meta ? `${qty}x ${name} (${meta})` : `${qty}x ${name}`;
  });

  return {
    orderId,
    trackingNumber: String(raw.trackingNumber || 'Pending').slice(0, 32),
    destinationZone: destinationZone.slice(0, 120),
    totalUSD: Number(raw.totalUSD) || 0,
    currency: String(raw.currency || 'BDT').slice(0, 8),
    date: String(raw.date || '').slice(0, 32),
    status: String(raw.status || 'Confirmed').slice(0, 32),
    paymentMethod: String(raw.paymentMethod || 'cod').slice(0, 20),
    paymentLabel: String(raw.paymentLabel || 'Cash on Delivery (COD)').slice(0, 60),
    paymentStatus: String(raw.paymentStatus || 'COD · Pay on Delivery').slice(0, 60),
    paymentTxId: String(raw.paymentTxId || '').slice(0, 40),
    paymentAccountMasked: String(raw.paymentAccountMasked || '').slice(0, 32),
    shippingMethod: String(raw.shippingMethod || 'Bangladesh Courier').slice(0, 80),
    itemsSummary,
  };
}

export async function verifyAdminFirebaseIdToken(
  authHeader: string | undefined,
  config: FirebaseAppletConfig
): Promise<{ authorized: boolean; email?: string; reason?: string }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { authorized: false, reason: 'Missing Firebase authorization bearer token.' };
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096) {
    return { authorized: false, reason: 'Invalid authorization token.' };
  }

  const lookupUrl = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
    config.apiKey
  )}`;

  const res = await fetch(lookupUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });

  if (!res.ok) {
    return { authorized: false, reason: 'Could not verify Firebase session.' };
  }

  const data = (await res.json()) as {
    users?: Array<{ email?: string; emailVerified?: boolean }>;
  };
  const user = data.users?.[0];
  if (!user || !user.email || !user.emailVerified) {
    return { authorized: false, reason: 'Verified Google email session required.' };
  }

  if (user.email.toLowerCase() !== OWNER_ADMIN_EMAIL.toLowerCase()) {
    return { authorized: false, reason: 'Account is not authorized as Kalma store owner.' };
  }

  return { authorized: true, email: user.email };
}

function formatTotalDisplay(totalUSD: number, currency: string): string {
  const rate = CURRENCY_RATES[currency] ?? 120;
  const symbol = CURRENCY_SYMBOLS[currency] ?? '৳';
  const converted = totalUSD * rate;
  if (currency === 'JPY' || currency === 'BDT') {
    return `${symbol}${Math.round(converted).toLocaleString('en-US')} ${currency}`;
  }
  return `${symbol}${converted.toFixed(2)} ${currency}`;
}

function getPaymentEmbedColor(method: string): number {
  switch (method) {
    case 'cod':
      return 0xe09f3e; // Amber gold for Cash on Delivery collection
    case 'bkash':
      return 0xe2136e; // bKash pink/magenta
    case 'nagad':
      return 0xf15a29; // Nagad orange
    case 'rocket':
      return 0x8c3494; // Rocket purple
    case 'upay':
      return 0x00a9e0; // Upay sky blue
    case 'card':
    default:
      return 0x40916c; // Kalma obsidian emerald
  }
}

export async function sendOrderAlertToDiscord(
  webhookUrl: string,
  order: VerifiedOrderSummary
): Promise<void> {
  const formattedTotal = formatTotalDisplay(order.totalUSD, order.currency);
  const itemsText =
    order.itemsSummary.length > 0 ? order.itemsSummary.join('\n') : '1x Archive Order';

  const isCod = order.paymentMethod === 'cod';
  const hasTxId = Boolean(order.paymentTxId);
  const amountLabel = isCod ? 'Collect Cash (COD)' : 'Amount Paid';

  const fields: Array<{ name: string; value: string; inline: boolean }> = [
    {
      name: amountLabel,
      value: formattedTotal || '—',
      inline: true,
    },
    {
      name: 'Payment Method',
      value: `${order.paymentLabel || 'Order'}\n${order.paymentStatus || 'Confirmed'}`,
      inline: true,
    },
    {
      name: 'Location (Zilla)',
      value: order.destinationZone || 'Bangladesh',
      inline: true,
    },
  ];

  if (hasTxId) {
    fields.push({
      name: 'MFS Verification (TrxID)',
      value: `TrxID: \`${order.paymentTxId}\`${
        order.paymentAccountMasked ? `\nSender: \`${order.paymentAccountMasked}\`` : ''
      }`,
      inline: true,
    });
  } else if (order.paymentAccountMasked) {
    fields.push({
      name: isCod ? 'Contact Verification' : 'Account Reference',
      value: `\`${order.paymentAccountMasked}\``,
      inline: true,
    });
  }

  fields.push(
    {
      name: 'Courier & Waybill',
      value: `${order.shippingMethod || 'Bangladesh Courier'}\n\`${order.trackingNumber || 'Pending'}\``,
      inline: true,
    },
    {
      name: 'Items Ordered',
      value: itemsText.slice(0, 1000) || '1x Archive Order',
      inline: false,
    }
  );

  const methodTag = isCod
    ? 'CASH ON DELIVERY'
    : (order.paymentLabel || 'ORDER').toUpperCase();

  const payload = {
    username: 'KALMA · Bangladesh Dispatch',
    content: `**New Order ${order.orderId}** [${methodTag}] — ${formattedTotal} → ${order.destinationZone || 'Bangladesh'}`,
    embeds: [
      {
        title: `Order ${order.orderId} · ${order.paymentLabel || 'Confirmed'}`,
        color: getPaymentEmbedColor(order.paymentMethod),
        fields,
        footer: {
          text: `KALMA Bangladesh · ${order.date || new Date().toLocaleDateString('en-US')}`,
        },
        timestamp: new Date().toISOString(),
      },
    ],
  };

  const discordRes = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!discordRes.ok) {
    const errBody = await discordRes.text().catch(() => '');
    console.error('Discord webhook error body:', discordRes.status, errBody.slice(0, 300));
    throw new Error(`Discord webhook rejected request (${discordRes.status})`);
  }
}

export async function sendTestAlertToDiscord(
  webhookUrl: string,
  operatorEmail: string
): Promise<void> {
  const payload = {
    username: 'KALMA · Order Dispatch',
    content: '**Test Notification** — Kalma Operator Dashboard is connected to this Discord channel.',
    embeds: [
      {
        title: 'Discord Webhook Active',
        description: `Verified connection triggered by **${operatorEmail}**. New customer orders placed on the storefront will appear here automatically.`,
        color: 0x74c69d,
        timestamp: new Date().toISOString(),
      },
    ],
  };

  const discordRes = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!discordRes.ok) {
    throw new Error(`Discord webhook returned HTTP ${discordRes.status}`);
  }
}

export async function sendOrderStatusUpdateToDiscord(
  webhookUrl: string,
  order: VerifiedOrderSummary,
  newStatus: string
): Promise<void> {
  const formattedTotal = formatTotalDisplay(order.totalUSD, order.currency);
  const statusEmoji =
    newStatus === 'In Production' ? '🟡' :
    newStatus === 'Dispatched' ? '🔵' :
    newStatus === 'Delivered' ? '🟢' :
    newStatus === 'Cancelled' ? '🔴' : '⚪';

  const payload = {
    username: 'KALMA · Dispatch Status',
    content: `${statusEmoji} **Order ${order.orderId} Status Update** → **${newStatus}** (${formattedTotal})`,
    embeds: [
      {
        title: `Order ${order.orderId} · Status: ${newStatus}`,
        color: newStatus === 'Delivered' ? 0x40916c : newStatus === 'In Production' ? 0xc9a227 : 0x415a77,
        fields: [
          {
            name: 'Order Reference',
            value: `\`${order.orderId}\``,
            inline: true,
          },
          {
            name: 'Updated Status',
            value: `**${newStatus}**`,
            inline: true,
          },
          {
            name: 'Destination (Zilla)',
            value: order.destinationZone || 'Bangladesh',
            inline: true,
          },
          {
            name: 'Tracking Waybill',
            value: `\`${order.trackingNumber || 'Pending'}\``,
            inline: true,
          },
          {
            name: 'Total Amount',
            value: formattedTotal,
            inline: true,
          },
        ],
        footer: {
          text: `KALMA Operations · ${new Date().toLocaleDateString('en-US')}`,
        },
        timestamp: new Date().toISOString(),
      },
    ],
  };

  const discordRes = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!discordRes.ok) {
    const errBody = await discordRes.text().catch(() => '');
    console.error('Discord status update webhook error:', discordRes.status, errBody);
    throw new Error(`Discord webhook rejected request (${discordRes.status})`);
  }
}

export async function parseNetlifyRequest(reqOrEvent: any): Promise<{
  method: string;
  headers: Record<string, string>;
  jsonBody: any;
}> {
  if (reqOrEvent && typeof reqOrEvent.json === 'function' && typeof reqOrEvent.headers?.get === 'function') {
    const method = reqOrEvent.method || 'GET';
    const headers: Record<string, string> = {};
    reqOrEvent.headers.forEach((v: string, k: string) => { headers[k.toLowerCase()] = v; });
    const jsonBody = await reqOrEvent.json().catch(() => ({}));
    return { method, headers, jsonBody };
  }

  const method = reqOrEvent.httpMethod || reqOrEvent.method || 'GET';
  const headers: Record<string, string> = {};
  if (reqOrEvent.headers) {
    for (const [k, v] of Object.entries(reqOrEvent.headers)) {
      if (typeof v === 'string') headers[k.toLowerCase()] = v;
    }
  }
  let jsonBody = {};
  if (reqOrEvent.body) {
    try {
      jsonBody = JSON.parse(reqOrEvent.body);
    } catch {
      jsonBody = {};
    }
  }
  return { method, headers, jsonBody };
}

export function netlifyResponse(statusCode: number, data: any): { statusCode: number; headers: Record<string, string>; body: string } {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    body: JSON.stringify(data),
  };
}

