import firebaseConfig from '../../firebase-applet-config.json';
import {
  getValidatedDiscordWebhookUrl,
  sendTestAlertToDiscord,
  verifyAdminFirebaseIdToken,
} from '../../server/discordBridge.ts';

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ ok: false, error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const authResult = await verifyAdminFirebaseIdToken(
      req.headers.get('authorization') || undefined,
      firebaseConfig
    );
    if (!authResult.authorized || !authResult.email) {
      return Response.json(
        { ok: false, error: authResult.reason || 'Admin Google authentication required.' },
        { status: 403 }
      );
    }

    const webhookUrl = getValidatedDiscordWebhookUrl();
    if (!webhookUrl) {
      return Response.json(
        {
          ok: false,
          error:
            'DISCORD_WEBHOOK_URL is not configured or invalid. Add it in Netlify Environment Variables.',
        },
        { status: 400 }
      );
    }

    await sendTestAlertToDiscord(webhookUrl, authResult.email);
    return Response.json({ ok: true });
  } catch (err) {
    console.error('Netlify discord-test error:', err);
    return Response.json({ ok: false, error: 'Discord rejected the test webhook.' }, { status: 502 });
  }
}

export const config = {
  path: '/api/discord/test',
};
