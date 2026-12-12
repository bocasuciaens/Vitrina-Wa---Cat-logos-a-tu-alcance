import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  createMercadoPagoPreference,
  processMercadoPagoWebhook,
} from './server/mercadopago.ts';
import { getUserSubscription } from './server/subscriptionStore.ts';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/crear-pago', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const result = await createMercadoPagoPreference({
      userEmail: body.userEmail,
      email: body.email,
      userId: body.userId,
      planKey: body.planKey,
      planId: body.planId,
      billingCycle: body.billingCycle,
    });
    if (result.error && !result.configured) {
      res.status(400).json(result);
      return;
    }
    res.status(200).json(result);
  });

  app.post('/api/checkout/mercadopago', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const hostHeader = req.get('host');
    const protocol = req.protocol || 'https';
    const derivedOrigin = hostHeader ? `${protocol}://${hostHeader}` : '';

    const result = await createMercadoPagoPreference({
      planId: body.planId,
      billingCycle: body.billingCycle,
      planKey: body.planKey,
      userId: body.userId,
      userEmail: body.userEmail,
      email: body.email,
      originUrl: body.originUrl || derivedOrigin,
    });

    res.status(200).json(result);
  });

  app.post('/api/webhooks/mercadopago', async (req, res) => {
    const outcome = await processMercadoPagoWebhook({
      body: (req.body || {}) as Record<string, unknown>,
      query: (req.query || {}) as Record<string, unknown>,
      headers: req.headers,
    });
    res.status(200).json(outcome);
  });

  app.get('/api/estado-suscripcion', async (req, res) => {
    const rawUserEmail =
      req.query.userEmail ||
      req.query.userId ||
      req.get('x-user-email') ||
      req.get('x-user-id');
    const status = await getUserSubscription(rawUserEmail);
    res.status(200).json({
      active: status.active,
      planKey: status.planKey,
      expiresAt: status.expiresAt,
      subscription: status.subscription,
    });
  });

  app.get('/api/subscription/status', async (req, res) => {
    const rawUserId =
      req.query.userEmail ||
      req.query.userId ||
      req.get('x-user-email') ||
      req.get('x-user-id');
    const status = await getUserSubscription(rawUserId);
    res.status(200).json(status);
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`MiVitrinaWa server running on port ${port}`);
  });
}

startServer();
