import firebaseConfig from '../../firebase-applet-config.json';
import { parseNetlifyRequest } from '../../server/discordBridge.ts';
import { emailJsonResponse, executeSendInvoice } from '../../server/emailBridge.ts';

export async function handler(event: any) {
  const { method, headers, jsonBody } = await parseNetlifyRequest(event);

  if (method !== 'POST') {
    return emailJsonResponse(405, { ok: false, error: 'Method not allowed' });
  }

  const clientIp =
    headers['x-nf-client-connection-ip'] ||
    headers['x-forwarded-for'] ||
    'netlify';

  const result = await executeSendInvoice({
    clientIp,
    authHeader: headers['authorization'],
    body: jsonBody,
    firebaseConfig,
  });

  return emailJsonResponse(result.status, result.body);
}

export const config = {
  path: '/api/email/send-invoice',
};
