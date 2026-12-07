import type { DatabaseSync } from 'node:sqlite';
import type {
  ActivityCategory,
  AlertSeverity,
  ArrivalMode,
  EsiLevel,
  PatientStatus,
  ResourceCategory
} from '../types/domain.js';

interface SeedPatientRecord {
  id: string;
  mrn: string;
  name: string;
  age: number;
  sex: 'F' | 'M' | 'X';
  esiLevel: EsiLevel;
  priorityScore: number;
  chiefComplaint: string;
  arrivalMode: ArrivalMode;
  waitMinutes: number;
  status: PatientStatus;
  assignedLocation: string | null;
  hr: number;
  bpSystolic: number;
  bpDiastolic: number;
  spo2: number;
  respRate: number;
  tempC: number;
  priorityRationale: string;
}

const SEED_PATIENTS: SeedPatientRecord[] = [
  {
    id: 'pat-01',
    mrn: 'SIM-4082',
    name: 'Elena Vance (Sim)',
    age: 67,
    sex: 'F',
    esiLevel: 1,
    priorityScore: 98,
    chiefComplaint: 'Crushing substernal chest pain with diaphoresis & acute dyspnea',
    arrivalMode: 'Ambulance',
    waitMinutes: 3,
    status: 'In Treatment',
    assignedLocation: 'Trauma Bay 1',
    hr: 132,
    bpSystolic: 86,
    bpDiastolic: 54,
    spo2: 87,
    respRate: 28,
    tempC: 36.8,
    priorityRationale:
      'Illustrative indicator (not clinically validated): Hypoxia (SpO2 87%), hypotension (86/54), and tachycardia (132 bpm) with chest pain.'
  },
  {
    id: 'pat-02',
    mrn: 'SIM-4091',
    name: 'Marcus Reid (Sim)',
    age: 34,
    sex: 'M',
    esiLevel: 1,
    priorityScore: 95,
    chiefComplaint: 'High-speed MVC polytrauma, altered mental status, active laceration',
    arrivalMode: 'Air Ambulance',
    waitMinutes: 5,
    status: 'Pending Bed',
    assignedLocation: null,
    hr: 126,
    bpSystolic: 92,
    bpDiastolic: 60,
    spo2: 91,
    respRate: 26,
    tempC: 36.4,
    priorityRationale:
      'Illustrative indicator (not clinically validated): Air-ambulance trauma arrival with tachycardia and borderline systolic pressure.'
  },
  {
    id: 'pat-03',
    mrn: 'SIM-4076',
    name: 'Priya Nair (Sim)',
    age: 74,
    sex: 'F',
    esiLevel: 2,
    priorityScore: 86,
    chiefComplaint: 'High fever, rigors, and acute confusion (suspected urosepsis)',
    arrivalMode: 'Ambulance',
    waitMinutes: 11,
    status: 'Waiting',
    assignedLocation: null,
    hr: 118,
    bpSystolic: 96,
    bpDiastolic: 62,
    spo2: 93,
    respRate: 24,
    tempC: 39.4,
    priorityRationale:
      'Illustrative indicator (not clinically validated): Fever 39.4 C, RR 24, HR 118, and acute confusion suggest systemic infection screening.'
  },
  {
    id: 'pat-04',
    mrn: 'SIM-4088',
    name: 'David Chen (Sim)',
    age: 58,
    sex: 'M',
    esiLevel: 2,
    priorityScore: 82,
    chiefComplaint: 'Sudden left-sided facial droop and slurred speech (onset 40 min ago)',
    arrivalMode: 'Ambulance',
    waitMinutes: 7,
    status: 'In Treatment',
    assignedLocation: 'ED Bed 3',
    hr: 88,
    bpSystolic: 178,
    bpDiastolic: 98,
    spo2: 97,
    respRate: 18,
    tempC: 37.0,
    priorityRationale:
      'Illustrative indicator (not clinically validated): Acute focal neurological deficit within thrombolytic window; elevated BP.'
  },
  {
    id: 'pat-05',
    mrn: 'SIM-4094',
    name: 'Sofia Alvarez (Sim)',
    age: 29,
    sex: 'F',
    esiLevel: 2,
    priorityScore: 79,
    chiefComplaint: 'Severe asthma exacerbation unresponsive to home rescue inhaler',
    arrivalMode: 'Walk-in',
    waitMinutes: 14,
    status: 'Waiting',
    assignedLocation: null,
    hr: 122,
    bpSystolic: 128,
    bpDiastolic: 80,
    spo2: 90,
    respRate: 27,
    tempC: 37.1,
    priorityRationale:
      'Illustrative indicator (not clinically validated): SpO2 90% and tachypnea (RR 27) indicate impending respiratory fatigue.'
  },
  {
    id: 'pat-06',
    mrn: 'SIM-4069',
    name: 'Arthur Pendelton (Sim)',
    age: 52,
    sex: 'M',
    esiLevel: 3,
    priorityScore: 61,
    chiefComplaint: 'Right lower quadrant abdominal pain with persistent vomiting',
    arrivalMode: 'Walk-in',
    waitMinutes: 28,
    status: 'Waiting',
    assignedLocation: null,
    hr: 98,
    bpSystolic: 134,
    bpDiastolic: 84,
    spo2: 98,
    respRate: 19,
    tempC: 38.1,
    priorityRationale:
      'Illustrative indicator (not clinically validated): Low-grade fever and localized abdominal pain requiring imaging and lab panel.'
  },
  {
    id: 'pat-07',
    mrn: 'SIM-4085',
    name: 'Hannah Brooks (Sim)',
    age: 41,
    sex: 'F',
    esiLevel: 3,
    priorityScore: 54,
    chiefComplaint: 'Closed right distal radius deformity after fall on outstretched hand',
    arrivalMode: 'Transfer',
    waitMinutes: 35,
    status: 'In Treatment',
    assignedLocation: 'ED Bed 9',
    hr: 84,
    bpSystolic: 124,
    bpDiastolic: 78,
    spo2: 99,
    respRate: 16,
    tempC: 36.7,
    priorityRationale:
      'Illustrative indicator (not clinically validated): Stable vitals; requires X-ray, analgesia, and orthopedic reduction.'
  },
  {
    id: 'pat-08',
    mrn: 'SIM-4073',
    name: 'Liam OConnor (Sim)',
    age: 19,
    sex: 'M',
    esiLevel: 3,
    priorityScore: 49,
    chiefComplaint: 'Moderate flank pain and hematuria since early morning',
    arrivalMode: 'Walk-in',
    waitMinutes: 42,
    status: 'Waiting',
    assignedLocation: null,
    hr: 92,
    bpSystolic: 138,
    bpDiastolic: 86,
    spo2: 99,
    respRate: 18,
    tempC: 37.2,
    priorityRationale:
      'Illustrative indicator (not clinically validated): Hemodynamically stable; likely renal colic needing urinalysis and analgesia.'
  },
  {
    id: 'pat-09',
    mrn: 'SIM-4090',
    name: 'Grace Kim (Sim)',
    age: 26,
    sex: 'F',
    esiLevel: 4,
    priorityScore: 31,
    chiefComplaint: '2 cm superficial forearm laceration requiring sutures, bleeding controlled',
    arrivalMode: 'Walk-in',
    waitMinutes: 51,
    status: 'Waiting',
    assignedLocation: null,
    hr: 76,
    bpSystolic: 118,
    bpDiastolic: 74,
    spo2: 99,
    respRate: 15,
    tempC: 36.6,
    priorityRationale:
      'Illustrative indicator (not clinically validated): Normal vitals and controlled wound; single-procedure repair expected.'
  },
  {
    id: 'pat-10',
    mrn: 'SIM-4080',
    name: 'Noah Patel (Sim)',
    age: 22,
    sex: 'M',
    esiLevel: 5,
    priorityScore: 18,
    chiefComplaint: 'Mild sore throat and nasal congestion x 2 days, requesting evaluation',
    arrivalMode: 'Walk-in',
    waitMinutes: 64,
    status: 'Waiting',
    assignedLocation: null,
    hr: 72,
    bpSystolic: 116,
    bpDiastolic: 72,
    spo2: 99,
    respRate: 14,
    tempC: 37.3,
    priorityRationale:
      'Illustrative indicator (not clinically validated): Normal vital signs without airway compromise; fast-track eligible.'
  }
];

interface SeedResourceRecord {
  id: string;
  label: string;
  category: ResourceCategory;
  available: number;
  total: number;
  unitLabel: string;
  detail: string;
}

const SEED_RESOURCES: SeedResourceRecord[] = [
  {
    id: 'res-ed',
    label: 'ED Treatment Beds',
    category: 'ed_beds',
    available: 6,
    total: 28,
    unitLabel: 'beds free',
    detail: '22 occupied · 2 turnovers pending'
  },
  {
    id: 'res-icu',
    label: 'ICU Beds',
    category: 'icu_beds',
    available: 2,
    total: 14,
    unitLabel: 'beds free',
    detail: '12 occupied · Surge threshold active'
  },
  {
    id: 'res-vent',
    label: 'Mechanical Ventilators',
    category: 'ventilators',
    available: 5,
    total: 16,
    unitLabel: 'units ready',
    detail: '11 in active clinical support'
  },
  {
    id: 'res-trauma',
    label: 'Trauma Bays',
    category: 'trauma_bays',
    available: 1,
    total: 4,
    unitLabel: 'bay open',
    detail: 'Bay 2 reserved for incoming EMS'
  },
  {
    id: 'res-staff',
    label: 'On-Duty Clinical Staff',
    category: 'staff',
    available: 18,
    total: 22,
    unitLabel: 'clinicians active',
    detail: '4 attending MDs · 11 RNs · 3 RTs'
  }
];

interface SeedAlertRecord {
  id: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  timestamp: string;
  acknowledged: number;
  relatedMrn: string | null;
}

const SEED_ALERTS: SeedAlertRecord[] = [
  {
    id: 'alt-01',
    severity: 'critical',
    title: 'Critical Desaturation & Hypotension — SIM-4082',
    message:
      'Simulated patient Elena Vance (Trauma Bay 1) flagged SpO2 87% and BP 86/54 mmHg. Immediate clinician review recommended.',
    timestamp: '14:36',
    acknowledged: 0,
    relatedMrn: 'SIM-4082'
  },
  {
    id: 'alt-02',
    severity: 'high',
    title: 'Incoming Air-Ambulance Polytrauma — SIM-4091',
    message:
      'Pending Trauma Bay assignment for Marcus Reid (ESI 1). Only 1 trauma bay currently unoccupied.',
    timestamp: '14:33',
    acknowledged: 0,
    relatedMrn: 'SIM-4091'
  },
  {
    id: 'alt-03',
    severity: 'warning',
    title: 'ICU Capacity Threshold Alert (86% Occupied)',
    message:
      '2 of 14 ICU beds remaining. Coordinate step-down transfers before admitting additional ESI 1–2 cases.',
    timestamp: '14:24',
    acknowledged: 0,
    relatedMrn: null
  }
];

interface SeedActivityRecord {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  category: ActivityCategory;
}

const SEED_ACTIVITIES: SeedActivityRecord[] = [
  {
    id: 'log-01',
    timestamp: '14:36',
    actor: 'Triage Monitor (Sim)',
    action: 'Flagged SIM-4082 SpO2 drop to 87% in Trauma Bay 1',
    category: 'alert'
  },
  {
    id: 'log-02',
    timestamp: '14:33',
    actor: 'EMS Dispatch Link',
    action: 'Pre-registered Air Ambulance arrival SIM-4091 (ESI 1)',
    category: 'intake'
  },
  {
    id: 'log-03',
    timestamp: '14:29',
    actor: 'Dr. R. Kapoor (Charge)',
    action: 'Confirmed ESI 2 stroke protocol and assigned ED Bed 3 to SIM-4088',
    category: 'triage'
  },
  {
    id: 'log-04',
    timestamp: '14:24',
    actor: 'Bed Control',
    action: 'Updated ICU Bed availability to 2/14 after post-op admission',
    category: 'resource'
  },
  {
    id: 'log-05',
    timestamp: '14:18',
    actor: 'RN M. Torres',
    action: 'Completed walk-in intake for SIM-4094 (acute asthma, ESI 2)',
    category: 'intake'
  }
];

export function seedDatabase(db: DatabaseSync, options: { force?: boolean } = {}): boolean {
  const countRow = db.prepare('SELECT COUNT(*) AS count FROM patients').get() as {
    count: number;
  };

  if (countRow.count > 0 && !options.force) {
    return false;
  }

  const nowIso = new Date().toISOString();

  db.exec('BEGIN IMMEDIATE;');
  try {
    if (options.force) {
      db.exec(`
        DELETE FROM triage_assessments;
        DELETE FROM patients;
        DELETE FROM hospital_resources;
        DELETE FROM emergency_alerts;
        DELETE FROM activity_logs;
      `);
    }

    const insertPatient = db.prepare(`
      INSERT INTO patients (
        id, mrn, name, age, sex, arrival_mode, chief_complaint,
        wait_minutes, status, assigned_location, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertAssessment = db.prepare(`
      INSERT INTO triage_assessments (
        id, patient_id, hr, bp_systolic, bp_diastolic, spo2, resp_rate, temp_c,
        esi_level, priority_score, priority_rationale, override_reason, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of SEED_PATIENTS) {
      insertPatient.run(
        p.id,
        p.mrn,
        p.name,
        p.age,
        p.sex,
        p.arrivalMode,
        p.chiefComplaint,
        p.waitMinutes,
        p.status,
        p.assignedLocation,
        nowIso,
        nowIso
      );

      insertAssessment.run(
        `tri-${p.id}`,
        p.id,
        p.hr,
        p.bpSystolic,
        p.bpDiastolic,
        p.spo2,
        p.respRate,
        p.tempC,
        p.esiLevel,
        p.priorityScore,
        p.priorityRationale,
        null,
        nowIso
      );
    }

    const insertResource = db.prepare(`
      INSERT INTO hospital_resources (
        id, label, category, available, total, unit_label, detail, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const r of SEED_RESOURCES) {
      insertResource.run(
        r.id,
        r.label,
        r.category,
        r.available,
        r.total,
        r.unitLabel,
        r.detail,
        nowIso
      );
    }

    const insertAlert = db.prepare(`
      INSERT INTO emergency_alerts (
        id, severity, title, message, timestamp, acknowledged, related_mrn, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const a of SEED_ALERTS) {
      insertAlert.run(
        a.id,
        a.severity,
        a.title,
        a.message,
        a.timestamp,
        a.acknowledged,
        a.relatedMrn,
        nowIso
      );
    }

    const insertActivity = db.prepare(`
      INSERT INTO activity_logs (
        id, timestamp, actor, action, category, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const entry of SEED_ACTIVITIES) {
      insertActivity.run(
        entry.id,
        entry.timestamp,
        entry.actor,
        entry.action,
        entry.category,
        nowIso
      );
    }

    db.exec('COMMIT;');
    return true;
  } catch (error) {
    db.exec('ROLLBACK;');
    throw error;
  }
}
