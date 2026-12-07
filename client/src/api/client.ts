import type {
  ActivityLogEntry,
  AssignResourceInput,
  CopilotGuidance,
  CreateAlertInput,
  DashboardSummary,
  EmergencyAlert,
  HospitalResource,
  OverrideTriageInput,
  RegisterPatientInput,
  SimulateSurgeResult,
  TriagePatient
} from '../types/dashboard';

export class ApiError extends Error {
  readonly status: number;
  readonly issues?: Array<{ path: string; message: string }>;

  constructor(
    status: number,
    message: string,
    issues?: Array<{ path: string; message: string }>
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.issues = issues;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {})
    }
  });

  const payload = (await response.json().catch(() => ({}))) as {
    error?: string;
    issues?: Array<{ path: string; message: string }>;
  };

  if (!response.ok) {
    const issueMsg = payload.issues?.[0]
      ? `${payload.issues[0].path}: ${payload.issues[0].message}`
      : undefined;
    throw new ApiError(
      response.status,
      issueMsg ?? payload.error ?? `Request failed (${response.status})`,
      payload.issues
    );
  }

  return payload as T;
}

export const api = {
  getDashboardSummary(): Promise<{ summary: DashboardSummary }> {
    return requestJson('/api/dashboard/summary');
  },
  getPatients(): Promise<{ patients: TriagePatient[]; count: number }> {
    return requestJson('/api/patients');
  },
  registerPatient(
    input: RegisterPatientInput
  ): Promise<{ patient: TriagePatient; createdAlert: EmergencyAlert | null }> {
    return requestJson('/api/patients', {
      method: 'POST',
      body: JSON.stringify(input)
    });
  },
  overrideTriage(
    patientId: string,
    input: OverrideTriageInput
  ): Promise<{ patient: TriagePatient }> {
    return requestJson(`/api/patients/${encodeURIComponent(patientId)}/triage`, {
      method: 'PATCH',
      body: JSON.stringify(input)
    });
  },
  assignResource(
    patientId: string,
    input: AssignResourceInput
  ): Promise<{ patient: TriagePatient; resource: HospitalResource }> {
    return requestJson(`/api/patients/${encodeURIComponent(patientId)}/assign`, {
      method: 'POST',
      body: JSON.stringify(input)
    });
  },
  getResources(): Promise<{ resources: HospitalResource[] }> {
    return requestJson('/api/resources');
  },
  updateResource(
    resourceId: string,
    available: number,
    detail?: string
  ): Promise<{ resource: HospitalResource }> {
    return requestJson(`/api/resources/${encodeURIComponent(resourceId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ available, detail })
    });
  },
  getAlerts(): Promise<{ alerts: EmergencyAlert[] }> {
    return requestJson('/api/alerts');
  },
  acknowledgeAlert(
    alertId: string,
    actor = 'Charge Clinician'
  ): Promise<{ alert: EmergencyAlert }> {
    return requestJson(`/api/alerts/${encodeURIComponent(alertId)}/ack`, {
      method: 'PATCH',
      body: JSON.stringify({ actor })
    });
  },
  createAlert(input: CreateAlertInput): Promise<{ alert: EmergencyAlert }> {
    return requestJson('/api/alerts', {
      method: 'POST',
      body: JSON.stringify(input)
    });
  },
  getActivity(limit = 30): Promise<{ entries: ActivityLogEntry[] }> {
    return requestJson(`/api/activity?limit=${limit}`);
  },
  resetDemo(): Promise<{ status: string; summary: DashboardSummary }> {
    return requestJson('/api/demo/reset', {
      method: 'POST'
    });
  },
  simulateSurge(): Promise<SimulateSurgeResult> {
    return requestJson('/api/demo/surge', {
      method: 'POST'
    });
  },
  getPatientCopilot(patientId: string): Promise<{ guidance: CopilotGuidance }> {
    return requestJson(`/api/patients/${encodeURIComponent(patientId)}/copilot`, {
      method: 'POST'
    });
  }
};
