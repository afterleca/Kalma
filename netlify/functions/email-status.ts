import { parseNetlifyRequest } from '../../server/discordBridge.ts';
import { emailJsonResponse, getEmailStatusPayload } from '../../server/emailBridge.ts';

export async function handler(event: any) {
  const { method } = await parseNetlifyRequest(event);

  if (method !== 'GET') {
    return emailJsonResponse(405, { error: 'Method not allowed' });
  }

  return emailJsonResponse(200, getEmailStatusPayload());
}

export const config = {
  path: '/api/email/status',
};
