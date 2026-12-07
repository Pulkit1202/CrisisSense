import type { DatabaseSync } from 'node:sqlite';

export function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS patients (
      id TEXT PRIMARY KEY,
      mrn TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      age INTEGER NOT NULL,
      sex TEXT NOT NULL CHECK (sex IN ('F', 'M', 'X')),
      arrival_mode TEXT NOT NULL CHECK (arrival_mode IN ('Ambulance', 'Walk-in', 'Air Ambulance', 'Transfer')),
      chief_complaint TEXT NOT NULL,
      wait_minutes INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL CHECK (status IN ('Waiting', 'In Treatment', 'Pending Bed', 'Discharged')),
      assigned_location TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS triage_assessments (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL UNIQUE,
      hr INTEGER NOT NULL,
      bp_systolic INTEGER NOT NULL,
      bp_diastolic INTEGER NOT NULL,
      spo2 INTEGER NOT NULL,
      resp_rate INTEGER NOT NULL,
      temp_c REAL NOT NULL,
      esi_level INTEGER NOT NULL CHECK (esi_level BETWEEN 1 AND 5),
      priority_score INTEGER NOT NULL CHECK (priority_score BETWEEN 0 AND 100),
      priority_rationale TEXT NOT NULL,
      override_reason TEXT,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS hospital_resources (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('ed_beds', 'icu_beds', 'ventilators', 'trauma_bays', 'staff')),
      available INTEGER NOT NULL CHECK (available >= 0),
      total INTEGER NOT NULL CHECK (total >= 0),
      unit_label TEXT NOT NULL,
      detail TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS emergency_alerts (
      id TEXT PRIMARY KEY,
      severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'warning')),
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      acknowledged INTEGER NOT NULL DEFAULT 0 CHECK (acknowledged IN (0, 1)),
      related_mrn TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('triage', 'alert', 'resource', 'intake')),
      created_at TEXT NOT NULL
    );
  `);
}
