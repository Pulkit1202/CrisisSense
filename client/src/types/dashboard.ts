export type EsiLevel = 1 | 2 | 3 | 4 | 5;

export type ArrivalMode = 'Ambulance' | 'Walk-in' | 'Air Ambulance' | 'Transfer';

export type PatientStatus = 'Waiting' | 'In Treatment' | 'Pending Bed' | 'Discharged';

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
  overrideReason?: string | null;
  assignedLocation?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface EmergencyAlert {
  id: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  timestamp: string;
  acknowledged: boolean;
  relatedMrn?: string | null;
  createdAt?: string;
}

export interface HospitalResource {
  id: string;
  label: string;
  category: ResourceCategory;
  available: number;
  total: number;
  unitLabel: string;
  detail: string;
  updatedAt?: string;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  category: 'triage' | 'alert' | 'resource' | 'intake';
  createdAt?: string;
}

export interface DashboardSummary {
  totalPatients: number;
  criticalCases: number;
  waitingPatients: number;
  inTreatmentPatients: number;
  availableBeds: number;
  totalBeds: number;
  unacknowledgedAlerts: number;
  acuityBreakdown: Record<EsiLevel, number>;
  disclaimer: string;
}

export interface RegisterPatientInput {
  name: string;
  age: number;
  sex: 'F' | 'M' | 'X';
  arrivalMode: ArrivalMode;
  chiefComplaint: string;
  vitals: VitalSigns;
}

export interface OverrideTriageInput {
  esiLevel?: EsiLevel;
  status?: PatientStatus;
  overrideReason: string;
  actor?: string;
}

export interface AssignResourceInput {
  resourceId: string;
  locationLabel?: string;
}

export interface CreateAlertInput {
  severity: AlertSeverity;
  title: string;
  message: string;
  relatedMrn?: string;
  actor?: string;
}

export type CopilotMode = 'llm-assisted' | 'deterministic-fallback';

export interface CopilotGuidance {
  patientId: string;
  mrn: string;
  mode: CopilotMode;
  providerLabel: string;
  summary: string;
  redFlags: string[];
  advisoryRecommendations: string[];
  prioritisationExplanation: string;
  advisoryEsiSuggestion: EsiLevel;
  safetyFloorPreserved: boolean;
  clinicallyValidated: false;
  disclaimer: string;
  fallbackReason?: string;
}

export interface SimulateSurgeResult {
  status: string;
  addedPatients: TriagePatient[];
  createdAlerts: EmergencyAlert[];
  summary: DashboardSummary;
}
