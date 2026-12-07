import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import type {
  ActivityLogEntry,
  DashboardSummary,
  EmergencyAlert,
  HospitalResource,
  TriagePatient
} from '../types/dashboard';

export type SseConnectionState = 'connecting' | 'connected' | 'polling' | 'reconnecting';

export interface CrisisDataState {
  summary: DashboardSummary | null;
  patients: TriagePatient[];
  resources: HospitalResource[];
  alerts: EmergencyAlert[];
  activityLog: ActivityLogEntry[];
  loading: boolean;
  error: string | null;
  sseState: SseConnectionState;
  refreshAll: () => Promise<void>;
}

export function useCrisisData(): CrisisDataState {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [patients, setPatients] = useState<TriagePatient[]>([]);
  const [resources, setResources] = useState<HospitalResource[]>([]);
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sseState, setSseState] = useState<SseConnectionState>('connecting');

  const refreshAll = useCallback(async () => {
    try {
      const [summaryRes, patientsRes, resourcesRes, alertsRes, activityRes] =
        await Promise.all([
          api.getDashboardSummary(),
          api.getPatients(),
          api.getResources(),
          api.getAlerts(),
          api.getActivity(30)
        ]);

      setSummary(summaryRes.summary);
      setPatients(patientsRes.patients);
      setResources(resourcesRes.resources);
      setAlerts(alertsRes.alerts);
      setActivityLog(activityRes.entries);
      setError(null);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach CrisisSense API.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    let closed = false;
    let pollTimer: number | null = null;

    const startPolling = () => {
      if (closed || pollTimer !== null) return;
      setSseState('polling');
      pollTimer = window.setInterval(() => {
        void refreshAll();
      }, 4000);
    };

    if (typeof EventSource === 'undefined') {
      startPolling();
      return () => {
        closed = true;
        if (pollTimer !== null) {
          window.clearInterval(pollTimer);
        }
      };
    }

    const source = new EventSource('/api/events');

    const handleSyncEvent = () => {
      void refreshAll();
    };

    source.addEventListener('connected', () => {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
      setSseState('connected');
    });

    source.addEventListener('queue_updated', handleSyncEvent);
    source.addEventListener('resource_updated', handleSyncEvent);
    source.addEventListener('alert_created', handleSyncEvent);
    source.addEventListener('alert_acknowledged', handleSyncEvent);
    source.addEventListener('demo_reset', handleSyncEvent);

    source.onerror = () => {
      source.close();
      startPolling();
    };

    return () => {
      closed = true;
      source.close();
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
      }
    };
  }, [refreshAll]);

  return {
    summary,
    patients,
    resources,
    alerts,
    activityLog,
    loading,
    error,
    sseState,
    refreshAll
  };
}
