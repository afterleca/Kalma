import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkRateLimit,
  fetchVerifiedOrderFromFirestore,
  getValidatedDiscordWebhookUrl,
  isValidOrderIdFormat,
  markOrderNotified,
  sendOrderAlertToDiscord,
  sendOrderStatusUpdateToDiscord,
  sendTestAlertToDiscord,
  verifyAdminFirebaseIdToken,
  wasOrderRecentlyNotified,
  type FirebaseAppletConfig,
} from './server/discordBridge.ts';
import {
  executeSendInvoice,
  executeSendStatus,
  executeSendTestEmail,
  getEmailStatusPayload,
} from './server/emailBridge.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(
  fs.readFileSync(firebaseConfigPath, 'utf-8')
) as FirebaseAppletConfig;

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/discord/status', (_req, res) => {
    const webhookUrl = getValidatedDiscordWebhookUrl();
    res.json({ configured: Boolean(webhookUrl) });
  });

  app.post('/api/discord/notify-order', async (req, res) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (!checkRateLimit(clientIp, 12, 60_000)) {
        return res.status(429).json({ ok: false, error: 'Too many notification requests.' });
      }

      const rawOrderId = req.body?.orderId;
      if (!isValidOrderIdFormat(rawOrderId)) {
        return res.status(400).json({ ok: false, error: 'Invalid orderId format.' });
      }
      const orderId = rawOrderId.trim().toUpperCase();

      const webhookUrl = getValidatedDiscordWebhookUrl();
      if (!webhookUrl) {
        return res.status(200).json({
          ok: false,
          skipped: true,
          reason: 'Discord webhook not configured on server.',
        });
      }

      let allowDedupeBypass = false;
      if (req.body?.force === true && req.headers.authorization?.startsWith('Bearer ')) {
        const authResult = await verifyAdminFirebaseIdToken(
          req.headers.authorization,
          firebaseConfig
        );
        if (!authResult.authorized) {
          return res.status(403).json({
            ok: false,
            error: authResult.reason || 'Admin authorization required to resend.',
          });
        }
        allowDedupeBypass = true;
      }

      if (!allowDedupeBypass && wasOrderRecentlyNotified(orderId)) {
        return res.status(200).json({ ok: true, deduplicated: true });
      }

      const verifiedOrder = await fetchVerifiedOrderFromFirestore(orderId, firebaseConfig);
      if (!verifiedOrder) {
        return res.status(404).json({ ok: false, error: 'Order not found in archive.' });
      }

      await sendOrderAlertToDiscord(webhookUrl, verifiedOrder);
      markOrderNotified(orderId);

      return res.json({ ok: true });
    } catch (err) {
      console.error('Discord notify-order error:', err);
      return res.status(502).json({ ok: false, error: 'Failed to deliver Discord notification.' });
    }
  });

  app.post('/api/discord/test', async (req, res) => {
    try {
      const authResult = await verifyAdminFirebaseIdToken(
        req.headers.authorization,
        firebaseConfig
      );
      if (!authResult.authorized || !authResult.email) {
        return res.status(403).json({
          ok: false,
          error: authResult.reason || 'Admin Google authentication required.',
        });
      }

      const webhookUrl = getValidatedDiscordWebhookUrl();
      if (!webhookUrl) {
        return res.status(400).json({
          ok: false,
          error:
            'DISCORD_WEBHOOK_URL is not configured or invalid. Add it in Secrets / Environment Variables.',
        });
      }

      await sendTestAlertToDiscord(webhookUrl, authResult.email);
      return res.json({ ok: true });
    } catch (err) {
      console.error('Discord test error:', err);
      return res.status(502).json({ ok: false, error: 'Discord rejected the test webhook.' });
    }
  });

  app.post('/api/discord/status-update', async (req, res) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (!checkRateLimit(clientIp, 25, 60_000)) {
        return res.status(429).json({ ok: false, error: 'Too many notification requests.' });
      }

      const rawOrderId = req.body?.orderId;
      const newStatus = req.body?.status;
      if (!isValidOrderIdFormat(rawOrderId) || !newStatus) {
        return res.status(400).json({ ok: false, error: 'Invalid orderId or status format.' });
      }
      const orderId = rawOrderId.trim().toUpperCase();

      const webhookUrl = getValidatedDiscordWebhookUrl();
      if (!webhookUrl) {
        return res.status(200).json({
          ok: false,
          skipped: true,
          reason: 'Discord webhook not configured on server.',
        });
      }

      const verifiedOrder = await fetchVerifiedOrderFromFirestore(orderId, firebaseConfig);
      if (!verifiedOrder) {
        return res.status(404).json({ ok: false, error: 'Order not found in archive.' });
      }

      await sendOrderStatusUpdateToDiscord(webhookUrl, verifiedOrder, newStatus);
      return res.json({ ok: true });
    } catch (err) {
      console.error('Discord status-update error:', err);
      return res.status(502).json({ ok: false, error: 'Failed to deliver status update to Discord.' });
    }
  });

  app.get('/api/email/status', (_req, res) => {
    res.json(getEmailStatusPayload());
  });

  app.post('/api/email/send-invoice', async (req, res) => {
    const result = await executeSendInvoice({
      clientIp: req.ip || 'unknown',
      authHeader: req.headers.authorization,
      body: req.body,
      firebaseConfig,
    });
    return res.status(result.status).json(result.body);
  });

  app.post('/api/email/send-status', async (req, res) => {
    const result = await executeSendStatus({
      authHeader: req.headers.authorization,
      body: req.body,
      firebaseConfig,
    });
    return res.status(result.status).json(result.body);
  });

  app.post('/api/email/test', async (req, res) => {
    const result = await executeSendTestEmail({
      authHeader: req.headers.authorization,
      firebaseConfig,
    });
    return res.status(result.status).json(result.body);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
