import assert from 'node:assert/strict';
import { IncomingMessage, ServerResponse } from 'node:http';
import { Socket } from 'node:net';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';
import { openDatabase } from '../src/db/connection.js';
import type { EmergencyAlert, TriagePatient } from '../src/types/domain.js';
import { invokeApp } from './helpers/invokeApp.js';

test('GET /api/dashboard/summary and GET /api/patients return seeded triage overview', async () => {
  const db = openDatabase(':memory:');
  try {
    const app = createApp(loadEnv({}), { db });

    const summaryRes = await invokeApp(app, 'GET', '/api/dashboard/summary');
    assert.equal(summaryRes.statusCode, 200);
    const { summary } = JSON.parse(summaryRes.body) as {
      summary: { totalPatients: number; criticalCases: number; availableBeds: number };
    };
    assert.equal(summary.totalPatients, 10);
    assert.equal(summary.criticalCases, 5);
    assert.equal(summary.availableBeds, 9);

    const esiOneRes = await invokeApp(app, 'GET', '/api/patients?esi=1');
    assert.equal(esiOneRes.statusCode, 200);
    const { patients } = JSON.parse(esiOneRes.body) as { patients: TriagePatient[] };
    assert.equal(patients.length, 2);
    assert.ok(patients.every((p) => p.esiLevel === 1));
  } finally {
    db.close();
  }
});

test('POST /api/patients validates input via Zod and registers synthetic patient with auto-alert', async () => {
  const db = openDatabase(':memory:');
  try {
    const app = createApp(loadEnv({}), { db });

    const invalidRes = await invokeApp(app, 'POST', '/api/patients', {
      name: 'X',
      age: 200,
      vitals: { spo2: 120 }
    });
    assert.equal(invalidRes.statusCode, 400);

    const validRes = await invokeApp(app, 'POST', '/api/patients', {
      name: 'Jordan Miles',
      age: 61,
      sex: 'M',
      arrivalMode: 'Ambulance',
      chiefComplaint: 'Severe shortness of breath and crushing chest pain',
      vitals: {
        hr: 134,
        bpSystolic: 88,
        bpDiastolic: 56,
        spo2: 88,
        respRate: 28,
        tempC: 36.9
      }
    });
    assert.equal(validRes.statusCode, 201);
    const payload = JSON.parse(validRes.body) as {
      patient: TriagePatient;
      createdAlert: EmergencyAlert | null;
    };
    assert.match(payload.patient.mrn, /^SIM-/);
    assert.match(payload.patient.name, /\(Sim\)$/);
    assert.equal(payload.patient.esiLevel, 1);
    assert.ok(payload.createdAlert);
    assert.equal(payload.createdAlert.severity, 'critical');
  } finally {
    db.close();
  }
});

test('PATCH /api/patients/:id/triage and POST /api/patients/:id/assign enforce validation and capacity', async () => {
  const db = openDatabase(':memory:');
  try {
    const app = createApp(loadEnv({}), { db });

    const missingReason = await invokeApp(app, 'PATCH', '/api/patients/pat-03/triage', {
      esiLevel: 1
    });
    assert.equal(missingReason.statusCode, 400);

    const overrideRes = await invokeApp(app, 'PATCH', '/api/patients/pat-03/triage', {
      esiLevel: 1,
      overrideReason: 'Clinician escalated due to rapid respiratory decline'
    });
    assert.equal(overrideRes.statusCode, 200);
    const { patient: overridden } = JSON.parse(overrideRes.body) as { patient: TriagePatient };
    assert.equal(overridden.esiLevel, 1);
    assert.equal(
      overridden.overrideReason,
      'Clinician escalated due to rapid respiratory decline'
    );

    const assignOk = await invokeApp(app, 'POST', '/api/patients/pat-02/assign', {
      resourceId: 'res-trauma',
      locationLabel: 'Trauma Bay 2'
    });
    assert.equal(assignOk.statusCode, 200);

    const assignExhausted = await invokeApp(app, 'POST', '/api/patients/pat-03/assign', {
      resourceId: 'res-trauma'
    });
    assert.equal(assignExhausted.statusCode, 409);
  } finally {
    db.close();
  }
});

test('PATCH /api/alerts/:id/ack, POST /api/demo/reset, and GET /api/events SSE stream work', async () => {
  const db = openDatabase(':memory:');
  try {
    const app = createApp(loadEnv({}), { db });

    const socket = new Socket();
    const sseReq = new IncomingMessage(socket);
    sseReq.method = 'GET';
    sseReq.url = '/api/events';
    sseReq.headers = { host: 'localhost' };
    sseReq.push(null);

    const sseRes = new ServerResponse(sseReq);
    const sseChunks: string[] = [];
    const origWrite = sseRes.write.bind(sseRes);
    sseRes.write = ((chunk: unknown, ...rest: unknown[]) => {
      if (chunk) {
        sseChunks.push(Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk));
      }
      return (origWrite as (...args: unknown[]) => boolean)(chunk, ...rest);
    }) as typeof sseRes.write;

    app(sseReq, sseRes, () => {});
    await new Promise((resolve) => setTimeout(resolve, 10));

    const ackRes = await invokeApp(app, 'PATCH', '/api/alerts/alt-01/ack', {
      actor: 'Charge RN'
    });
    assert.equal(ackRes.statusCode, 200);
    const { alert } = JSON.parse(ackRes.body) as { alert: EmergencyAlert };
    assert.equal(alert.acknowledged, true);

    const streamOutput = sseChunks.join('');
    assert.match(streamOutput, /event: connected/);
    assert.match(streamOutput, /event: alert_acknowledged/);

    sseReq.emit('close');

    const resetRes = await invokeApp(app, 'POST', '/api/demo/reset');
    assert.equal(resetRes.statusCode, 200);
    const alertsAfterReset = await invokeApp(app, 'GET', '/api/alerts');
    const { alerts } = JSON.parse(alertsAfterReset.body) as { alerts: EmergencyAlert[] };
    assert.equal(alerts.filter((a) => !a.acknowledged).length, 3);
  } finally {
    db.close();
  }
});
