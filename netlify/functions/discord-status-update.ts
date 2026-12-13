import firebaseConfig from '../../firebase-applet-config.json';
import {
  checkRateLimit,
  fetchVerifiedOrderFromFirestore,
  getValidatedDiscordWebhookUrl,
  isValidOrderIdFormat,
  netlifyResponse,
  parseNetlifyRequest,
  sendOrderStatusUpdateToDiscord,
} from '../../server/discordBridge.ts';

export async function handler(event: any, context: any) {
  const { method, headers, jsonBody } = await parseNetlifyRequest(event);

  if (method !== 'POST') {
    return netlifyResponse(405, { ok: false, error: 'Method not allowed' });
  }

  try {
    const clientIp =
      headers['x-nf-client-connection-ip'] ||
      headers['x-forwarded-for'] ||
      'netlify';
    if (!checkRateLimit(clientIp, 25, 60_000)) {
      return netlifyResponse(429, { ok: false, error: 'Too many notification requests.' });
    }

    const orderId = String(jsonBody.orderId || '').trim().toUpperCase();
    const newStatus = String(jsonBody.status || '');
    if (!isValidOrderIdFormat(orderId) || !newStatus) {
      return netlifyResponse(400, { ok: false, error: 'Invalid orderId or status format.' });
    }

    const webhookUrl = getValidatedDiscordWebhookUrl();
    if (!webhookUrl) {
      return netlifyResponse(200, {
        ok: false,
        skipped: true,
        reason: 'Discord webhook not configured on server.',
      });
    }

    const verifiedOrder = await fetchVerifiedOrderFromFirestore(orderId, firebaseConfig);
    if (!verifiedOrder) {
      return netlifyResponse(404, { ok: false, error: 'Order not found in archive.' });
    }

    await sendOrderStatusUpdateToDiscord(webhookUrl, verifiedOrder, newStatus);

    return netlifyResponse(200, { ok: true });
  } catch (err) {
    console.error('Netlify discord-status-update error:', err);
    return netlifyResponse(502, { ok: false, error: 'Failed to deliver status update to Discord.' });
  }
}

export const config = {
  path: '/api/discord/status-update',
};
