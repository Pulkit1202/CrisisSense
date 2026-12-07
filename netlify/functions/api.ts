import serverless from 'serverless-http';
import { createApp } from '../../server/src/app.js';

type ServerlessHandler = ReturnType<typeof serverless>;

let cachedHandler: ServerlessHandler | null = null;

function normalizeApiPath(rawPath: string): string {
  if (
    rawPath === '/.netlify/functions/api' ||
    rawPath.startsWith('/.netlify/functions/api/')
  ) {
    const suffix = rawPath.slice('/.netlify/functions/api'.length);
    return `/api${suffix}`;
  }
  return rawPath;
}

function getHandler(): ServerlessHandler {
  if (!cachedHandler) {
    if (!process.env.DB_PATH) {
      process.env.DB_PATH = '/tmp/crisissense.sqlite';
    }
    const app = createApp();
    cachedHandler = serverless(app);
  }
  return cachedHandler;
}

export async function handler(
  event: Record<string, unknown>,
  context: Record<string, unknown>
): Promise<unknown> {
  const normalizedEvent: Record<string, unknown> = { ...event };

  if (typeof normalizedEvent.path === 'string') {
    normalizedEvent.path = normalizeApiPath(normalizedEvent.path);
  }
  if (typeof normalizedEvent.rawPath === 'string') {
    normalizedEvent.rawPath = normalizeApiPath(normalizedEvent.rawPath);
  }

  return getHandler()(normalizedEvent, context);
}
