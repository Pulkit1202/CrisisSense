import { Router } from 'express';
import type { DatabaseLike } from '../db/types.js';
import { z } from 'zod';
import { listResources, updateResourceAvailability } from '../services/commandService.js';
import type { SseHub } from '../services/sseHub.js';
import { parseWithSchema } from './validation.js';

const updateResourceSchema = z.object({
  available: z.coerce.number().int().min(0),
  detail: z.string().trim().min(2).max(160).optional()
});

export function createResourcesRouter(db: DatabaseLike, sseHub: SseHub): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    const resources = listResources(db);
    res.json({ resources });
  });

  router.patch('/:id', (req, res) => {
    const input = parseWithSchema(updateResourceSchema, req.body);
    const resource = updateResourceAvailability(
      db,
      sseHub,
      req.params.id,
      input.available,
      input.detail
    );
    res.json({ resource });
  });

  return router;
}
