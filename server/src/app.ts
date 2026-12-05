import cors from 'cors';
import express, { type Express } from 'express';
import { type EnvConfig, loadEnv } from './config/env.js';

export function createApp(config: EnvConfig = loadEnv()): Express {
  const app = express();

  app.use(
    cors({
      origin: config.CLIENT_ORIGIN,
      credentials: false
    })
  );
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'crisissense-api',
      phase: 1,
      disclaimer: 'Synthetic data only. Advisory decision support; not clinically validated.',
      timestamp: new Date().toISOString()
    });
  });

  return app;
}
