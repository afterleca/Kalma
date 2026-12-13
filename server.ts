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
  buildServerInvoiceHtml,
  buildServerStatusUpdateHtml,
  fetchOrderFromFirestoreForEmail,
  getSmtpCredentials,
  hasKalmaLogoFile,
  markInvoiceSent,
  sanitizeEmailAddress,
  sendMailViaGmailSmtp,
  wasInvoiceAlreadySent,
  type EmailOrderPayload,
} from './server/emailBridge.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(
  fs.readFileSync(firebaseConfigPath, 'utf-8')
) as FirebaseAppletConfig;

const ALLOWED_ORDER_STATUSES = new Set<EmailOrderPayload['status']>([
  'Confirmed',
  'In Production',
  'Dispatched',
  'Delivered',
  'Cancelled',
]);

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
    const creds = getSmtpCredentials();
    if (!creds) {
      return res.json({ configured: false, senderHint: null });
    }
    const [localPart, domainPart] = creds.user.split('@');
    const maskedLocal =
      localPart.length <= 2
        ? `${localPart[0] || '*'}*`
        : `${localPart.slice(0, 2)}***${localPart.slice(-1)}`;
    return res.json({
      configured: true,
      senderHint: `${maskedLocal}@${domainPart}`,
    });
  });

  app.post('/api/email/send-invoice', async (req, res) => {
    try {
      const clientIp = req.ip || 'unknown';
      if (!checkRateLimit(`email-inv:${clientIp}`, 6, 60_000)) {
        return res.status(429).json({ ok: false, error: 'Too many email requests.' });
      }

      const creds = getSmtpCredentials();
      if (!creds) {
        return res.status(200).json({
          ok: false,
          skipped: true,
          reason: 'Automatic Gmail SMTP is not configured on the server.',
        });
      }

      const rawOrderId = req.body?.orderId;
      if (!isValidOrderIdFormat(rawOrderId)) {
        return res.status(400).json({ ok: false, error: 'Invalid orderId format.' });
      }
      const orderId = rawOrderId.trim().toUpperCase();

      const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
      let isAdminCaller = false;
      let bearerIdToken: string | undefined;

      if (hasBearer) {
        const authResult = await verifyAdminFirebaseIdToken(
          req.headers.authorization,
          firebaseConfig
        );
        if (authResult.authorized) {
          isAdminCaller = true;
          bearerIdToken = req.headers.authorization!.slice('Bearer '.length).trim();
        }
      }

      if (!isAdminCaller && wasInvoiceAlreadySent(orderId)) {
        return res.status(200).json({ ok: true, deduplicated: true });
      }

      let orderPayload: EmailOrderPayload | null = null;

      if (isAdminCaller && bearerIdToken) {
        const fullDoc = await fetchOrderFromFirestoreForEmail(orderId, firebaseConfig, {
          collectionName: 'orders',
          bearerIdToken,
        });
        if (fullDoc && fullDoc.customer?.email) {
          const email = sanitizeEmailAddress(fullDoc.customer.email);
          if (email) {
            orderPayload = {
              ...fullDoc,
              customer: {
                fullName: fullDoc.customer.fullName || 'Valued Client',
                email,
                phone: fullDoc.customer.phone || '',
                address: fullDoc.customer.address || '',
                city: fullDoc.customer.city || '',
                zilla: fullDoc.customer.zilla || '',
                postalCode: fullDoc.customer.postalCode || '',
                country: fullDoc.customer.country || 'Bangladesh',
              },
            };
          }
        } else if (req.body?.customer?.email && Array.isArray(req.body?.items)) {
          // Local archive test/sample order sent by verified admin
          const fallbackEmail = sanitizeEmailAddress(req.body.customer.email);
          if (fallbackEmail) {
            orderPayload = {
              orderId,
              trackingNumber: String(req.body.trackingNumber || 'Pending').slice(0, 32),
              status: ALLOWED_ORDER_STATUSES.has(req.body.status) ? req.body.status : 'Confirmed',
              currency: String(req.body.currency || 'BDT').slice(0, 8),
              date: String(req.body.date || new Date().toLocaleDateString('en-US')).slice(0, 32),
              subtotalUSD: Math.max(0, Number(req.body.subtotalUSD) || 0),
              discountUSD: Math.max(0, Number(req.body.discountUSD) || 0),
              shippingUSD: Math.max(0, Number(req.body.shippingUSD) || 0),
              totalUSD: Math.max(0, Number(req.body.totalUSD) || 0),
              paymentMethod: String(req.body.paymentMethod || 'cod').slice(0, 20),
              paymentLabel: String(req.body.paymentLabel || 'Cash on Delivery').slice(0, 60),
              paymentStatus: String(req.body.paymentStatus || 'Confirmed').slice(0, 60),
              paymentTxId: String(req.body.paymentTxId || '').slice(0, 40),
              shippingMethod: String(req.body.shippingMethod || 'KALMA Courier').slice(0, 80),
              destinationZone: String(req.body.customer.country || 'Bangladesh').slice(0, 120),
              createdAtMs: Date.now(),
              customer: {
                fullName: String(req.body.customer.fullName || 'Valued Client').slice(0, 120),
                email: fallbackEmail,
                phone: String(req.body.customer.phone || '').slice(0, 32),
                address: String(req.body.customer.address || '').slice(0, 240),
                city: String(req.body.customer.city || '').slice(0, 100),
                zilla: String(req.body.customer.zilla || '').slice(0, 60),
                postalCode: String(req.body.customer.postalCode || '').slice(0, 32),
                country: String(req.body.customer.country || 'Bangladesh').slice(0, 80),
              },
              items: req.body.items.slice(0, 20).map((it: any) => ({
                name: String(it?.product?.name || 'Kalma Piece').slice(0, 120),
                selectedColor: String(it?.selectedColor || 'Standard').slice(0, 60),
                selectedSize: String(it?.selectedSize || 'M').slice(0, 40),
                quantity: Math.max(1, Math.min(99, Math.round(Number(it?.quantity) || 1))),
                unitPriceUSD: Math.max(0, Number(it?.product?.priceUSD) || 0),
              })),
            };
          }
        }
      } else {
        // Public checkout trigger: verify order exists in Firestore & was just created (< 15 min)
        const trackingDoc = await fetchOrderFromFirestoreForEmail(orderId, firebaseConfig, {
          collectionName: 'orderTracking',
        });
        if (!trackingDoc) {
          return res.status(404).json({ ok: false, error: 'Order not found in archive.' });
        }

        const ageMs = trackingDoc.createdAtMs > 0 ? Date.now() - trackingDoc.createdAtMs : 0;
        if (trackingDoc.createdAtMs > 0 && ageMs > 15 * 60_000) {
          return res.status(403).json({
            ok: false,
            error: 'Automatic checkout invoice window expired. Resend from Operator Dashboard.',
          });
        }

        const customerBody = req.body?.customer;
        const recipientEmail = sanitizeEmailAddress(customerBody?.email);
        if (!recipientEmail) {
          return res.status(400).json({ ok: false, error: 'Valid client email is required.' });
        }

        const subtotalUSD = Math.max(
          0,
          Number(req.body?.subtotalUSD) || trackingDoc.subtotalUSD || trackingDoc.totalUSD
        );
        const discountUSD = Math.max(0, Number(req.body?.discountUSD) || 0);
        const shippingUSD = Math.max(0, Number(req.body?.shippingUSD) || 0);

        orderPayload = {
          ...trackingDoc,
          subtotalUSD,
          discountUSD,
          shippingUSD,
          customer: {
            fullName: String(customerBody?.fullName || 'Valued Client').slice(0, 120),
            email: recipientEmail,
            phone: String(customerBody?.phone || '').slice(0, 32),
            address: String(customerBody?.address || '').slice(0, 240),
            city: String(customerBody?.city || '').slice(0, 100),
            zilla: String(customerBody?.zilla || '').slice(0, 60),
            postalCode: String(customerBody?.postalCode || '').slice(0, 32),
            country: String(customerBody?.country || 'Bangladesh').slice(0, 80),
          },
        };
      }

      if (!orderPayload) {
        return res.status(404).json({ ok: false, error: 'Order email details could not be verified.' });
      }

      const includeLogo = hasKalmaLogoFile();
      const { subject, html } = buildServerInvoiceHtml(orderPayload, includeLogo);
      const sent = await sendMailViaGmailSmtp({
        to: orderPayload.customer.email,
        subject,
        html,
        includeLogo,
      });

      markInvoiceSent(orderId);
      return res.json({ ok: true, messageId: sent.messageId, to: orderPayload.customer.email });
    } catch (err) {
      console.error('Auto email invoice error:', err);
      return res.status(502).json({
        ok: false,
        error: 'Automatic Gmail SMTP delivery failed. Verify GMAIL_USER and GMAIL_APP_PASSWORD.',
      });
    }
  });

  app.post('/api/email/send-status', async (req, res) => {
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

      const creds = getSmtpCredentials();
      if (!creds) {
        return res.status(200).json({
          ok: false,
          skipped: true,
          reason: 'Automatic Gmail SMTP is not configured on the server.',
        });
      }

      const rawOrderId = req.body?.orderId;
      const nextStatus = req.body?.status as EmailOrderPayload['status'];
      if (!isValidOrderIdFormat(rawOrderId) || !ALLOWED_ORDER_STATUSES.has(nextStatus)) {
        return res.status(400).json({ ok: false, error: 'Invalid orderId or status.' });
      }
      const orderId = rawOrderId.trim().toUpperCase();
      const bearerIdToken = req.headers.authorization!.slice('Bearer '.length).trim();

      let orderPayload: EmailOrderPayload | null = null;
      const fullDoc = await fetchOrderFromFirestoreForEmail(orderId, firebaseConfig, {
        collectionName: 'orders',
        bearerIdToken,
      });

      if (fullDoc && fullDoc.customer?.email) {
        const email = sanitizeEmailAddress(fullDoc.customer.email);
        if (email) {
          orderPayload = {
            ...fullDoc,
            status: nextStatus,
            customer: {
              fullName: fullDoc.customer.fullName || 'Valued Client',
              email,
              phone: fullDoc.customer.phone || '',
              address: fullDoc.customer.address || '',
              city: fullDoc.customer.city || '',
              zilla: fullDoc.customer.zilla || '',
              postalCode: fullDoc.customer.postalCode || '',
              country: fullDoc.customer.country || 'Bangladesh',
            },
          };
        }
      } else if (req.body?.orderFallback?.customer?.email) {
        const fb = req.body.orderFallback;
        const email = sanitizeEmailAddress(fb.customer.email);
        if (email) {
          orderPayload = {
            orderId,
            trackingNumber: String(fb.trackingNumber || 'Pending').slice(0, 32),
            status: nextStatus,
            currency: String(fb.currency || 'BDT').slice(0, 8),
            date: String(fb.date || new Date().toLocaleDateString('en-US')).slice(0, 32),
            subtotalUSD: Math.max(0, Number(fb.subtotalUSD) || 0),
            discountUSD: Math.max(0, Number(fb.discountUSD) || 0),
            shippingUSD: Math.max(0, Number(fb.shippingUSD) || 0),
            totalUSD: Math.max(0, Number(fb.totalUSD) || 0),
            paymentMethod: String(fb.paymentMethod || 'cod').slice(0, 20),
            paymentLabel: String(fb.paymentLabel || 'Cash on Delivery').slice(0, 60),
            paymentStatus: String(fb.paymentStatus || 'Confirmed').slice(0, 60),
            paymentTxId: String(fb.paymentTxId || '').slice(0, 40),
            shippingMethod: String(fb.shippingMethod || 'KALMA Courier').slice(0, 80),
            destinationZone: String(fb.customer.country || 'Bangladesh').slice(0, 120),
            createdAtMs: Date.now(),
            customer: {
              fullName: String(fb.customer.fullName || 'Valued Client').slice(0, 120),
              email,
              phone: String(fb.customer.phone || '').slice(0, 32),
              address: String(fb.customer.address || '').slice(0, 240),
              city: String(fb.customer.city || '').slice(0, 100),
              zilla: String(fb.customer.zilla || '').slice(0, 60),
              postalCode: String(fb.customer.postalCode || '').slice(0, 32),
              country: String(fb.customer.country || 'Bangladesh').slice(0, 80),
            },
            items: Array.isArray(fb.items)
              ? fb.items.slice(0, 20).map((it: any) => ({
                  name: String(it?.product?.name || 'Kalma Piece').slice(0, 120),
                  selectedColor: String(it?.selectedColor || 'Standard').slice(0, 60),
                  selectedSize: String(it?.selectedSize || 'M').slice(0, 40),
                  quantity: Math.max(1, Math.min(99, Math.round(Number(it?.quantity) || 1))),
                  unitPriceUSD: Math.max(0, Number(it?.product?.priceUSD) || 0),
                }))
              : [],
          };
        }
      }

      if (!orderPayload) {
        return res.status(404).json({ ok: false, error: 'Order recipient email not found.' });
      }

      const includeLogo = hasKalmaLogoFile();
      const { subject, html } = buildServerStatusUpdateHtml(orderPayload, nextStatus, includeLogo);
      const sent = await sendMailViaGmailSmtp({
        to: orderPayload.customer.email,
        subject,
        html,
        includeLogo,
      });

      return res.json({ ok: true, messageId: sent.messageId, to: orderPayload.customer.email });
    } catch (err) {
      console.error('Auto status email error:', err);
      return res.status(502).json({
        ok: false,
        error: 'Automatic Gmail SMTP delivery failed.',
      });
    }
  });

  app.post('/api/email/test', async (req, res) => {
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

      const creds = getSmtpCredentials();
      if (!creds) {
        return res.status(400).json({
          ok: false,
          error:
            'GMAIL_USER and GMAIL_APP_PASSWORD are not configured yet. Add both in AI Studio Secrets.',
        });
      }

      const sampleOrder: EmailOrderPayload = {
        orderId: 'KLM-000000',
        trackingNumber: 'DHL-EXP-TEST0001',
        status: 'Confirmed',
        currency: 'BDT',
        date: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        subtotalUSD: 145,
        discountUSD: 0,
        shippingUSD: 0,
        totalUSD: 145,
        paymentMethod: 'cod',
        paymentLabel: 'Cash on Delivery (COD)',
        paymentStatus: 'Auto-Mailer Active',
        paymentTxId: '',
        shippingMethod: 'Dhaka Metro Courier',
        destinationZone: 'Banani, Dhaka Zilla, Bangladesh',
        createdAtMs: Date.now(),
        customer: {
          fullName: 'KALMA Store Owner',
          email: authResult.email,
          phone: '01700000000',
          address: 'Atelier Verification Dispatch',
          city: 'Banani',
          zilla: 'Dhaka',
          postalCode: '1213',
          country: 'Bangladesh',
        },
        items: [
          {
            name: 'Baddie Bhabhi Ka Top',
            selectedColor: 'Obsidian Rib',
            selectedSize: 'S',
            quantity: 1,
            unitPriceUSD: 98,
          },
        ],
      };

      const includeLogo = hasKalmaLogoFile();
      const { html } = buildServerInvoiceHtml(sampleOrder, includeLogo);
      const sent = await sendMailViaGmailSmtp({
        to: authResult.email,
        subject: 'KALMA — Automatic Gmail SMTP Verified',
        html,
        includeLogo,
      });

      return res.json({ ok: true, messageId: sent.messageId, to: authResult.email });
    } catch (err) {
      console.error('Email test error:', err);
      return res.status(502).json({
        ok: false,
        error: 'Gmail SMTP rejected credentials. Ensure 2-Step Verification and a valid 16-char App Password are used.',
      });
    }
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
