import {
  getValidatedDiscordWebhookUrl,
  netlifyResponse,
  parseNetlifyRequest,
} from '../../server/discordBridge.ts';

export async function handler(event: any, context: any) {
  const { method } = await parseNetlifyRequest(event);

  if (method !== 'GET') {
    return netlifyResponse(405, { error: 'Method not allowed' });
  }

  const webhookUrl = getValidatedDiscordWebhookUrl();
  return netlifyResponse(200, { configured: Boolean(webhookUrl) });
}

export const config = {
  path: '/api/discord/status',
};
