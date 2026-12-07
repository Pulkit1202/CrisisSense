import type { AlertSeverity, ArrivalMode, EsiLevel, VitalSigns } from '../types/domain.js';

export interface TriageEvaluationInput {
  chiefComplaint: string;
  arrivalMode: ArrivalMode;
  age: number;
  vitals: VitalSigns;
}

export interface AutoAlertCandidate {
  severity: AlertSeverity;
  title: string;
  message: string;
}

export interface TriageEvaluationResult {
  esiLevel: EsiLevel;
  priorityScore: number;
  priorityRationale: string;
  clinicallyValidated: false;
  mode: 'illustrative-rule-baseline';
  alertCandidate: AutoAlertCandidate | null;
}

const CRITICAL_KEYWORDS = [
  'cardiac arrest',
  'unresponsive',
  'anaphylaxis',
  'crushing chest pain',
  'polytrauma',
  'airway'
];

const HIGH_RISK_KEYWORDS = [
  'chest pain',
  'stroke',
  'slurred speech',
  'facial droop',
  'sepsis',
  'shortness of breath',
  'dyspnea',
  'asthma',
  'bleeding'
];

/**
 * NON-VALIDATED PROTOTYPE LOGIC.
 * Produces illustrative triage indicators from synthetic vital signs and complaint keywords.
 * All acuity decisions must remain under human clinical supervision.
 */
export function evaluateIllustrativeTriage(
  input: TriageEvaluationInput
): TriageEvaluationResult {
  const { vitals, chiefComplaint, arrivalMode, age } = input;
  const complaintLower = chiefComplaint.toLowerCase();
  const triggers: string[] = [];

  let vitalPoints = 0;

  if (vitals.spo2 < 90) {
    vitalPoints += 40;
    triggers.push(`SpO2 ${vitals.spo2}%`);
  } else if (vitals.spo2 <= 93) {
    vitalPoints += 22;
    triggers.push(`SpO2 ${vitals.spo2}%`);
  }

  if (vitals.bpSystolic < 90) {
    vitalPoints += 35;
    triggers.push(`hypotension (${vitals.bpSystolic}/${vitals.bpDiastolic})`);
  } else if (vitals.bpSystolic < 100 || vitals.bpSystolic >= 180) {
    vitalPoints += 18;
    triggers.push(`BP ${vitals.bpSystolic}/${vitals.bpDiastolic}`);
  }

  if (vitals.hr >= 130 || vitals.hr <= 45) {
    vitalPoints += 25;
    triggers.push(`HR ${vitals.hr} bpm`);
  } else if (vitals.hr >= 115) {
    vitalPoints += 14;
    triggers.push(`HR ${vitals.hr} bpm`);
  }

  if (vitals.respRate >= 28 || vitals.respRate <= 9) {
    vitalPoints += 22;
    triggers.push(`RR ${vitals.respRate}/min`);
  } else if (vitals.respRate >= 23) {
    vitalPoints += 12;
    triggers.push(`RR ${vitals.respRate}/min`);
  }

  if (vitals.tempC >= 39.0 || vitals.tempC < 35.0) {
    vitalPoints += 12;
    triggers.push(`temp ${vitals.tempC.toFixed(1)} C`);
  } else if (vitals.tempC >= 38.0) {
    vitalPoints += 6;
  }

  const hasCriticalKeyword = CRITICAL_KEYWORDS.some((kw) => complaintLower.includes(kw));
  const hasHighRiskKeyword = HIGH_RISK_KEYWORDS.some((kw) => complaintLower.includes(kw));

  if (hasCriticalKeyword) {
    vitalPoints += 28;
    triggers.push('high-acuity complaint indicator');
  } else if (hasHighRiskKeyword) {
    vitalPoints += 16;
    triggers.push('elevated-risk complaint indicator');
  }

  if (arrivalMode === 'Air Ambulance') {
    vitalPoints += 14;
    triggers.push('air-ambulance arrival');
  } else if (arrivalMode === 'Ambulance') {
    vitalPoints += 6;
  }

  if (age >= 75 || age <= 3) {
    vitalPoints += 5;
  }

  const priorityScore = Math.max(5, Math.min(99, vitalPoints + 15));

  let esiLevel: EsiLevel;
  if (
    vitals.spo2 < 90 ||
    vitals.bpSystolic < 90 ||
    vitals.hr >= 130 ||
    vitals.hr <= 45 ||
    (hasCriticalKeyword && priorityScore >= 75)
  ) {
    esiLevel = 1;
  } else if (priorityScore >= 70 || hasHighRiskKeyword) {
    esiLevel = 2;
  } else if (priorityScore >= 45) {
    esiLevel = 3;
  } else if (priorityScore >= 25) {
    esiLevel = 4;
  } else {
    esiLevel = 5;
  }

  const rationaleDetail =
    triggers.length > 0
      ? triggers.join(', ')
      : 'vital signs within baseline prototype thresholds';

  const priorityRationale = `Illustrative indicator (not clinically validated): ${rationaleDetail}.`;

  let alertCandidate: AutoAlertCandidate | null = null;
  if (esiLevel === 1) {
    alertCandidate = {
      severity: 'critical',
      title: 'Critical Vital Threshold Triggered',
      message: `Prototype indicator flagged ESI 1 priority (${rationaleDetail}). Immediate clinician review recommended.`
    };
  } else if (esiLevel === 2 && (vitals.spo2 <= 92 || vitals.tempC >= 39.0)) {
    alertCandidate = {
      severity: 'high',
      title: 'High-Acuity Intake Alert',
      message: `Prototype indicator flagged ESI 2 intake (${rationaleDetail}).`
    };
  }

  return {
    esiLevel,
    priorityScore,
    priorityRationale,
    clinicallyValidated: false,
    mode: 'illustrative-rule-baseline',
    alertCandidate
  };
}
