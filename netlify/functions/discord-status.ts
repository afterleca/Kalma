import { getValidatedDiscordWebhookUrl } from '../../server/discordBridge.ts';

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }
  const webhookUrl = getValidatedDiscordWebhookUrl();
  return Response.json({ configured: Boolean(webhookUrl) });
}

export const config = {
  path: '/api/discord/status',
};
