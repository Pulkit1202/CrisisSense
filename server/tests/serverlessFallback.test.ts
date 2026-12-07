import assert from 'node:assert/strict';
import test from 'node:test';
import { handler as netlifyHandler } from '../../netlify/functions/api.js';
import { createApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';
import { openDatabase } from '../src/db/connection.js';
import type {
  ActivityLogEntry,
  EmergencyAlert,
  HospitalResource,
  TriagePatient
} from '../src/types/domain.js';
import { invokeApp } from './helpers/invokeApp.js';

test('loadEnv defaults DB_PATH to /tmp/crisissense.sqlite in serverless environments', () => {
  const localEnv = loadEnv({});
  assert.equal(localEnv.DB_PATH, './server/data/crisissense.sqlite');

  const netlifyEnv = loadEnv({ NETLIFY: 'true' });
  assert.equal(netlifyEnv.DB_PATH, '/tmp/crisissense.sqlite');

  const lambdaEnv = loadEnv({ LAMBDA_TASK_ROOT: '/var/task' });
  assert.equal(lambdaEnv.DB_PATH, '/tmp/crisissense.sqlite');

  const explicitEnv = loadEnv({ NETLIFY: 'true', DB_PATH: ':memory:' });
  assert.equal(explicitEnv.DB_PATH, ':memory:');
});

test('openDatabase falls back to pure-JS in-memory store when node:sqlite fails to load or initialize', async () => {
  const dbMissingSqlite = openDatabase('/readonly/crisissense.sqlite', {
    loadSqlite: () => null
  });
  assert.equal(dbMissingSqlite.dialect, 'memory');

  const dbBrokenInit = openDatabase('/readonly/crisissense.sqlite', {
    loadSqlite: () => ({
      DatabaseSync: class {
        constructor() {
          throw new Error('SQLITE_CANTOPEN: unable to open database file');
        }
      } as never
    })
  });
  assert.equal(dbBrokenInit.dialect, 'memory');

  try {
    const app = createApp(loadEnv({}), { db: dbBrokenInit });

    const healthRes = await invokeApp(app, 'GET', '/api/health');
    assert.equal(healthRes.statusCode, 200);
    const health = JSON.parse(healthRes.body) as { status: string; db: string };
    assert.equal(health.status, 'ok');
    assert.equal(health.db, 'connected');

    const summaryRes = await invokeApp(app, 'GET', '/api/dashboard/summary');
    assert.equal(summaryRes.statusCode, 200);
    const { summary } = JSON.parse(summaryRes.body) as {
      summary: {
        totalPatients: number;
        criticalCases: number;
        availableBeds: number;
        unacknowledgedAlerts: number;
      };
    };
    assert.equal(summary.totalPatients, 10);
    assert.equal(summary.criticalCases, 5);
    assert.equal(summary.availableBeds, 9);
    assert.equal(summary.unacknowledgedAlerts, 3);

    const esiOneRes = await invokeApp(app, 'GET', '/api/patients?esi=1');
    assert.equal(esiOneRes.statusCode, 200);
    const { patients: esiOnePatients } = JSON.parse(esiOneRes.body) as {
      patients: TriagePatient[];
    };
    assert.equal(esiOnePatients.length, 2);

    const createPatientRes = await invokeApp(app, 'POST', '/api/patients', {
      name: 'Taylor Brooks',
      age: 64,
      sex: 'F',
      arrivalMode: 'Ambulance',
      chiefComplaint: 'Severe shortness of breath and crushing chest pain',
      vitals: {
        hr: 132,
        bpSystolic: 86,
        bpDiastolic: 54,
        spo2: 87,
        respRate: 28,
        tempC: 36.8
      }
    });
    assert.equal(createPatientRes.statusCode, 201);
    const createdPayload = JSON.parse(createPatientRes.body) as {
      patient: TriagePatient;
      createdAlert: EmergencyAlert | null;
    };
    assert.equal(createdPayload.patient.esiLevel, 1);
    assert.ok(createdPayload.createdAlert);

    const overrideRes = await invokeApp(app, 'PATCH', '/api/patients/pat-03/triage', {
      esiLevel: 1,
      overrideReason: 'Escalated in memory fallback verification'
    });
    assert.equal(overrideRes.statusCode, 200);

    const assignRes = await invokeApp(app, 'POST', '/api/patients/pat-02/assign', {
      resourceId: 'res-trauma',
      locationLabel: 'Trauma Bay 2'
    });
    assert.equal(assignRes.statusCode, 200);

    const conflictRes = await invokeApp(app, 'POST', '/api/patients/pat-03/assign', {
      resourceId: 'res-trauma'
    });
    assert.equal(conflictRes.statusCode, 409);

    const resourceUpdateRes = await invokeApp(app, 'PATCH', '/api/resources/res-ed', {
      available: 4,
      detail: '24 occupied · Surge protocol'
    });
    assert.equal(resourceUpdateRes.statusCode, 200);
    const { resource: updatedResource } = JSON.parse(resourceUpdateRes.body) as {
      resource: HospitalResource;
    };
    assert.equal(updatedResource.available, 4);

    const manualAlertRes = await invokeApp(app, 'POST', '/api/alerts', {
      severity: 'high',
      title: 'Diversion Advisory',
      message: 'Trauma bays saturated; coordinate regional EMS diversion.'
    });
    assert.equal(manualAlertRes.statusCode, 201);

    const ackRes = await invokeApp(app, 'PATCH', '/api/alerts/alt-01/ack', {
      actor: 'Charge RN'
    });
    assert.equal(ackRes.statusCode, 200);

    const activityRes = await invokeApp(app, 'GET', '/api/activity?limit=10');
    assert.equal(activityRes.statusCode, 200);
    const { entries } = JSON.parse(activityRes.body) as { entries: ActivityLogEntry[] };
    assert.ok(entries.length >= 5);

    const surgeRes = await invokeApp(app, 'POST', '/api/demo/surge');
    assert.equal(surgeRes.statusCode, 201);

    const resetRes = await invokeApp(app, 'POST', '/api/demo/reset');
    assert.equal(resetRes.statusCode, 200);
    const resetBody = JSON.parse(resetRes.body) as { summary: { totalPatients: number } };
    assert.equal(resetBody.summary.totalPatients, 10);
  } finally {
    dbMissingSqlite.close();
    dbBrokenInit.close();
  }
});

test('Netlify function handler normalizes paths, serves /api/*, and catches unexpected errors as JSON', async () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevNetlify = process.env.NETLIFY;
  const prevDbPath = process.env.DB_PATH;

  process.env.NODE_ENV = 'production';
  process.env.NETLIFY = 'true';
  process.env.DB_PATH = ':memory:';

  try {
    const healthRes = (await netlifyHandler(
      {
        httpMethod: 'GET',
        path: '/.netlify/functions/api/health',
        headers: {}
      },
      {}
    )) as { statusCode: number; body: string };

    assert.equal(healthRes.statusCode, 200);
    const healthPayload = JSON.parse(healthRes.body) as { status: string; db: string };
    assert.equal(healthPayload.status, 'ok');
    assert.equal(healthPayload.db, 'connected');

    const eventsRes = (await netlifyHandler(
      {
        httpMethod: 'GET',
        path: '/.netlify/functions/api/events',
        headers: {}
      },
      {}
    )) as { statusCode: number; body: string };
    assert.equal(eventsRes.statusCode, 200);
    assert.match(eventsRes.body, /event: connected/);

    const errRes = (await netlifyHandler(
      {
        httpMethod: 'POST',
        path: '/.netlify/functions/api/patients',
        body: true,
        headers: {}
      },
      {}
    )) as { statusCode: number; headers: Record<string, string>; body: string };
    assert.equal(errRes.statusCode, 500);
    assert.match(errRes.headers['content-type'], /application\/json/i);
    const errPayload = JSON.parse(errRes.body) as { error: string; message: string };
    assert.ok(errPayload.error);
    assert.match(errPayload.message, /Unexpected event\.body type/i);
  } finally {
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;

    if (prevNetlify === undefined) delete process.env.NETLIFY;
    else process.env.NETLIFY = prevNetlify;

    if (prevDbPath === undefined) delete process.env.DB_PATH;
    else process.env.DB_PATH = prevDbPath;
  }
});
