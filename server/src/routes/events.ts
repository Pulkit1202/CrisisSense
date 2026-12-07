import { Router } from 'express';
import { isServerlessRuntime } from '../config/env.js';
import type { SseHub } from '../services/sseHub.js';

export function createEventsRouter(sseHub: SseHub): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    if (isServerlessRuntime()) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform'
      });
      res.write(
        `event: connected\ndata: ${JSON.stringify({
          status: 'connected',
          mode: 'serverless-polling-fallback',
          timestamp: new Date().toISOString()
        })}\n\n`
      );
      res.end();
      return;
    }

    sseHub.addClient(res);
  });

  return router;
}
