import { AlertCircle } from 'lucide-react';
import { useState } from 'react';
import { api } from './api/client';
import { AlertBanner } from './components/AlertBanner';
import { AlertsAndActivityPanel } from './components/AlertsAndActivityPanel';
import { CommandHeader } from './components/CommandHeader';
import { IntakeModal } from './components/IntakeModal';
import { KpiCards } from './components/KpiCards';
import { PatientDetailDrawer } from './components/PatientDetailDrawer';
import { ResourceOverview } from './components/ResourceOverview';
import { TriageQueuePanel } from './components/TriageQueuePanel';
import { useCrisisData } from './hooks/useCrisisData';
import type { EsiLevel, TriagePatient } from './types/dashboard';

export function App() {
  const [selectedEsi, setSelectedEsi] = useState<EsiLevel | 'all'>('all');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [resettingDemo, setResettingDemo] = useState(false);
  const [simulatingSurge, setSimulatingSurge] = useState(false);

  const {
    patients,
    resources,
    alerts,
    activityLog,
    loading,
    error,
    sseState,
    refreshAll
  } = useCrisisData();

  const selectedPatient =
    patients.find((patient) => patient.id === selectedPatientId) ?? null;

  async function handleAcknowledgeAlert(alertId: string) {
    setActionError(null);
    try {
      await api.acknowledgeAlert(alertId, 'Charge Clinician');
      await refreshAll();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to acknowledge alert.'
      );
    }
  }

  async function handleResetDemo() {
    setResettingDemo(true);
    setActionError(null);
    try {
      await api.resetDemo();
      setSelectedEsi('all');
      setSelectedPatientId(null);
      await refreshAll();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to reset simulation state.'
      );
    } finally {
      setResettingDemo(false);
    }
  }

  async function handleSimulateSurge() {
    setSimulatingSurge(true);
    setActionError(null);
    try {
      await api.simulateSurge();
      await refreshAll();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to simulate emergency surge.'
      );
    } finally {
      setSimulatingSurge(false);
    }
  }

  async function handleRegistered(patient: TriagePatient) {
    await refreshAll();
    setSelectedPatientId(patient.id);
  }

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col">
      <CommandHeader
        sseState={sseState}
        resettingDemo={resettingDemo}
        simulatingSurge={simulatingSurge}
        onOpenIntake={() => setIntakeOpen(true)}
        onSimulateSurge={() => void handleSimulateSurge()}
        onResetDemo={() => void handleResetDemo()}
      />

      <main className="flex-1 px-4 sm:px-6 py-5 max-w-[1440px] w-full mx-auto space-y-5">
        {(error || actionError) && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/35 bg-rose-950/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-rose-200"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
              <span>{actionError ?? error}</span>
            </div>
            <button
              type="button"
              onClick={() => void refreshAll()}
              className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-2.5 py-1 font-medium text-rose-100 hover:bg-rose-500/25"
            >
              Retry Sync
            </button>
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-slate-800/80 bg-[#0f1623] p-10 text-center text-sm text-slate-400">
            Synchronising live emergency command center...
          </div>
        ) : (
          <>
            <AlertBanner
              alerts={alerts}
              onAcknowledge={(id) => void handleAcknowledgeAlert(id)}
            />

            <KpiCards patients={patients} resources={resources} />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-8">
                <TriageQueuePanel
                  patients={patients}
                  selectedEsi={selectedEsi}
                  onSelectEsi={setSelectedEsi}
                  onSelectPatient={(patient) => setSelectedPatientId(patient.id)}
                />
              </div>

              <div className="lg:col-span-4 space-y-5">
                <ResourceOverview resources={resources} onMutated={refreshAll} />
                <AlertsAndActivityPanel
                  alerts={alerts}
                  activityLog={activityLog}
                  onAcknowledge={handleAcknowledgeAlert}
                  onMutated={refreshAll}
                />
              </div>
            </div>
          </>
        )}
      </main>

      <IntakeModal
        open={intakeOpen}
        onClose={() => setIntakeOpen(false)}
        onRegistered={handleRegistered}
      />

      <PatientDetailDrawer
        patient={selectedPatient}
        resources={resources}
        onClose={() => setSelectedPatientId(null)}
        onMutated={refreshAll}
      />
    </div>
  );
}

export default App;
