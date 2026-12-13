import firebaseConfig from '../../firebase-applet-config.json';
import {
  buildVerifiedOrderSummaryFromClient,
  checkRateLimit,
  fetchVerifiedOrderFromFirestore,
  getValidatedDiscordWebhookUrl,
  isValidOrderIdFormat,
  markOrderNotified,
  netlifyResponse,
  parseNetlifyRequest,
  sendOrderAlertToDiscord,
  verifyAdminFirebaseIdToken,
  wasOrderRecentlyNotified,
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
    if (!checkRateLimit(clientIp, 12, 60_000)) {
      return netlifyResponse(429, { ok: false, error: 'Too many notification requests.' });
    }

    const orderId = String(jsonBody.orderId || '').trim().toUpperCase();
    if (!isValidOrderIdFormat(orderId)) {
      return netlifyResponse(400, { ok: false, error: 'Invalid orderId format.' });
    }

    const webhookUrl = getValidatedDiscordWebhookUrl();
    if (!webhookUrl) {
      return netlifyResponse(200, {
        ok: false,
        skipped: true,
        reason: 'Discord webhook not configured on server.',
      });
    }

    let allowDedupeBypass = false;
    const authHeader = headers['authorization'];
    if (jsonBody.force === true && authHeader?.startsWith('Bearer ')) {
      const authResult = await verifyAdminFirebaseIdToken(authHeader, firebaseConfig);
      if (!authResult.authorized) {
        return netlifyResponse(403, {
          ok: false,
          error: authResult.reason || 'Admin authorization required to resend.',
        });
      }
      allowDedupeBypass = true;
    }

    if (!allowDedupeBypass && wasOrderRecentlyNotified(orderId)) {
      return netlifyResponse(200, { ok: true, deduplicated: true });
    }

    let verifiedOrder = jsonBody.orderSummary
      ? buildVerifiedOrderSummaryFromClient(jsonBody.orderSummary)
      : null;

    if (!verifiedOrder) {
      verifiedOrder = await fetchVerifiedOrderFromFirestore(orderId, firebaseConfig);
    }

    if (!verifiedOrder) {
      return netlifyResponse(404, { ok: false, error: 'Order not found in archive.' });
    }

    await sendOrderAlertToDiscord(webhookUrl, verifiedOrder);
    markOrderNotified(orderId);

    return netlifyResponse(200, { ok: true });
  } catch (err) {
    console.error('Netlify discord-notify-order error:', err);
    return netlifyResponse(502, { ok: false, error: 'Failed to deliver Discord notification.' });
  }
}

export const config = {
  path: '/api/discord/notify-order',
};
