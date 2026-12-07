import serverless from 'serverless-http';
import { createApp } from '../../server/src/app.js';

type ServerlessHandler = ReturnType<typeof serverless>;

let cachedHandler: ServerlessHandler | null = null;

function normalizeApiPath(rawPath: string): string {
  const trimmed = rawPath.trim();
  if (
    trimmed === '/.netlify/functions/api' ||
    trimmed.startsWith('/.netlify/functions/api/')
  ) {
    const suffix = trimmed.slice('/.netlify/functions/api'.length);
    return suffix ? `/api${suffix}` : '/api';
  }
  if (trimmed === '/api' || trimmed.startsWith('/api/')) {
    return trimmed;
  }
  return trimmed.startsWith('/') ? `/api${trimmed}` : `/api/${trimmed}`;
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
  try {
    const normalizedEvent: Record<string, unknown> = { ...(event ?? {}) };

    if (typeof normalizedEvent.path === 'string') {
      normalizedEvent.path = normalizeApiPath(normalizedEvent.path);
    }
    if (typeof normalizedEvent.rawPath === 'string') {
      normalizedEvent.rawPath = normalizeApiPath(normalizedEvent.rawPath);
    }
    if (typeof normalizedEvent.requestPath === 'string') {
      normalizedEvent.requestPath = normalizeApiPath(normalizedEvent.requestPath);
    }

    if (
      typeof normalizedEvent.path !== 'string' &&
      typeof normalizedEvent.rawPath !== 'string' &&
      typeof normalizedEvent.rawUrl === 'string'
    ) {
      try {
        const parsed = new URL(normalizedEvent.rawUrl);
        normalizedEvent.path = normalizeApiPath(parsed.pathname);
      } catch {
        // Ignore malformed rawUrl and let serverless-http fall back safely.
      }
    }

    return await getHandler()(normalizedEvent, context);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const stack = error instanceof Error ? error.stack : undefined;
    console.error('[CrisisSense Netlify Function Error]', {
      message,
      stack,
      path: event?.path,
      rawPath: event?.rawPath,
      requestPath: event?.requestPath,
      httpMethod: event?.httpMethod
    });

    return {
      statusCode: 500,
      headers: {
        'content-type': 'application/json; charset=utf-8'
      },
      body: JSON.stringify({
        error: 'CrisisSense API initialization or execution failed.',
        message
      })
    };
  }
}
