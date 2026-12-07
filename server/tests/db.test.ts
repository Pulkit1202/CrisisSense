import assert from 'node:assert/strict';
import test from 'node:test';
import { openDatabase } from '../src/db/connection.js';
import { initializeSchema } from '../src/db/schema.js';
import { seedDatabase } from '../src/db/seed.js';
import { listAlerts, listPatients, listResources } from '../src/services/commandService.js';

test('initializeSchema and seedDatabase are idempotent and populate non-PII synthetic data', () => {
  const db = openDatabase(':memory:');
  try {
    initializeSchema(db);

    const firstSeed = seedDatabase(db);
    assert.equal(firstSeed, true);

    const secondSeed = seedDatabase(db);
    assert.equal(secondSeed, false);

    const patients = listPatients(db);
    assert.equal(patients.length, 10);
    assert.ok(patients.every((p) => p.mrn.startsWith('SIM-')));

    const resources = listResources(db);
    assert.equal(resources.length, 5);

    const alerts = listAlerts(db);
    assert.equal(alerts.length, 3);

    const forcedSeed = seedDatabase(db, { force: true });
    assert.equal(forcedSeed, true);
    assert.equal(listPatients(db).length, 10);
  } finally {
    db.close();
  }
});
