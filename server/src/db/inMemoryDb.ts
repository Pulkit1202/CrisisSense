import type { DatabaseLike, SqlParam, SqlRow, StatementLike } from './types.js';

interface PatientRecord {
  rowid: number;
  id: string;
  mrn: string;
  name: string;
  age: number;
  sex: string;
  arrival_mode: string;
  chief_complaint: string;
  wait_minutes: number;
  status: string;
  assigned_location: string | null;
  created_at: string;
  updated_at: string;
}

interface TriageAssessmentRecord {
  rowid: number;
  id: string;
  patient_id: string;
  hr: number;
  bp_systolic: number;
  bp_diastolic: number;
  spo2: number;
  resp_rate: number;
  temp_c: number;
  esi_level: number;
  priority_score: number;
  priority_rationale: string;
  override_reason: string | null;
  updated_at: string;
}

interface HospitalResourceRecord {
  rowid: number;
  id: string;
  label: string;
  category: string;
  available: number;
  total: number;
  unit_label: string;
  detail: string;
  updated_at: string;
}

interface EmergencyAlertRecord {
  rowid: number;
  id: string;
  severity: string;
  title: string;
  message: string;
  timestamp: string;
  acknowledged: number;
  related_mrn: string | null;
  created_at: string;
}

interface ActivityLogRecord {
  rowid: number;
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  category: string;
  created_at: string;
}

interface StoreSnapshot {
  nextRowId: number;
  patients: PatientRecord[];
  triageAssessments: TriageAssessmentRecord[];
  hospitalResources: HospitalResourceRecord[];
  emergencyAlerts: EmergencyAlertRecord[];
  activityLogs: ActivityLogRecord[];
}

function normalizeSql(sql: string): string {
  return sql.replace(/\s+/g, ' ').trim();
}

function stripRowId<T extends { rowid: number }>(row: T): SqlRow {
  const copy: Record<string, unknown> = { ...row };
  delete copy.rowid;
  return copy;
}

function compareStrings(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/**
 * Pure-JavaScript in-memory DatabaseLike fallback used when node:sqlite
 * cannot load or initialize in restricted serverless runtimes.
 */
export class InMemorySqliteDatabase implements DatabaseLike {
  readonly dialect = 'memory' as const;

  private nextRowId = 1;
  private patients: PatientRecord[] = [];
  private triageAssessments: TriageAssessmentRecord[] = [];
  private hospitalResources: HospitalResourceRecord[] = [];
  private emergencyAlerts: EmergencyAlertRecord[] = [];
  private activityLogs: ActivityLogRecord[] = [];
  private snapshots: StoreSnapshot[] = [];

  exec(sql: string): void {
    const statements = sql
      .split(';')
      .map((part) => normalizeSql(part))
      .filter((part) => part.length > 0);

    for (const stmt of statements) {
      const upper = stmt.toUpperCase();

      if (upper.startsWith('PRAGMA ') || upper.startsWith('CREATE TABLE ')) {
        continue;
      }

      if (upper === 'BEGIN' || upper === 'BEGIN IMMEDIATE') {
        this.snapshots.push({
          nextRowId: this.nextRowId,
          patients: this.patients.map((r) => ({ ...r })),
          triageAssessments: this.triageAssessments.map((r) => ({ ...r })),
          hospitalResources: this.hospitalResources.map((r) => ({ ...r })),
          emergencyAlerts: this.emergencyAlerts.map((r) => ({ ...r })),
          activityLogs: this.activityLogs.map((r) => ({ ...r }))
        });
        continue;
      }

      if (upper === 'COMMIT') {
        this.snapshots.pop();
        continue;
      }

      if (upper === 'ROLLBACK') {
        const snapshot = this.snapshots.pop();
        if (snapshot) {
          this.nextRowId = snapshot.nextRowId;
          this.patients = snapshot.patients;
          this.triageAssessments = snapshot.triageAssessments;
          this.hospitalResources = snapshot.hospitalResources;
          this.emergencyAlerts = snapshot.emergencyAlerts;
          this.activityLogs = snapshot.activityLogs;
        }
        continue;
      }

      if (upper === 'DELETE FROM TRIAGE_ASSESSMENTS') {
        this.triageAssessments = [];
        continue;
      }
      if (upper === 'DELETE FROM PATIENTS') {
        this.patients = [];
        this.triageAssessments = [];
        continue;
      }
      if (upper === 'DELETE FROM HOSPITAL_RESOURCES') {
        this.hospitalResources = [];
        continue;
      }
      if (upper === 'DELETE FROM EMERGENCY_ALERTS') {
        this.emergencyAlerts = [];
        continue;
      }
      if (upper === 'DELETE FROM ACTIVITY_LOGS') {
        this.activityLogs = [];
        continue;
      }

      throw new Error(`Unsupported exec SQL in InMemorySqliteDatabase: ${stmt}`);
    }
  }

  prepare(sql: string): StatementLike {
    const normalized = normalizeSql(sql);
    const upper = normalized.toUpperCase();

    if (upper === 'SELECT 1 AS OK') {
      return this.makeQueryStatement(() => [{ ok: 1 }]);
    }

    if (upper === 'SELECT COUNT(*) AS COUNT FROM PATIENTS') {
      return this.makeQueryStatement(() => [{ count: this.patients.length }]);
    }

    if (upper === 'SELECT COUNT(*) AS COUNT FROM EMERGENCY_ALERTS WHERE ACKNOWLEDGED = 0') {
      return this.makeQueryStatement(() => [
        { count: this.emergencyAlerts.filter((a) => a.acknowledged === 0).length }
      ]);
    }

    if (upper === 'SELECT 1 FROM PATIENTS WHERE MRN = ?') {
      return this.makeQueryStatement(([mrn]) => {
        const match = this.patients.some((p) => p.mrn === String(mrn));
        return match ? [{ 1: 1 }] : [];
      });
    }

    if (upper.startsWith('INSERT INTO PATIENTS ')) {
      return this.makeRunStatement((params) => {
        const id = String(params[0]);
        const mrn = String(params[1]);
        if (this.patients.some((p) => p.id === id || p.mrn === mrn)) {
          throw new Error(`UNIQUE constraint failed on patients (${id}, ${mrn})`);
        }
        const rowid = this.nextRowId++;
        this.patients.push({
          rowid,
          id,
          mrn,
          name: String(params[2]),
          age: Number(params[3]),
          sex: String(params[4]),
          arrival_mode: String(params[5]),
          chief_complaint: String(params[6]),
          wait_minutes: Number(params[7]),
          status: String(params[8]),
          assigned_location: params[9] === null ? null : String(params[9]),
          created_at: String(params[10]),
          updated_at: String(params[11])
        });
        return { changes: 1, lastInsertRowid: rowid };
      });
    }

    if (upper.startsWith('INSERT INTO TRIAGE_ASSESSMENTS ')) {
      return this.makeRunStatement((params) => {
        const id = String(params[0]);
        const patientId = String(params[1]);
        if (!this.patients.some((p) => p.id === patientId)) {
          throw new Error(`FOREIGN KEY constraint failed on triage_assessments (${patientId})`);
        }
        if (this.triageAssessments.some((t) => t.id === id || t.patient_id === patientId)) {
          throw new Error(`UNIQUE constraint failed on triage_assessments (${patientId})`);
        }
        const rowid = this.nextRowId++;
        this.triageAssessments.push({
          rowid,
          id,
          patient_id: patientId,
          hr: Number(params[2]),
          bp_systolic: Number(params[3]),
          bp_diastolic: Number(params[4]),
          spo2: Number(params[5]),
          resp_rate: Number(params[6]),
          temp_c: Number(params[7]),
          esi_level: Number(params[8]),
          priority_score: Number(params[9]),
          priority_rationale: String(params[10]),
          override_reason: params[11] === null ? null : String(params[11]),
          updated_at: String(params[12])
        });
        return { changes: 1, lastInsertRowid: rowid };
      });
    }

    if (upper.startsWith('INSERT INTO HOSPITAL_RESOURCES ')) {
      return this.makeRunStatement((params) => {
        const id = String(params[0]);
        if (this.hospitalResources.some((r) => r.id === id)) {
          throw new Error(`UNIQUE constraint failed on hospital_resources (${id})`);
        }
        const rowid = this.nextRowId++;
        this.hospitalResources.push({
          rowid,
          id,
          label: String(params[1]),
          category: String(params[2]),
          available: Number(params[3]),
          total: Number(params[4]),
          unit_label: String(params[5]),
          detail: String(params[6]),
          updated_at: String(params[7])
        });
        return { changes: 1, lastInsertRowid: rowid };
      });
    }

    if (upper.startsWith('INSERT INTO EMERGENCY_ALERTS ')) {
      return this.makeRunStatement((params) => {
        const id = String(params[0]);
        if (this.emergencyAlerts.some((a) => a.id === id)) {
          throw new Error(`UNIQUE constraint failed on emergency_alerts (${id})`);
        }
        const rowid = this.nextRowId++;
        this.emergencyAlerts.push({
          rowid,
          id,
          severity: String(params[1]),
          title: String(params[2]),
          message: String(params[3]),
          timestamp: String(params[4]),
          acknowledged: Number(params[5]),
          related_mrn: params[6] === null ? null : String(params[6]),
          created_at: String(params[7])
        });
        return { changes: 1, lastInsertRowid: rowid };
      });
    }

    if (upper.startsWith('INSERT INTO ACTIVITY_LOGS ')) {
      return this.makeRunStatement((params) => {
        const id = String(params[0]);
        if (this.activityLogs.some((l) => l.id === id)) {
          throw new Error(`UNIQUE constraint failed on activity_logs (${id})`);
        }
        const rowid = this.nextRowId++;
        this.activityLogs.push({
          rowid,
          id,
          timestamp: String(params[1]),
          actor: String(params[2]),
          action: String(params[3]),
          category: String(params[4]),
          created_at: String(params[5])
        });
        return { changes: 1, lastInsertRowid: rowid };
      });
    }

    if (upper.includes('FROM PATIENTS P INNER JOIN TRIAGE_ASSESSMENTS T ON T.PATIENT_ID = P.ID')) {
      if (upper.includes('WHERE P.ID = ?')) {
        return this.makeQueryStatement(([patientId]) => {
          const patient = this.patients.find((p) => p.id === String(patientId));
          if (!patient) return [];
          const assessment = this.triageAssessments.find((t) => t.patient_id === patient.id);
          if (!assessment) return [];
          return [this.joinPatientRow(patient, assessment)];
        });
      }

      const filterByEsi = upper.includes('AND T.ESI_LEVEL = ?');
      return this.makeQueryStatement((params) => {
        const esiFilter = filterByEsi ? Number(params[0]) : undefined;
        const rows: Array<{
          patient: PatientRecord;
          assessment: TriageAssessmentRecord;
        }> = [];

        for (const patient of this.patients) {
          if (patient.status === 'Discharged') continue;
          const assessment = this.triageAssessments.find((t) => t.patient_id === patient.id);
          if (!assessment) continue;
          if (esiFilter !== undefined && assessment.esi_level !== esiFilter) continue;
          rows.push({ patient, assessment });
        }

        rows.sort((a, b) => {
          if (a.assessment.esi_level !== b.assessment.esi_level) {
            return a.assessment.esi_level - b.assessment.esi_level;
          }
          if (a.assessment.priority_score !== b.assessment.priority_score) {
            return b.assessment.priority_score - a.assessment.priority_score;
          }
          return b.patient.wait_minutes - a.patient.wait_minutes;
        });

        return rows.map((entry) => this.joinPatientRow(entry.patient, entry.assessment));
      });
    }

    if (upper === 'UPDATE PATIENTS SET STATUS = ?, UPDATED_AT = ? WHERE ID = ?') {
      return this.makeRunStatement(([status, updatedAt, id]) => {
        const patient = this.patients.find((p) => p.id === String(id));
        if (!patient) return { changes: 0 };
        patient.status = String(status);
        patient.updated_at = String(updatedAt);
        return { changes: 1 };
      });
    }

    if (
      upper ===
      "UPDATE PATIENTS SET STATUS = 'IN TREATMENT', ASSIGNED_LOCATION = ?, UPDATED_AT = ? WHERE ID = ?"
    ) {
      return this.makeRunStatement(([assignedLocation, updatedAt, id]) => {
        const patient = this.patients.find((p) => p.id === String(id));
        if (!patient) return { changes: 0 };
        patient.status = 'In Treatment';
        patient.assigned_location = assignedLocation === null ? null : String(assignedLocation);
        patient.updated_at = String(updatedAt);
        return { changes: 1 };
      });
    }

    if (
      upper ===
      'UPDATE TRIAGE_ASSESSMENTS SET ESI_LEVEL = ?, PRIORITY_SCORE = ?, OVERRIDE_REASON = ?, UPDATED_AT = ? WHERE PATIENT_ID = ?'
    ) {
      return this.makeRunStatement(([esiLevel, priorityScore, overrideReason, updatedAt, patientId]) => {
        const assessment = this.triageAssessments.find((t) => t.patient_id === String(patientId));
        if (!assessment) return { changes: 0 };
        assessment.esi_level = Number(esiLevel);
        assessment.priority_score = Number(priorityScore);
        assessment.override_reason = overrideReason === null ? null : String(overrideReason);
        assessment.updated_at = String(updatedAt);
        return { changes: 1 };
      });
    }

    if (upper === 'SELECT * FROM HOSPITAL_RESOURCES ORDER BY ROWID ASC') {
      return this.makeQueryStatement(() =>
        [...this.hospitalResources].sort((a, b) => a.rowid - b.rowid).map(stripRowId)
      );
    }

    if (upper === 'SELECT * FROM HOSPITAL_RESOURCES WHERE ID = ?') {
      return this.makeQueryStatement(([id]) => {
        const resource = this.hospitalResources.find((r) => r.id === String(id));
        return resource ? [stripRowId(resource)] : [];
      });
    }

    if (
      upper ===
      'UPDATE HOSPITAL_RESOURCES SET AVAILABLE = AVAILABLE - 1, UPDATED_AT = ? WHERE ID = ? AND AVAILABLE > 0'
    ) {
      return this.makeRunStatement(([updatedAt, id]) => {
        const resource = this.hospitalResources.find((r) => r.id === String(id) && r.available > 0);
        if (!resource) return { changes: 0 };
        resource.available -= 1;
        resource.updated_at = String(updatedAt);
        return { changes: 1 };
      });
    }

    if (
      upper ===
      'UPDATE HOSPITAL_RESOURCES SET AVAILABLE = ?, DETAIL = ?, UPDATED_AT = ? WHERE ID = ?'
    ) {
      return this.makeRunStatement(([available, detail, updatedAt, id]) => {
        const resource = this.hospitalResources.find((r) => r.id === String(id));
        if (!resource) return { changes: 0 };
        resource.available = Number(available);
        resource.detail = String(detail);
        resource.updated_at = String(updatedAt);
        return { changes: 1 };
      });
    }

    if (
      upper === 'SELECT * FROM EMERGENCY_ALERTS ORDER BY ACKNOWLEDGED ASC, CREATED_AT DESC, ROWID ASC'
    ) {
      return this.makeQueryStatement(() =>
        [...this.emergencyAlerts]
          .sort((a, b) => {
            if (a.acknowledged !== b.acknowledged) {
              return a.acknowledged - b.acknowledged;
            }
            const createdCmp = compareStrings(b.created_at, a.created_at);
            if (createdCmp !== 0) return createdCmp;
            return a.rowid - b.rowid;
          })
          .map(stripRowId)
      );
    }

    if (upper === 'SELECT * FROM EMERGENCY_ALERTS WHERE ID = ?') {
      return this.makeQueryStatement(([id]) => {
        const alert = this.emergencyAlerts.find((a) => a.id === String(id));
        return alert ? [stripRowId(alert)] : [];
      });
    }

    if (upper === 'UPDATE EMERGENCY_ALERTS SET ACKNOWLEDGED = 1 WHERE ID = ?') {
      return this.makeRunStatement(([id]) => {
        const alert = this.emergencyAlerts.find((a) => a.id === String(id));
        if (!alert) return { changes: 0 };
        alert.acknowledged = 1;
        return { changes: 1 };
      });
    }

    if (upper === 'SELECT * FROM ACTIVITY_LOGS ORDER BY CREATED_AT DESC, ROWID DESC LIMIT ?') {
      return this.makeQueryStatement(([limit]) => {
        const boundedLimit = Math.max(0, Number(limit ?? 25));
        return [...this.activityLogs]
          .sort((a, b) => {
            const createdCmp = compareStrings(b.created_at, a.created_at);
            if (createdCmp !== 0) return createdCmp;
            return b.rowid - a.rowid;
          })
          .slice(0, boundedLimit)
          .map(stripRowId);
      });
    }

    throw new Error(`Unsupported prepared SQL in InMemorySqliteDatabase: ${normalized}`);
  }

  close(): void {
    // No external handles to close in memory mode.
  }

  private joinPatientRow(
    patient: PatientRecord,
    assessment: TriageAssessmentRecord
  ): SqlRow {
    return {
      id: patient.id,
      mrn: patient.mrn,
      name: patient.name,
      age: patient.age,
      sex: patient.sex,
      arrival_mode: patient.arrival_mode,
      chief_complaint: patient.chief_complaint,
      wait_minutes: patient.wait_minutes,
      status: patient.status,
      assigned_location: patient.assigned_location,
      created_at: patient.created_at,
      updated_at: patient.updated_at,
      hr: assessment.hr,
      bp_systolic: assessment.bp_systolic,
      bp_diastolic: assessment.bp_diastolic,
      spo2: assessment.spo2,
      resp_rate: assessment.resp_rate,
      temp_c: assessment.temp_c,
      esi_level: assessment.esi_level,
      priority_score: assessment.priority_score,
      priority_rationale: assessment.priority_rationale,
      override_reason: assessment.override_reason
    };
  }

  private makeQueryStatement(queryFn: (params: SqlParam[]) => SqlRow[]): StatementLike {
    return {
      all: (...params: SqlParam[]) => queryFn(params),
      get: (...params: SqlParam[]) => queryFn(params)[0],
      run: () => ({ changes: 0 })
    };
  }

  private makeRunStatement(
    runFn: (params: SqlParam[]) => { changes: number; lastInsertRowid?: number }
  ): StatementLike {
    return {
      all: () => [],
      get: () => undefined,
      run: (...params: SqlParam[]) => runFn(params)
    };
  }
}
