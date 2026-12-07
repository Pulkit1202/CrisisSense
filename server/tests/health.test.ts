import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';
import { openDatabase } from '../src/db/connection.js';
import { invokeApp } from './helpers/invokeApp.js';

test('loadEnv supplies safe defaults', () => {
  const env = loadEnv({});
  assert.equal(env.PORT, 4000);
  assert.equal(env.CLIENT_ORIGIN, 'http://localhost:5173');
  assert.equal(env.AI_PROVIDER, 'none');
});

test('GET /api/health returns Phase 3 database-connected health status', async () => {
  const db = openDatabase(':memory:');
  try {
    const app = createApp(loadEnv({}), { db });
    const response = await invokeApp(app, 'GET', '/api/health');

    assert.equal(response.statusCode, 200);
    const payload = JSON.parse(response.body) as {
      status: string;
      service: string;
      phase: number;
      db: string;
      aiMode: string;
      disclaimer: string;
    };
    assert.equal(payload.status, 'ok');
    assert.equal(payload.service, 'crisissense-api');
    assert.equal(payload.phase, 5);
    assert.equal(payload.db, 'connected');
    assert.equal(payload.aiMode, 'deterministic-fallback');
    assert.match(payload.disclaimer, /Simulated Triage Data/i);
  } finally {
    db.close();
  }
});
