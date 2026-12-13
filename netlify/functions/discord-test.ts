import firebaseConfig from '../../firebase-applet-config.json';
import {
  getValidatedDiscordWebhookUrl,
  netlifyResponse,
  parseNetlifyRequest,
  sendTestAlertToDiscord,
  verifyAdminFirebaseIdToken,
} from '../../server/discordBridge.ts';

export async function handler(event: any, context: any) {
  const { method, headers } = await parseNetlifyRequest(event);

  if (method !== 'POST') {
    return netlifyResponse(405, { ok: false, error: 'Method not allowed' });
  }

  try {
    const authHeader = headers['authorization'];
    const authResult = await verifyAdminFirebaseIdToken(authHeader, firebaseConfig);
    if (!authResult.authorized || !authResult.email) {
      return netlifyResponse(403, {
        ok: false,
        error: authResult.reason || 'Admin Google authentication required.',
      });
    }

    const webhookUrl = getValidatedDiscordWebhookUrl();
    if (!webhookUrl) {
      return netlifyResponse(400, {
        ok: false,
        error: 'DISCORD_WEBHOOK_URL is not configured or invalid.',
      });
    }

    await sendTestAlertToDiscord(webhookUrl, authResult.email);
    return netlifyResponse(200, { ok: true });
  } catch (err) {
    console.error('Netlify discord-test error:', err);
    return netlifyResponse(502, { ok: false, error: 'Discord rejected the test webhook.' });
  }
}

export const config = {
  path: '/api/discord/test',
};
