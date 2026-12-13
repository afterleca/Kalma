import firebaseConfig from '../../firebase-applet-config.json';
import { parseNetlifyRequest } from '../../server/discordBridge.ts';
import { emailJsonResponse, executeSendTestEmail } from '../../server/emailBridge.ts';

export async function handler(event: any) {
  const { method, headers } = await parseNetlifyRequest(event);

  if (method !== 'POST') {
    return emailJsonResponse(405, { ok: false, error: 'Method not allowed' });
  }

  const result = await executeSendTestEmail({
    authHeader: headers['authorization'],
    firebaseConfig,
  });

  return emailJsonResponse(result.status, result.body);
}

export const config = {
  path: '/api/email/test',
};
