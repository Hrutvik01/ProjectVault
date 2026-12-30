import 'dotenv/config';

import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import healthRoutes from './routes/health.routes.js';
import databaseHealthRoutes from './routes/database-health.routes.js';
import authRoutes from './routes/auth.routes.js';
import projectsRoutes from './routes/projects.routes.js';
import foldersRoutes from './routes/folders.routes.js';
import documentsRoutes from './routes/documents.routes.js';
import imagesRoutes from './routes/images.routes.js';
// PHASE 11: LINK ROUTES
import linksRoutes from './routes/links.routes.js';
// PHASE 12: AI CHAT ROUTES
import aiChatsRoutes from './routes/ai-chats.routes.js';
import archivesRoutes from './routes/archives.routes.js';
import notesRoutes from './routes/notes.routes.js';
import discoveryRoutes from './routes/discovery.routes.js';
import settingsRoutes from './routes/settings.routes.js';
import recentDocumentsRoutes from './routes/recent-documents.routes.js';
import { createSessionMiddleware } from './security/session.js';
import { csrfProtection } from './middleware/csrf.js';
import { requireAuth } from './middleware/require-auth.js';
import { notFoundHandler } from './middleware/not-found.js';
import { errorHandler } from './middleware/error-handler.js';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const publicDirectory = path.resolve(currentDirectory, '../public');

export function createApp() {
  const app = express();

  if (process.env.VERCEL === '1' || process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
  }

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));
  app.use(createSessionMiddleware());

  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan(':method :status :response-time ms'));
  }

  app.use('/css', express.static(path.join(publicDirectory, 'css'), { fallthrough: false }));
  app.use('/js', express.static(path.join(publicDirectory, 'js'), { fallthrough: false }));
  app.use('/assets', express.static(path.join(publicDirectory, 'assets'), { fallthrough: false }));

  app.get('/healthz', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api', healthRoutes);
  app.use('/api', databaseHealthRoutes);
  app.use('/api/auth', authRoutes);

  app.get('/login', (_req, res) => {
    res.set('Cache-Control', 'no-store');
    res.sendFile(path.join(publicDirectory, 'login.html'));
  });

  app.get(['/','/index.html'], (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (req.session?.authenticated !== true) return res.redirect(302, '/login');
    return res.sendFile(path.join(publicDirectory, 'index.html'));
  });

  app.use('/api', requireAuth, csrfProtection);
  app.use('/api/projects', projectsRoutes);
  app.use('/api/projects/:projectId/folders', foldersRoutes);
  app.use('/api/projects', documentsRoutes);
  app.use('/api/projects', imagesRoutes);
  // PHASE 11: LINK API
  app.use('/api/projects', linksRoutes);
  // PHASE 12: AI CHAT API
  app.use('/api/projects', aiChatsRoutes);
  // PHASE 13: ARCHIVE API
  app.use('/api/projects', archivesRoutes);
  // PHASE 14: NOTES API
  app.use('/api/projects', notesRoutes);
  // PHASE 15: SEARCH AND RESOURCE FAVORITES API
  app.use('/api', discoveryRoutes);
  // PHASE 16: WORKSPACE SETTINGS API
  app.use('/api/settings', settingsRoutes);
  app.use('/api/documents/recent', recentDocumentsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

const app = createApp();
export default app;
