import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { type EnvConfig, isServerlessRuntime, loadEnv } from './config/env.js';
import { openDatabase } from './db/connection.js';
import { initializeSchema } from './db/schema.js';
import { seedDatabase } from './db/seed.js';
import type { DatabaseLike } from './db/types.js';
import { createAlertsRouter } from './routes/alerts.js';
import { createDashboardRouter } from './routes/dashboard.js';
import { createEventsRouter } from './routes/events.js';
import { createPatientsRouter } from './routes/patients.js';
import { createResourcesRouter } from './routes/resources.js';
import { ValidationError } from './routes/validation.js';
import type { FetchLike } from './services/aiCopilot.js';
import { ConflictError, NotFoundError } from './services/commandService.js';
import { SseHub } from './services/sseHub.js';

export interface CreateAppOptions {
  db?: DatabaseLike;
  sseHub?: SseHub;
  skipSeed?: boolean;
  fetchFn?: FetchLike;
}

export function createApp(
  config: EnvConfig = loadEnv(),
  options: CreateAppOptions = {}
): Express {
  const app = express();
  const db = options.db ?? openDatabase(config.DB_PATH);
  const sseHub = options.sseHub ?? new SseHub();

  initializeSchema(db);
  if (!options.skipSeed) {
    seedDatabase(db);
  }

  app.locals.db = db;
  app.locals.sseHub = sseHub;

  app.use(
    cors({
      origin: config.CLIENT_ORIGIN,
      credentials: false
    })
  );
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    const ping = db.prepare('SELECT 1 AS ok').get() as { ok: number };
    const aiMode =
      config.AI_PROVIDER !== 'none' && config.AI_API_KEY.trim().length > 0
        ? config.AI_PROVIDER
        : 'deterministic-fallback';

    res.json({
      status: 'ok',
      service: 'crisissense-api',
      phase: 5,
      db: ping.ok === 1 ? 'connected' : 'unavailable',
      aiMode,
      sseClients: sseHub.clientCount(),
      disclaimer: 'Simulated Triage Data — Not for Clinical Use. Advisory decision support only.',
      timestamp: new Date().toISOString()
    });
  });

  app.use('/api/patients', createPatientsRouter(db, sseHub, config, options.fetchFn));
  app.use('/api/resources', createResourcesRouter(db, sseHub));
  app.use('/api/alerts', createAlertsRouter(db, sseHub));
  app.use('/api/events', createEventsRouter(sseHub));
  app.use('/api', createDashboardRouter(db, sseHub));

  if (
    process.env.NODE_ENV === 'production' &&
    !isServerlessRuntime() &&
    typeof import.meta !== 'undefined' &&
    typeof import.meta.url === 'string' &&
    import.meta.url.length > 0
  ) {
    const clientDistDir = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      '../../client/dist'
    );
    const clientIndexPath = path.join(clientDistDir, 'index.html');

    if (fs.existsSync(clientDistDir) && fs.existsSync(clientIndexPath)) {
      app.use(express.static(clientDistDir));
      app.use((req, res, next) => {
        if (req.method !== 'GET' || req.path === '/api' || req.path.startsWith('/api/')) {
          next();
          return;
        }
        res.sendFile(clientIndexPath);
      });
    }
  }

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found.' });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ValidationError) {
      res.status(400).json({ error: err.message, issues: err.issues });
      return;
    }
    if (err instanceof NotFoundError) {
      res.status(404).json({ error: err.message });
      return;
    }
    if (err instanceof ConflictError) {
      res.status(409).json({ error: err.message });
      return;
    }
    console.error('[CrisisSense API Error]', err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
