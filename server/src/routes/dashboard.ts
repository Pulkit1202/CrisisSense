import { Router } from 'express';
import type { DatabaseLike } from '../db/types.js';
import { z } from 'zod';
import {
  getDashboardSummary,
  listActivityLogs,
  resetDemoData,
  simulateSurge
} from '../services/commandService.js';
import type { SseHub } from '../services/sseHub.js';
import { parseWithSchema } from './validation.js';

const activityQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25)
});

export function createDashboardRouter(db: DatabaseLike, sseHub: SseHub): Router {
  const router = Router();

  router.get('/dashboard/summary', (_req, res) => {
    const summary = getDashboardSummary(db);
    res.json({ summary });
  });

  router.get('/activity', (req, res) => {
    const { limit } = parseWithSchema(activityQuerySchema, req.query);
    const entries = listActivityLogs(db, limit);
    res.json({ entries });
  });

  router.post('/demo/reset', (_req, res) => {
    const summary = resetDemoData(db, sseHub);
    res.json({ status: 'reset', summary });
  });

  router.post('/demo/surge', (_req, res) => {
    const result = simulateSurge(db, sseHub);
    res.status(201).json({ status: 'surge_simulated', ...result });
  });

  return router;
}
