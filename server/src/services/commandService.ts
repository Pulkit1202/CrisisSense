import { randomInt, randomUUID } from 'node:crypto';
import type { DatabaseLike } from '../db/types.js';
import { seedDatabase } from '../db/seed.js';
import type {
  ActivityCategory,
  ActivityLogEntry,
  AlertSeverity,
  ArrivalMode,
  DashboardSummary,
  EmergencyAlert,
  EsiLevel,
  HospitalResource,
  PatientStatus,
  TriagePatient,
  VitalSigns
} from '../types/domain.js';
import type { SseHub } from './sseHub.js';
import { evaluateIllustrativeTriage } from './triageEngine.js';

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

interface PatientRow {
  id: string;
  mrn: string;
  name: string;
  age: number;
  sex: 'F' | 'M' | 'X';
  arrival_mode: ArrivalMode;
  chief_complaint: string;
  wait_minutes: number;
  status: PatientStatus;
  assigned_location: string | null;
  created_at: string;
  updated_at: string;
  hr: number;
  bp_systolic: number;
  bp_diastolic: number;
  spo2: number;
  resp_rate: number;
  temp_c: number;
  esi_level: EsiLevel;
  priority_score: number;
  priority_rationale: string;
  override_reason: string | null;
}

interface ResourceRow {
  id: string;
  label: string;
  category: HospitalResource['category'];
  available: number;
  total: number;
  unit_label: string;
  detail: string;
  updated_at: string;
}

interface AlertRow {
  id: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  timestamp: string;
  acknowledged: number;
  related_mrn: string | null;
  created_at: string;
}

interface ActivityRow {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  category: ActivityCategory;
  created_at: string;
}

function formatClockTime(date: Date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function mapPatientRow(row: PatientRow): TriagePatient {
  return {
    id: row.id,
    mrn: row.mrn,
    name: row.name,
    age: row.age,
    sex: row.sex,
    esiLevel: row.esi_level,
    priorityScore: row.priority_score,
    chiefComplaint: row.chief_complaint,
    arrivalMode: row.arrival_mode,
    waitMinutes: row.wait_minutes,
    status: row.status,
    assignedLocation: row.assigned_location,
    priorityRationale: row.priority_rationale,
    overrideReason: row.override_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    vitals: {
      hr: row.hr,
      bpSystolic: row.bp_systolic,
      bpDiastolic: row.bp_diastolic,
      spo2: row.spo2,
      respRate: row.resp_rate,
      tempC: row.temp_c
    }
  };
}

function mapResourceRow(row: ResourceRow): HospitalResource {
  return {
    id: row.id,
    label: row.label,
    category: row.category,
    available: row.available,
    total: row.total,
    unitLabel: row.unit_label,
    detail: row.detail,
    updatedAt: row.updated_at
  };
}

function mapAlertRow(row: AlertRow): EmergencyAlert {
  return {
    id: row.id,
    severity: row.severity,
    title: row.title,
    message: row.message,
    timestamp: row.timestamp,
    acknowledged: row.acknowledged === 1,
    relatedMrn: row.related_mrn,
    createdAt: row.created_at
  };
}

function mapActivityRow(row: ActivityRow): ActivityLogEntry {
  return {
    id: row.id,
    timestamp: row.timestamp,
    actor: row.actor,
    action: row.action,
    category: row.category,
    createdAt: row.created_at
  };
}

function generateSyntheticMrn(db: DatabaseLike): string {
  const checkStmt = db.prepare('SELECT 1 FROM patients WHERE mrn = ?');
  for (let attempt = 0; attempt < 15; attempt++) {
    const candidate = `SIM-${randomInt(5000, 9999)}`;
    if (!checkStmt.get(candidate)) {
      return candidate;
    }
  }
  return `SIM-${Date.now().toString().slice(-5)}`;
}

function insertActivity(
  db: DatabaseLike,
  actor: string,
  action: string,
  category: ActivityCategory
): ActivityLogEntry {
  const id = `log-${randomUUID()}`;
  const now = new Date();
  const timestamp = formatClockTime(now);
  const createdAt = now.toISOString();

  db.prepare(
    `INSERT INTO activity_logs (id, timestamp, actor, action, category, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(id, timestamp, actor, action, category, createdAt);

  return { id, timestamp, actor, action, category, createdAt };
}

export function listPatients(db: DatabaseLike, esiFilter?: EsiLevel): TriagePatient[] {
  const baseQuery = `
    SELECT
      p.id, p.mrn, p.name, p.age, p.sex, p.arrival_mode, p.chief_complaint,
      p.wait_minutes, p.status, p.assigned_location, p.created_at, p.updated_at,
      t.hr, t.bp_systolic, t.bp_diastolic, t.spo2, t.resp_rate, t.temp_c,
      t.esi_level, t.priority_score, t.priority_rationale, t.override_reason
    FROM patients p
    INNER JOIN triage_assessments t ON t.patient_id = p.id
    WHERE p.status != 'Discharged'
  `;

  const rows = (
    esiFilter
      ? db
          .prepare(
            `${baseQuery} AND t.esi_level = ? ORDER BY t.esi_level ASC, t.priority_score DESC, p.wait_minutes DESC`
          )
          .all(esiFilter)
      : db
          .prepare(
            `${baseQuery} ORDER BY t.esi_level ASC, t.priority_score DESC, p.wait_minutes DESC`
          )
          .all()
  ) as unknown as PatientRow[];

  return rows.map(mapPatientRow);
}

export function getPatientById(db: DatabaseLike, patientId: string): TriagePatient {
  const row = db
    .prepare(
      `SELECT
        p.id, p.mrn, p.name, p.age, p.sex, p.arrival_mode, p.chief_complaint,
        p.wait_minutes, p.status, p.assigned_location, p.created_at, p.updated_at,
        t.hr, t.bp_systolic, t.bp_diastolic, t.spo2, t.resp_rate, t.temp_c,
        t.esi_level, t.priority_score, t.priority_rationale, t.override_reason
      FROM patients p
      INNER JOIN triage_assessments t ON t.patient_id = p.id
      WHERE p.id = ?`
    )
    .get(patientId) as unknown as PatientRow | undefined;

  if (!row) {
    throw new NotFoundError(`Synthetic patient '${patientId}' not found.`);
  }
  return mapPatientRow(row);
}

export interface RegisterPatientInput {
  name: string;
  age: number;
  sex: 'F' | 'M' | 'X';
  arrivalMode: ArrivalMode;
  chiefComplaint: string;
  vitals: VitalSigns;
}

export function registerPatient(
  db: DatabaseLike,
  sseHub: SseHub,
  input: RegisterPatientInput
): { patient: TriagePatient; createdAlert: EmergencyAlert | null } {
  const patientId = `pat-${randomUUID()}`;
  const assessmentId = `tri-${patientId}`;
  const now = new Date();
  const nowIso = now.toISOString();
  const safeName = input.name.includes('(Sim)') ? input.name : `${input.name} (Sim)`;

  const evaluation = evaluateIllustrativeTriage({
    chiefComplaint: input.chiefComplaint,
    arrivalMode: input.arrivalMode,
    age: input.age,
    vitals: input.vitals
  });

  let createdAlert: EmergencyAlert | null = null;
  let mrn = '';

  db.exec('BEGIN IMMEDIATE;');
  try {
    mrn = generateSyntheticMrn(db);
    const status: PatientStatus = evaluation.esiLevel === 1 ? 'Pending Bed' : 'Waiting';

    db.prepare(
      `INSERT INTO patients (
        id, mrn, name, age, sex, arrival_mode, chief_complaint,
        wait_minutes, status, assigned_location, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      patientId,
      mrn,
      safeName,
      input.age,
      input.sex,
      input.arrivalMode,
      input.chiefComplaint,
      0,
      status,
      null,
      nowIso,
      nowIso
    );

    db.prepare(
      `INSERT INTO triage_assessments (
        id, patient_id, hr, bp_systolic, bp_diastolic, spo2, resp_rate, temp_c,
        esi_level, priority_score, priority_rationale, override_reason, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      assessmentId,
      patientId,
      input.vitals.hr,
      input.vitals.bpSystolic,
      input.vitals.bpDiastolic,
      input.vitals.spo2,
      input.vitals.respRate,
      input.vitals.tempC,
      evaluation.esiLevel,
      evaluation.priorityScore,
      evaluation.priorityRationale,
      null,
      nowIso
    );

    if (evaluation.alertCandidate) {
      const alertId = `alt-${randomUUID()}`;
      const clock = formatClockTime(now);
      const alertTitle = `${evaluation.alertCandidate.title} — ${mrn}`;
      db.prepare(
        `INSERT INTO emergency_alerts (
          id, severity, title, message, timestamp, acknowledged, related_mrn, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        alertId,
        evaluation.alertCandidate.severity,
        alertTitle,
        evaluation.alertCandidate.message,
        clock,
        0,
        mrn,
        nowIso
      );

      createdAlert = {
        id: alertId,
        severity: evaluation.alertCandidate.severity,
        title: alertTitle,
        message: evaluation.alertCandidate.message,
        timestamp: clock,
        acknowledged: false,
        relatedMrn: mrn,
        createdAt: nowIso
      };
    }

    insertActivity(
      db,
      'Intake Desk (Sim)',
      `Registered ${mrn} (${input.arrivalMode}) — illustrative ESI ${evaluation.esiLevel}`,
      'intake'
    );

    db.exec('COMMIT;');
  } catch (error) {
    db.exec('ROLLBACK;');
    throw error;
  }

  const patient = getPatientById(db, patientId);
  sseHub.broadcast('queue_updated', { reason: 'patient_registered', patientId: patient.id });
  if (createdAlert) {
    sseHub.broadcast('alert_created', createdAlert);
  }

  return { patient, createdAlert };
}

export interface OverrideTriageInput {
  esiLevel?: EsiLevel;
  status?: PatientStatus;
  overrideReason: string;
  actor?: string;
}

export function overrideTriage(
  db: DatabaseLike,
  sseHub: SseHub,
  patientId: string,
  input: OverrideTriageInput
): TriagePatient {
  const existing = getPatientById(db, patientId);
  const nowIso = new Date().toISOString();

  const nextEsi = input.esiLevel ?? existing.esiLevel;
  const nextStatus = input.status ?? existing.status;
  const nextPriorityScore =
    input.esiLevel !== undefined
      ? Math.max(10, Math.min(99, (6 - nextEsi) * 19 + 15))
      : existing.priorityScore;

  db.exec('BEGIN IMMEDIATE;');
  try {
    db.prepare(
      `UPDATE patients
       SET status = ?, updated_at = ?
       WHERE id = ?`
    ).run(nextStatus, nowIso, patientId);

    db.prepare(
      `UPDATE triage_assessments
       SET esi_level = ?, priority_score = ?, override_reason = ?, updated_at = ?
       WHERE patient_id = ?`
    ).run(nextEsi, nextPriorityScore, input.overrideReason, nowIso, patientId);

    insertActivity(
      db,
      input.actor ?? 'Charge Clinician',
      `Updated ${existing.mrn} (ESI ${nextEsi}, ${nextStatus}): ${input.overrideReason}`,
      'triage'
    );

    db.exec('COMMIT;');
  } catch (error) {
    db.exec('ROLLBACK;');
    throw error;
  }

  const updated = getPatientById(db, patientId);
  sseHub.broadcast('queue_updated', { reason: 'triage_overridden', patientId });
  return updated;
}

export function assignResourceToPatient(
  db: DatabaseLike,
  sseHub: SseHub,
  patientId: string,
  resourceId: string,
  locationLabel?: string
): { patient: TriagePatient; resource: HospitalResource } {
  const existing = getPatientById(db, patientId);
  const nowIso = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE;');
  try {
    const resourceRow = db
      .prepare('SELECT * FROM hospital_resources WHERE id = ?')
      .get(resourceId) as unknown as ResourceRow | undefined;

    if (!resourceRow) {
      throw new NotFoundError(`Hospital resource '${resourceId}' not found.`);
    }

    if (resourceRow.available <= 0) {
      throw new ConflictError(`No available capacity remaining in '${resourceRow.label}'.`);
    }

    const decrementResult = db
      .prepare(
        `UPDATE hospital_resources
         SET available = available - 1, updated_at = ?
         WHERE id = ? AND available > 0`
      )
      .run(nowIso, resourceId);

    if (decrementResult.changes === 0) {
      throw new ConflictError(`Resource '${resourceRow.label}' is no longer available.`);
    }

    const assignedLoc = locationLabel?.trim() || `${resourceRow.label}`;

    db.prepare(
      `UPDATE patients
       SET status = 'In Treatment', assigned_location = ?, updated_at = ?
       WHERE id = ?`
    ).run(assignedLoc, nowIso, patientId);

    insertActivity(
      db,
      'Bed Control',
      `Assigned ${assignedLoc} to ${existing.mrn}`,
      'resource'
    );

    db.exec('COMMIT;');
  } catch (error) {
    db.exec('ROLLBACK;');
    throw error;
  }

  const patient = getPatientById(db, patientId);
  const resource = getResourceById(db, resourceId);

  sseHub.broadcast('queue_updated', { reason: 'resource_assigned', patientId });
  sseHub.broadcast('resource_updated', resource);

  return { patient, resource };
}

export function listResources(db: DatabaseLike): HospitalResource[] {
  const rows = db
    .prepare('SELECT * FROM hospital_resources ORDER BY rowid ASC')
    .all() as unknown as ResourceRow[];
  return rows.map(mapResourceRow);
}

export function getResourceById(db: DatabaseLike, resourceId: string): HospitalResource {
  const row = db
    .prepare('SELECT * FROM hospital_resources WHERE id = ?')
    .get(resourceId) as unknown as ResourceRow | undefined;
  if (!row) {
    throw new NotFoundError(`Hospital resource '${resourceId}' not found.`);
  }
  return mapResourceRow(row);
}

export function updateResourceAvailability(
  db: DatabaseLike,
  sseHub: SseHub,
  resourceId: string,
  available: number,
  detail?: string
): HospitalResource {
  const existing = getResourceById(db, resourceId);
  if (available < 0 || available > existing.total) {
    throw new ConflictError(
      `Available count (${available}) must be between 0 and total (${existing.total}).`
    );
  }

  const nowIso = new Date().toISOString();
  const nextDetail = detail?.trim() || existing.detail;

  db.exec('BEGIN IMMEDIATE;');
  try {
    db.prepare(
      `UPDATE hospital_resources
       SET available = ?, detail = ?, updated_at = ?
       WHERE id = ?`
    ).run(available, nextDetail, nowIso, resourceId);

    insertActivity(
      db,
      'Resource Coordinator',
      `Updated ${existing.label} availability to ${available}/${existing.total}`,
      'resource'
    );

    db.exec('COMMIT;');
  } catch (error) {
    db.exec('ROLLBACK;');
    throw error;
  }

  const updated = getResourceById(db, resourceId);
  sseHub.broadcast('resource_updated', updated);
  return updated;
}

export function listAlerts(db: DatabaseLike): EmergencyAlert[] {
  const rows = db
    .prepare('SELECT * FROM emergency_alerts ORDER BY acknowledged ASC, created_at DESC, rowid ASC')
    .all() as unknown as AlertRow[];
  return rows.map(mapAlertRow);
}

export function acknowledgeAlert(
  db: DatabaseLike,
  sseHub: SseHub,
  alertId: string,
  actor = 'Charge Clinician'
): EmergencyAlert {
  const existing = db
    .prepare('SELECT * FROM emergency_alerts WHERE id = ?')
    .get(alertId) as unknown as AlertRow | undefined;

  if (!existing) {
    throw new NotFoundError(`Emergency alert '${alertId}' not found.`);
  }

  if (existing.acknowledged === 0) {
    db.exec('BEGIN IMMEDIATE;');
    try {
      db.prepare('UPDATE emergency_alerts SET acknowledged = 1 WHERE id = ?').run(alertId);
      insertActivity(db, actor, `Acknowledged alert: ${existing.title}`, 'alert');
      db.exec('COMMIT;');
    } catch (error) {
      db.exec('ROLLBACK;');
      throw error;
    }
  }

  const updated = db
    .prepare('SELECT * FROM emergency_alerts WHERE id = ?')
    .get(alertId) as unknown as AlertRow;

  const mapped = mapAlertRow(updated);
  sseHub.broadcast('alert_acknowledged', mapped);
  return mapped;
}

export function createManualAlert(
  db: DatabaseLike,
  sseHub: SseHub,
  input: {
    severity: AlertSeverity;
    title: string;
    message: string;
    relatedMrn?: string;
    actor?: string;
  }
): EmergencyAlert {
  const id = `alt-${randomUUID()}`;
  const now = new Date();
  const timestamp = formatClockTime(now);
  const createdAt = now.toISOString();

  db.exec('BEGIN IMMEDIATE;');
  try {
    db.prepare(
      `INSERT INTO emergency_alerts (
        id, severity, title, message, timestamp, acknowledged, related_mrn, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      input.severity,
      input.title,
      input.message,
      timestamp,
      0,
      input.relatedMrn ?? null,
      createdAt
    );

    insertActivity(
      db,
      input.actor ?? 'Command Center',
      `Issued ${input.severity.toUpperCase()} alert: ${input.title}`,
      'alert'
    );

    db.exec('COMMIT;');
  } catch (error) {
    db.exec('ROLLBACK;');
    throw error;
  }

  const alert: EmergencyAlert = {
    id,
    severity: input.severity,
    title: input.title,
    message: input.message,
    timestamp,
    acknowledged: false,
    relatedMrn: input.relatedMrn ?? null,
    createdAt
  };
  sseHub.broadcast('alert_created', alert);
  return alert;
}

export function listActivityLogs(db: DatabaseLike, limit = 25): ActivityLogEntry[] {
  const boundedLimit = Math.max(1, Math.min(100, limit));
  const rows = db
    .prepare('SELECT * FROM activity_logs ORDER BY created_at DESC, rowid DESC LIMIT ?')
    .all(boundedLimit) as unknown as ActivityRow[];
  return rows.map(mapActivityRow);
}

export function getDashboardSummary(db: DatabaseLike): DashboardSummary {
  const patients = listPatients(db);
  const resources = listResources(db);
  const alertCountRow = db
    .prepare('SELECT COUNT(*) AS count FROM emergency_alerts WHERE acknowledged = 0')
    .get() as { count: number };

  const acuityBreakdown: Record<EsiLevel, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let criticalCases = 0;
  let waitingPatients = 0;
  let inTreatmentPatients = 0;

  for (const p of patients) {
    acuityBreakdown[p.esiLevel] += 1;
    if (p.esiLevel <= 2) criticalCases += 1;
    if (p.status === 'In Treatment') {
      inTreatmentPatients += 1;
    } else {
      waitingPatients += 1;
    }
  }

  const bedResources = resources.filter(
    (r) => r.category === 'ed_beds' || r.category === 'icu_beds' || r.category === 'trauma_bays'
  );
  const availableBeds = bedResources.reduce((sum, r) => sum + r.available, 0);
  const totalBeds = bedResources.reduce((sum, r) => sum + r.total, 0);

  return {
    totalPatients: patients.length,
    criticalCases,
    waitingPatients,
    inTreatmentPatients,
    availableBeds,
    totalBeds,
    unacknowledgedAlerts: alertCountRow.count,
    acuityBreakdown,
    disclaimer: 'Simulated Triage Data — Not for Clinical Use. Advisory decision support only.'
  };
}

export function resetDemoData(db: DatabaseLike, sseHub: SseHub): DashboardSummary {
  seedDatabase(db, { force: true });
  const summary = getDashboardSummary(db);
  sseHub.broadcast('demo_reset', { timestamp: new Date().toISOString() });
  return summary;
}

const SURGE_SCENARIOS: RegisterPatientInput[] = [
  {
    name: 'Carlos Vega (Sim)',
    age: 48,
    sex: 'M',
    arrivalMode: 'Air Ambulance',
    chiefComplaint: 'Transit collision polytrauma with chest wall contusion and dyspnea',
    vitals: {
      hr: 134,
      bpSystolic: 84,
      bpDiastolic: 52,
      spo2: 86,
      respRate: 29,
      tempC: 36.5
    }
  },
  {
    name: 'Nadia Hassan (Sim)',
    age: 39,
    sex: 'F',
    arrivalMode: 'Ambulance',
    chiefComplaint: 'Smoke inhalation with acute hypoxia and stridor airway concern',
    vitals: {
      hr: 124,
      bpSystolic: 108,
      bpDiastolic: 68,
      spo2: 88,
      respRate: 28,
      tempC: 37.2
    }
  },
  {
    name: 'Owen Gallagher (Sim)',
    age: 63,
    sex: 'M',
    arrivalMode: 'Ambulance',
    chiefComplaint: 'Acute crushing chest pain and diaphoresis en route from incident',
    vitals: {
      hr: 118,
      bpSystolic: 98,
      bpDiastolic: 62,
      spo2: 92,
      respRate: 24,
      tempC: 36.9
    }
  }
];

export function simulateSurge(
  db: DatabaseLike,
  sseHub: SseHub
): {
  addedPatients: TriagePatient[];
  createdAlerts: EmergencyAlert[];
  summary: DashboardSummary;
} {
  const addedPatients: TriagePatient[] = [];
  const createdAlerts: EmergencyAlert[] = [];

  for (const scenario of SURGE_SCENARIOS) {
    const result = registerPatient(db, sseHub, scenario);
    addedPatients.push(result.patient);
    if (result.createdAlert) {
      createdAlerts.push(result.createdAlert);
    }
  }

  const surgeAlert = createManualAlert(db, sseHub, {
    severity: 'high',
    title: 'Surge Capacity Alert — +3 Incoming Synthetic Arrivals',
    message:
      'Simulated mass-casualty surge injected 3 high-acuity synthetic cases. Review Trauma Bay & ICU capacity.',
    actor: 'Surge Simulator (Demo)'
  });
  createdAlerts.push(surgeAlert);

  const summary = getDashboardSummary(db);
  return { addedPatients, createdAlerts, summary };
}
