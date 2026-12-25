import express from 'express';
import { HttpError } from './errors.js';
import { requireAuth } from './middleware/auth.js';
import { errorHandler } from './middleware/error-handler.js';
import { latency } from './middleware/latency.js';
import { authRoutes } from './modules/auth/routes.js';
import { deliveryRoutes } from './modules/deliveries/routes.js';
import { earningsRoutes } from './modules/earnings/routes.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use(latency);
  app.use('/auth', authRoutes);
  app.use('/deliveries', requireAuth, deliveryRoutes);
  app.use('/earnings', requireAuth, earningsRoutes);

  app.use(() => {
    throw new HttpError(404, 'route_not_found', 'Rota não encontrada');
  });
  app.use(errorHandler);
  return app;
}
