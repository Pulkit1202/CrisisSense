import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { loadEnv } from '../src/config/env.js';
import { openDatabase } from '../src/db/connection.js';
import {
  type CopilotGuidance,
  type FetchLike,
  generateCopilotGuidance
} from '../src/services/aiCopilot.js';
import type { TriagePatient } from '../src/types/domain.js';
import { invokeApp } from './helpers/invokeApp.js';

const SAMPLE_CRITICAL_PATIENT: TriagePatient = {
  id: 'pat-test-1',
  mrn: 'SIM-9001',
  name: 'Test Case (Sim)',
  age: 66,
  sex: 'F',
  esiLevel: 1,
  priorityScore: 96,
  chiefComplaint: 'Crushing chest pain with dyspnea',
  arrivalMode: 'Ambulance',
  waitMinutes: 4,
  status: 'Pending Bed',
  vitals: {
    hr: 132,
    bpSystolic: 85,
    bpDiastolic: 52,
    spo2: 87,
    respRate: 28,
    tempC: 36.8
  },
  priorityRationale:
    'Illustrative indicator (not clinically validated): SpO2 87%, hypotension (85/52).',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

test('generateCopilotGuidance uses deterministic fallback when no API key is configured', async () => {
  const guidance = await generateCopilotGuidance(
    SAMPLE_CRITICAL_PATIENT,
    loadEnv({ AI_PROVIDER: 'none', AI_API_KEY: '' })
  );

  assert.equal(guidance.mode, 'deterministic-fallback');
  assert.equal(guidance.providerLabel, 'rule-baseline');
  assert.equal(guidance.clinicallyValidated, false);
  assert.equal(guidance.advisoryEsiSuggestion, 1);
  assert.ok(guidance.redFlags.some((flag) => /hypoxia/i.test(flag)));
  assert.match(guidance.disclaimer, /Not for Clinical Use/i);
});

test('generateCopilotGuidance enforces safety floor when LLM tries to downgrade ESI 1', async () => {
  const mockFetch: FetchLike = async () =>
    new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    summary: 'Simulated patient with chest pain and low SpO2.',
                    redFlags: ['Hypoxia and hypotension require immediate review'],
                    advisoryRecommendations: [
                      'Advisory: Immediate bedside reassessment and ECG.'
                    ],
                    prioritisationExplanation: 'Elevated vital distress.',
                    suggestedEsi: 4
                  })
                }
              ]
            }
          }
        ]
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  const guidance = await generateCopilotGuidance(
    SAMPLE_CRITICAL_PATIENT,
    loadEnv({ AI_PROVIDER: 'gemini', AI_API_KEY: 'test-key-only' }),
    mockFetch
  );

  assert.equal(guidance.mode, 'llm-assisted');
  assert.equal(guidance.providerLabel, 'gemini');
  assert.equal(guidance.advisoryEsiSuggestion, 1);
  assert.equal(guidance.safetyFloorPreserved, true);
  assert.match(guidance.prioritisationExplanation, /Safety floor preserved/i);
});

test('generateCopilotGuidance falls back cleanly when LLM provider fails', async () => {
  const failingFetch: FetchLike = async () => {
    throw new Error('simulated network failure');
  };

  const guidance = await generateCopilotGuidance(
    SAMPLE_CRITICAL_PATIENT,
    loadEnv({ AI_PROVIDER: 'openai', AI_API_KEY: 'test-key-only' }),
    failingFetch
  );

  assert.equal(guidance.mode, 'deterministic-fallback');
  assert.match(guidance.fallbackReason ?? '', /simulated network failure/i);
  assert.equal(guidance.advisoryEsiSuggestion, 1);
});

test('POST /api/patients/:id/copilot returns advisory guidance and 404 for unknown ID', async () => {
  const db = openDatabase(':memory:');
  try {
    const app = createApp(loadEnv({ AI_PROVIDER: 'none' }), { db });

    const okRes = await invokeApp(app, 'POST', '/api/patients/pat-01/copilot');
    assert.equal(okRes.statusCode, 200);
    const { guidance } = JSON.parse(okRes.body) as { guidance: CopilotGuidance };
    assert.equal(guidance.patientId, 'pat-01');
    assert.equal(guidance.mode, 'deterministic-fallback');
    assert.equal(guidance.clinicallyValidated, false);

    const missingRes = await invokeApp(app, 'POST', '/api/patients/does-not-exist/copilot');
    assert.equal(missingRes.statusCode, 404);
  } finally {
    db.close();
  }
});

test('POST /api/demo/surge injects 3 synthetic surge cases and surge alert', async () => {
  const db = openDatabase(':memory:');
  try {
    const app = createApp(loadEnv({}), { db });

    const surgeRes = await invokeApp(app, 'POST', '/api/demo/surge');
    assert.equal(surgeRes.statusCode, 201);

    const payload = JSON.parse(surgeRes.body) as {
      status: string;
      addedPatients: TriagePatient[];
      summary: { totalPatients: number; unacknowledgedAlerts: number };
    };

    assert.equal(payload.status, 'surge_simulated');
    assert.equal(payload.addedPatients.length, 3);
    assert.ok(payload.addedPatients.every((p) => p.mrn.startsWith('SIM-')));
    assert.equal(payload.summary.totalPatients, 13);
    assert.ok(payload.summary.unacknowledgedAlerts >= 6);
  } finally {
    db.close();
  }
});
