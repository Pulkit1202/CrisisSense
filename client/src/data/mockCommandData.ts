import type {
  ActivityLogEntry,
  EmergencyAlert,
  EsiLevel,
  HospitalResource,
  TriagePatient
} from '../types/dashboard';

export const ESI_META: Record<
  EsiLevel,
  {
    label: string;
    shortLabel: string;
    description: string;
    badgeClass: string;
    barClass: string;
  }
> = {
  1: {
    label: 'ESI 1 — Resuscitation',
    shortLabel: 'ESI 1',
    description: 'Immediate life-saving intervention',
    badgeClass: 'bg-red-500/15 text-red-300 border-red-500/40',
    barClass: 'bg-red-500'
  },
  2: {
    label: 'ESI 2 — Emergent',
    shortLabel: 'ESI 2',
    description: 'High risk / severe distress',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
    barClass: 'bg-orange-500'
  },
  3: {
    label: 'ESI 3 — Urgent',
    shortLabel: 'ESI 3',
    description: 'Multiple diagnostics expected',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    barClass: 'bg-amber-400'
  },
  4: {
    label: 'ESI 4 — Less Urgent',
    shortLabel: 'ESI 4',
    description: 'Single resource evaluation',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
    barClass: 'bg-sky-400'
  },
  5: {
    label: 'ESI 5 — Non-Urgent',
    shortLabel: 'ESI 5',
    description: 'Routine / fast-track care',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    barClass: 'bg-emerald-400'
  }
};

export const MOCK_PATIENTS: TriagePatient[] = [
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
    vitals: {
      hr: 132,
      bpSystolic: 86,
      bpDiastolic: 54,
      spo2: 87,
      respRate: 28,
      tempC: 36.8
    },
    priorityRationale:
      'Illustrative indicator: Hypoxia (SpO2 87%), hypotension (86/54), and tachycardia (132 bpm) with chest pain.'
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
    vitals: {
      hr: 126,
      bpSystolic: 92,
      bpDiastolic: 60,
      spo2: 91,
      respRate: 26,
      tempC: 36.4
    },
    priorityRationale:
      'Illustrative indicator: Air-ambulance trauma arrival with tachycardia and borderline systolic pressure.'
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
    vitals: {
      hr: 118,
      bpSystolic: 96,
      bpDiastolic: 62,
      spo2: 93,
      respRate: 24,
      tempC: 39.4
    },
    priorityRationale:
      'Illustrative indicator: Fever 39.4 C, RR 24, HR 118, and acute confusion suggest systemic infection screening.'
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
    vitals: {
      hr: 88,
      bpSystolic: 178,
      bpDiastolic: 98,
      spo2: 97,
      respRate: 18,
      tempC: 37.0
    },
    priorityRationale:
      'Illustrative indicator: Acute focal neurological deficit within thrombolytic window; elevated BP.'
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
    vitals: {
      hr: 122,
      bpSystolic: 128,
      bpDiastolic: 80,
      spo2: 90,
      respRate: 27,
      tempC: 37.1
    },
    priorityRationale:
      'Illustrative indicator: SpO2 90% and tachypnea (RR 27) indicate impending respiratory fatigue.'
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
    vitals: {
      hr: 98,
      bpSystolic: 134,
      bpDiastolic: 84,
      spo2: 98,
      respRate: 19,
      tempC: 38.1
    },
    priorityRationale:
      'Illustrative indicator: Low-grade fever and localized abdominal pain requiring imaging and lab panel.'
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
    vitals: {
      hr: 84,
      bpSystolic: 124,
      bpDiastolic: 78,
      spo2: 99,
      respRate: 16,
      tempC: 36.7
    },
    priorityRationale:
      'Illustrative indicator: Stable vitals; requires X-ray, analgesia, and orthopedic reduction.'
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
    vitals: {
      hr: 92,
      bpSystolic: 138,
      bpDiastolic: 86,
      spo2: 99,
      respRate: 18,
      tempC: 37.2
    },
    priorityRationale:
      'Illustrative indicator: Hemodynamically stable; likely renal colic needing urinalysis and analgesia.'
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
    vitals: {
      hr: 76,
      bpSystolic: 118,
      bpDiastolic: 74,
      spo2: 99,
      respRate: 15,
      tempC: 36.6
    },
    priorityRationale:
      'Illustrative indicator: Normal vitals and controlled wound; single-procedure repair expected.'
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
    vitals: {
      hr: 72,
      bpSystolic: 116,
      bpDiastolic: 72,
      spo2: 99,
      respRate: 14,
      tempC: 37.3
    },
    priorityRationale:
      'Illustrative indicator: Normal vital signs without airway compromise; fast-track eligible.'
  }
];

export const MOCK_ALERTS: EmergencyAlert[] = [
  {
    id: 'alt-01',
    severity: 'critical',
    title: 'Critical Desaturation & Hypotension — SIM-4082',
    message:
      'Simulated patient Elena Vance (Trauma Bay 1) flagged SpO2 87% and BP 86/54 mmHg. Immediate clinician review recommended.',
    timestamp: '14:36',
    acknowledged: false,
    relatedMrn: 'SIM-4082'
  },
  {
    id: 'alt-02',
    severity: 'high',
    title: 'Incoming Air-Ambulance Polytrauma — SIM-4091',
    message:
      'Pending Trauma Bay assignment for Marcus Reid (ESI 1). Only 1 trauma bay currently unoccupied.',
    timestamp: '14:33',
    acknowledged: false,
    relatedMrn: 'SIM-4091'
  },
  {
    id: 'alt-03',
    severity: 'warning',
    title: 'ICU Capacity Threshold Alert (86% Occupied)',
    message:
      '2 of 14 ICU beds remaining. Coordinate step-down transfers before admitting additional ESI 1–2 cases.',
    timestamp: '14:24',
    acknowledged: false
  }
];

export const MOCK_RESOURCES: HospitalResource[] = [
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

export const MOCK_ACTIVITY_LOG: ActivityLogEntry[] = [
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
