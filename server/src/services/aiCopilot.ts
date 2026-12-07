import { z } from 'zod';
import type { EnvConfig } from '../config/env.js';
import type { EsiLevel, TriagePatient } from '../types/domain.js';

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

const llmGuidanceSchema = z.object({
  summary: z.string().trim().min(10).max(400),
  redFlags: z.array(z.string().trim().min(2).max(160)).min(1).max(6),
  advisoryRecommendations: z.array(z.string().trim().min(2).max(180)).min(1).max(6),
  prioritisationExplanation: z.string().trim().min(10).max(400),
  suggestedEsi: z.number().int().min(1).max(5)
});

export type FetchLike = typeof fetch;

const COPILOT_DISCLAIMER =
  'Simulated Triage Data — Not for Clinical Use. Advisory, non-diagnostic decision support only; requires clinician sign-off.';

function buildDeterministicGuidance(
  patient: TriagePatient,
  fallbackReason?: string
): CopilotGuidance {
  const { vitals } = patient;
  const redFlags: string[] = [];
  const advisoryRecommendations: string[] = [];

  if (vitals.spo2 < 90) {
    redFlags.push(`Severe hypoxia detected (SpO2 ${vitals.spo2}%)`);
    advisoryRecommendations.push(
      'Advisory: Immediate pulse-oximetry recheck, oxygen therapy readiness, and airway assessment.'
    );
  } else if (vitals.spo2 <= 93) {
    redFlags.push(`Borderline oxygenation (SpO2 ${vitals.spo2}%)`);
    advisoryRecommendations.push(
      'Advisory: Continuous SpO2 monitoring and respiratory workup per attending.'
    );
  }

  if (vitals.bpSystolic < 90) {
    redFlags.push(
      `Hypotension threshold (${vitals.bpSystolic}/${vitals.bpDiastolic} mmHg)`
    );
    advisoryRecommendations.push(
      'Advisory: Evaluate hemodynamic stability, IV access readiness, and repeat blood pressure.'
    );
  } else if (vitals.bpSystolic >= 180) {
    redFlags.push(
      `Markedly elevated blood pressure (${vitals.bpSystolic}/${vitals.bpDiastolic} mmHg)`
    );
    advisoryRecommendations.push(
      'Advisory: Expedite neurological/cardiovascular screening per clinician judgment.'
    );
  }

  if (vitals.hr >= 120 || vitals.hr <= 45) {
    redFlags.push(`Abnormal heart rate (${vitals.hr} bpm)`);
    advisoryRecommendations.push(
      'Advisory: Consider 12-lead ECG and continuous cardiac telemetry.'
    );
  }

  if (vitals.respRate >= 24) {
    redFlags.push(`Tachypnea (${vitals.respRate}/min)`);
  }

  if (vitals.tempC >= 38.5) {
    redFlags.push(`Elevated temperature (${vitals.tempC.toFixed(1)} C)`);
    advisoryRecommendations.push(
      'Advisory: Consider infectious/sepsis screening bundle if clinically indicated.'
    );
  }

  const complaintLower = patient.chiefComplaint.toLowerCase();
  if (complaintLower.includes('chest pain')) {
    redFlags.push('Chest pain presentation requires urgent cardiopulmonary rule-out');
    advisoryRecommendations.push(
      'Advisory: Prioritize ECG acquisition and serial cardiac biomarker consideration.'
    );
  }
  if (
    complaintLower.includes('facial droop') ||
    complaintLower.includes('slurred speech') ||
    complaintLower.includes('stroke')
  ) {
    redFlags.push('Focal neurological complaint — time-sensitive stroke window screen');
    advisoryRecommendations.push(
      'Advisory: Confirm last-known-well time and neuro-imaging pathway readiness.'
    );
  }
  if (complaintLower.includes('trauma') || complaintLower.includes('polytrauma')) {
    redFlags.push('Trauma mechanism requires primary/secondary survey verification');
    advisoryRecommendations.push(
      'Advisory: Confirm Trauma Bay allocation and bedside trauma team readiness.'
    );
  }

  if (redFlags.length === 0) {
    redFlags.push('No acute vital-sign threshold breaches detected in prototype baseline');
  }
  if (advisoryRecommendations.length === 0) {
    advisoryRecommendations.push(
      'Advisory: Continue standard waiting-room reassessment and repeat vitals if symptoms evolve.'
    );
  }

  advisoryRecommendations.push(
    'Human-in-the-loop: Attending clinician or triage nurse must confirm final disposition.'
  );

  const summary = `${patient.name} (${patient.mrn}, ${patient.age}y ${patient.sex}) arrived via ${patient.arrivalMode} with "${patient.chiefComplaint}". Current status: ${patient.status}${patient.assignedLocation ? ` (${patient.assignedLocation})` : ''}.`;

  const prioritisationExplanation = `Ranked at ESI ${patient.esiLevel} (Priority Index ${patient.priorityScore}/100) based on ${patient.priorityRationale.replace(/^Illustrative indicator \(not clinically validated\):\s*/i, '')} Waiting ${patient.waitMinutes} min.`;

  return {
    patientId: patient.id,
    mrn: patient.mrn,
    mode: 'deterministic-fallback',
    providerLabel: 'rule-baseline',
    summary,
    redFlags: redFlags.slice(0, 5),
    advisoryRecommendations: advisoryRecommendations.slice(0, 5),
    prioritisationExplanation,
    advisoryEsiSuggestion: patient.esiLevel,
    safetyFloorPreserved: false,
    clinicallyValidated: false,
    disclaimer: COPILOT_DISCLAIMER,
    fallbackReason
  };
}

function buildLlmPrompt(patient: TriagePatient): string {
  return [
    'You are an advisory emergency-department triage copilot operating on SYNTHETIC simulation data.',
    'Rules:',
    '- NEVER issue an autonomous diagnosis or prescribe medication.',
    '- Keep all guidance explicitly advisory and subject to human clinician sign-off.',
    '- Return strictly valid JSON matching:',
    '  { "summary": string, "redFlags": string[], "advisoryRecommendations": string[], "prioritisationExplanation": string, "suggestedEsi": integer (1-5) }',
    '',
    `Synthetic Case: ${patient.mrn}, Age ${patient.age}, Sex ${patient.sex}, Arrival: ${patient.arrivalMode}`,
    `Chief Complaint: ${patient.chiefComplaint}`,
    `Vitals: HR ${patient.vitals.hr} bpm, BP ${patient.vitals.bpSystolic}/${patient.vitals.bpDiastolic}, SpO2 ${patient.vitals.spo2}%, RR ${patient.vitals.respRate}/min, Temp ${patient.vitals.tempC} C`,
    `Current Baseline ESI: ${patient.esiLevel} (Priority Index ${patient.priorityScore}/100)`,
    `Baseline Rationale: ${patient.priorityRationale}`
  ].join('\n');
}

async function callProviderJson(
  config: EnvConfig,
  prompt: string,
  fetchFn: FetchLike
): Promise<unknown> {
  const signal = AbortSignal.timeout(4000);

  if (config.AI_PROVIDER === 'gemini') {
    const model = config.AI_MODEL || 'gemini-2.0-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(config.AI_API_KEY)}`;

    const response = await fetchFn(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API returned status ${response.status}`);
    }

    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Gemini API returned empty content.');
    }
    return JSON.parse(rawText);
  }

  if (config.AI_PROVIDER === 'openai') {
    const model = config.AI_MODEL || 'gpt-4o-mini';
    const response = await fetchFn('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.AI_API_KEY}`
      },
      signal,
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You provide concise, non-diagnostic advisory triage summaries in strict JSON.'
          },
          { role: 'user', content: prompt }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI API returned status ${response.status}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawText = data.choices?.[0]?.message?.content;
    if (!rawText) {
      throw new Error('OpenAI API returned empty content.');
    }
    return JSON.parse(rawText);
  }

  throw new Error(`Unsupported AI provider '${config.AI_PROVIDER}'.`);
}

export async function generateCopilotGuidance(
  patient: TriagePatient,
  config: EnvConfig,
  fetchFn: FetchLike = fetch
): Promise<CopilotGuidance> {
  if (config.AI_PROVIDER === 'none' || !config.AI_API_KEY.trim()) {
    return buildDeterministicGuidance(
      patient,
      'No external AI provider key configured; using deterministic rule-based fallback.'
    );
  }

  try {
    const rawJson = await callProviderJson(config, buildLlmPrompt(patient), fetchFn);
    const parsed = llmGuidanceSchema.parse(rawJson);

    // Safety floor: never allow an LLM suggestion to silently downgrade a critical/higher-acuity baseline ESI.
    const clampedEsi = Math.min(parsed.suggestedEsi, patient.esiLevel) as EsiLevel;
    const safetyFloorPreserved = parsed.suggestedEsi > patient.esiLevel;

    const explanation = safetyFloorPreserved
      ? `${parsed.prioritisationExplanation} (Safety floor preserved: advisory ESI kept at ${clampedEsi} instead of ${parsed.suggestedEsi} per baseline rule thresholds.)`
      : parsed.prioritisationExplanation;

    return {
      patientId: patient.id,
      mrn: patient.mrn,
      mode: 'llm-assisted',
      providerLabel: config.AI_PROVIDER,
      summary: parsed.summary,
      redFlags: parsed.redFlags,
      advisoryRecommendations: parsed.advisoryRecommendations,
      prioritisationExplanation: explanation,
      advisoryEsiSuggestion: clampedEsi,
      safetyFloorPreserved,
      clinicallyValidated: false,
      disclaimer: COPILOT_DISCLAIMER
    };
  } catch (err) {
    const reason =
      err instanceof Error
        ? `AI provider fallback (${err.message})`
        : 'AI provider unavailable; deterministic fallback active.';
    return buildDeterministicGuidance(patient, reason);
  }
}
