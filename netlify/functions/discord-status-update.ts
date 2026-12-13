import firebaseConfig from '../../firebase-applet-config.json';
import {
  checkRateLimit,
  fetchVerifiedOrderFromFirestore,
  getValidatedDiscordWebhookUrl,
  isValidOrderIdFormat,
  sendOrderStatusUpdateToDiscord,
} from '../../server/discordBridge.ts';

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ ok: false, error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const clientIp =
      req.headers.get('x-nf-client-connection-ip') ||
      req.headers.get('x-forwarded-for') ||
      'netlify';
    if (!checkRateLimit(clientIp, 25, 60_000)) {
      return Response.json({ ok: false, error: 'Too many notification requests.' }, { status: 429 });
    }

    const body = (await req.json().catch(() => ({}))) as { orderId?: unknown; status?: unknown };
    if (!isValidOrderIdFormat(body.orderId) || !body.status) {
      return Response.json({ ok: false, error: 'Invalid orderId or status format.' }, { status: 400 });
    }
    const orderId = (body.orderId as string).trim().toUpperCase();
    const newStatus = body.status as string;

    const webhookUrl = getValidatedDiscordWebhookUrl();
    if (!webhookUrl) {
      return Response.json({
        ok: false,
        skipped: true,
        reason: 'Discord webhook not configured on server.',
      });
    }

    const verifiedOrder = await fetchVerifiedOrderFromFirestore(orderId, firebaseConfig);
    if (!verifiedOrder) {
      return Response.json({ ok: false, error: 'Order not found in archive.' }, { status: 404 });
    }

    await sendOrderStatusUpdateToDiscord(webhookUrl, verifiedOrder, newStatus);

    return Response.json({ ok: true });
  } catch (err) {
    console.error('Netlify discord-status-update error:', err);
    return Response.json(
      { ok: false, error: 'Failed to deliver status update to Discord.' },
      { status: 502 }
    );
  }
}

export const config = {
  path: '/api/discord/status-update',
};
