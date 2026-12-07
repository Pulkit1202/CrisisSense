export type EsiLevel = 1 | 2 | 3 | 4 | 5;

export type ArrivalMode = 'Ambulance' | 'Walk-in' | 'Air Ambulance' | 'Transfer';

export type PatientStatus = 'Waiting' | 'In Treatment' | 'Pending Bed';

export type AlertSeverity = 'critical' | 'high' | 'warning';

export type ResourceCategory =
  | 'ed_beds'
  | 'icu_beds'
  | 'ventilators'
  | 'trauma_bays'
  | 'staff';

export type NavSectionId =
  | 'dashboard'
  | 'intake'
  | 'queue'
  | 'resources'
  | 'alerts';

export interface VitalSigns {
  hr: number;
  bpSystolic: number;
  bpDiastolic: number;
  spo2: number;
  respRate: number;
  tempC: number;
}

export interface TriagePatient {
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
  vitals: VitalSigns;
  priorityRationale: string;
  assignedLocation?: string;
}

export interface EmergencyAlert {
  id: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  timestamp: string;
  acknowledged: boolean;
  relatedMrn?: string;
}

export interface HospitalResource {
  id: string;
  label: string;
  category: ResourceCategory;
  available: number;
  total: number;
  unitLabel: string;
  detail: string;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  category: 'triage' | 'alert' | 'resource' | 'intake';
}
