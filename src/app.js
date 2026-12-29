import 'dotenv/config';

import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import healthRoutes from './routes/health.routes.js';
import databaseHealthRoutes from './routes/database-health.routes.js';
import { notFoundHandler } from './middleware/not-found.js';
import { errorHandler } from './middleware/error-handler.js';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const publicDirectory = path.resolve(currentDirectory, '../public');

export function createApp() {
  const app = express();

  // Vercel runs behind a trusted proxy. Local development remains unchanged.
  if (process.env.VERCEL === '1' || process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
  }

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));

  // Avoid logging query strings or request bodies, which may contain sensitive data.
  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan(':method :status :response-time ms'));
  }

  // Vercel serves public/ through its CDN. This middleware also serves it locally.
  app.use(express.static(publicDirectory, { index: 'index.html' }));

  app.use('/api', healthRoutes);
  app.use('/api', databaseHealthRoutes);
  app.get('/healthz', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();

export default app;
