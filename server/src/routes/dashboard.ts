import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import {
  getDashboardSummary,
  listActivityLogs,
  resetDemoData
} from '../services/commandService.js';
import type { SseHub } from '../services/sseHub.js';
import { parseWithSchema } from './validation.js';

const activityQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25)
});

export function createDashboardRouter(db: DatabaseSync, sseHub: SseHub): Router {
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

  return router;
}
