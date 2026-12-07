import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateIllustrativeTriage } from '../src/services/triageEngine.js';

test('evaluateIllustrativeTriage assigns ESI 1 and critical alert candidate for hypoxia and hypotension', () => {
  const result = evaluateIllustrativeTriage({
    chiefComplaint: 'Crushing chest pain and acute dyspnea',
    arrivalMode: 'Ambulance',
    age: 65,
    vitals: {
      hr: 132,
      bpSystolic: 85,
      bpDiastolic: 52,
      spo2: 86,
      respRate: 28,
      tempC: 36.8
    }
  });

  assert.equal(result.esiLevel, 1);
  assert.equal(result.clinicallyValidated, false);
  assert.equal(result.mode, 'illustrative-rule-baseline');
  assert.ok(result.priorityScore >= 85);
  assert.match(result.priorityRationale, /not clinically validated/i);
  assert.equal(result.alertCandidate?.severity, 'critical');
});

test('evaluateIllustrativeTriage assigns ESI 5 and no alert for mild baseline presentation', () => {
  const result = evaluateIllustrativeTriage({
    chiefComplaint: 'Mild sore throat x 2 days',
    arrivalMode: 'Walk-in',
    age: 24,
    vitals: {
      hr: 72,
      bpSystolic: 118,
      bpDiastolic: 74,
      spo2: 99,
      respRate: 14,
      tempC: 37.0
    }
  });

  assert.equal(result.esiLevel, 5);
  assert.equal(result.clinicallyValidated, false);
  assert.equal(result.alertCandidate, null);
});
