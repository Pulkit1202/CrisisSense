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
    <div className="min-h-screen bg-[#F7F6F2] text-[#0F292E] flex flex-col">
      <CommandHeader
        sseState={sseState}
        resettingDemo={resettingDemo}
        simulatingSurge={simulatingSurge}
        onOpenIntake={() => setIntakeOpen(true)}
        onSimulateSurge={() => void handleSimulateSurge()}
        onResetDemo={() => void handleResetDemo()}
      />

      <main className="flex-1 px-4 sm:px-8 py-6 max-w-[1400px] w-full mx-auto space-y-6">
        {(error || actionError) && (
          <div
            role="alert"
            className="rounded-xl border border-[#C2412D]/30 bg-[#FEF2F0] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#C2412D]"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span className="font-medium">{actionError ?? error}</span>
            </div>
            <button
              type="button"
              onClick={() => void refreshAll()}
              className="rounded-lg border border-[#C2412D]/30 bg-[#FFFFFF] px-3 py-1 font-medium text-[#C2412D] hover:bg-[#FEF2F0]"
            >
              Retry Sync
            </button>
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-[#E5E2DC] bg-[#FFFFFF] p-12 text-center text-sm text-[#5C6F75]">
            Synchronising live emergency command center...
          </div>
        ) : (
          <>
            <KpiCards patients={patients} resources={resources} />

            <AlertBanner
              alerts={alerts}
              onAcknowledge={(id) => void handleAcknowledgeAlert(id)}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8">
                <TriageQueuePanel
                  patients={patients}
                  selectedEsi={selectedEsi}
                  onSelectEsi={setSelectedEsi}
                  onSelectPatient={(patient) => setSelectedPatientId(patient.id)}
                />
              </div>

              <div className="lg:col-span-4 space-y-6">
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
