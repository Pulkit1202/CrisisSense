import assert from 'node:assert/strict';
import { IncomingMessage, ServerResponse } from 'node:http';
import { Socket } from 'node:net';
import test from 'node:test';
import type { Express } from 'express';
import { createApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';

interface TestResponse {
  statusCode: number;
  body: string;
}

function invokeApp(app: Express, method: string, url: string): Promise<TestResponse> {
  return new Promise((resolve, reject) => {
    const socket = new Socket();
    const req = new IncomingMessage(socket);
    req.method = method;
    req.url = url;
    req.headers = { host: 'localhost' };
    req.push(null);

    const res = new ServerResponse(req);
    const chunks: Buffer[] = [];

    const originalWrite = res.write.bind(res);
    res.write = ((chunk: unknown, ...rest: unknown[]) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      }
      return (originalWrite as (...args: unknown[]) => boolean)(chunk, ...rest);
    }) as typeof res.write;

    const originalEnd = res.end.bind(res);
    res.end = ((chunk?: unknown, ...rest: unknown[]) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      }
      const result = (originalEnd as (...args: unknown[]) => ServerResponse)(chunk, ...rest);
      resolve({
        statusCode: res.statusCode,
        body: Buffer.concat(chunks).toString('utf8')
      });
      return result;
    }) as typeof res.end;

    app(req, res, (err?: unknown) => {
      if (err) reject(err);
    });
  });
}

test('loadEnv supplies safe defaults', () => {
  const env = loadEnv({});
  assert.equal(env.PORT, 4000);
  assert.equal(env.CLIENT_ORIGIN, 'http://localhost:5173');
  assert.equal(env.AI_PROVIDER, 'none');
});

test('GET /api/health returns foundation health status', async () => {
  const app = createApp(loadEnv({}));
  const response = await invokeApp(app, 'GET', '/api/health');

  assert.equal(response.statusCode, 200);
  const payload = JSON.parse(response.body) as {
    status: string;
    service: string;
    phase: number;
    disclaimer: string;
  };
  assert.equal(payload.status, 'ok');
  assert.equal(payload.service, 'crisissense-api');
  assert.equal(payload.phase, 1);
  assert.match(payload.disclaimer, /Synthetic data only/i);
});
