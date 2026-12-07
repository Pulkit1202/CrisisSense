import { Router } from 'express';
import type { SseHub } from '../services/sseHub.js';

export function createEventsRouter(sseHub: SseHub): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    sseHub.addClient(res);
  });

  return router;
}
