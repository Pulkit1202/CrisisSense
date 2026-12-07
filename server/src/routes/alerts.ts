import { Router } from 'express';
import type { DatabaseLike } from '../db/types.js';
import { z } from 'zod';
import {
  acknowledgeAlert,
  createManualAlert,
  listAlerts
} from '../services/commandService.js';
import type { SseHub } from '../services/sseHub.js';
import { parseWithSchema } from './validation.js';

const createAlertSchema = z.object({
  severity: z.enum(['critical', 'high', 'warning']),
  title: z.string().trim().min(3).max(120),
  message: z.string().trim().min(5).max(400),
  relatedMrn: z.string().trim().max(24).optional(),
  actor: z.string().trim().max(80).optional()
});

const ackAlertSchema = z.object({
  actor: z.string().trim().min(2).max(80).optional()
});

export function createAlertsRouter(db: DatabaseLike, sseHub: SseHub): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    const alerts = listAlerts(db);
    res.json({ alerts });
  });

  router.post('/', (req, res) => {
    const input = parseWithSchema(createAlertSchema, req.body);
    const alert = createManualAlert(db, sseHub, input);
    res.status(201).json({ alert });
  });

  router.patch('/:id/ack', (req, res) => {
    const input = parseWithSchema(ackAlertSchema, req.body ?? {});
    const alert = acknowledgeAlert(db, sseHub, req.params.id, input.actor);
    res.json({ alert });
  });

  return router;
}
