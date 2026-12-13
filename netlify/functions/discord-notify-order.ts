import firebaseConfig from '../../firebase-applet-config.json';
import {
  checkRateLimit,
  fetchVerifiedOrderFromFirestore,
  getValidatedDiscordWebhookUrl,
  isValidOrderIdFormat,
  markOrderNotified,
  sendOrderAlertToDiscord,
  wasOrderRecentlyNotified,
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
    if (!checkRateLimit(clientIp, 12, 60_000)) {
      return Response.json({ ok: false, error: 'Too many notification requests.' }, { status: 429 });
    }

    const body = (await req.json().catch(() => ({}))) as { orderId?: unknown };
    if (!isValidOrderIdFormat(body.orderId)) {
      return Response.json({ ok: false, error: 'Invalid orderId format.' }, { status: 400 });
    }
    const orderId = body.orderId.trim().toUpperCase();

    const webhookUrl = getValidatedDiscordWebhookUrl();
    if (!webhookUrl) {
      return Response.json({
        ok: false,
        skipped: true,
        reason: 'Discord webhook not configured on server.',
      });
    }

    if (wasOrderRecentlyNotified(orderId)) {
      return Response.json({ ok: true, deduplicated: true });
    }

    const verifiedOrder = await fetchVerifiedOrderFromFirestore(orderId, firebaseConfig);
    if (!verifiedOrder) {
      return Response.json({ ok: false, error: 'Order not found in archive.' }, { status: 404 });
    }

    await sendOrderAlertToDiscord(webhookUrl, verifiedOrder);
    markOrderNotified(orderId);

    return Response.json({ ok: true });
  } catch (err) {
    console.error('Netlify discord-notify-order error:', err);
    return Response.json(
      { ok: false, error: 'Failed to deliver Discord notification.' },
      { status: 502 }
    );
  }
}
