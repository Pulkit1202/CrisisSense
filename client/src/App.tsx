import { AlertCircle } from 'lucide-react';
import { useState } from 'react';
import { api } from './api/client';
import { AcuityDistribution } from './components/AcuityDistribution';
import { ActivityLog } from './components/ActivityLog';
import { AlertBanner } from './components/AlertBanner';
import { CommandHeader } from './components/CommandHeader';
import { CommandSidebar } from './components/CommandSidebar';
import { KpiCards } from './components/KpiCards';
import { PatientDetailDrawer } from './components/PatientDetailDrawer';
import { ResourceOverview } from './components/ResourceOverview';
import { TriageQueuePreview } from './components/TriageQueuePreview';
import { useCrisisData } from './hooks/useCrisisData';
import { AlertsPage } from './pages/AlertsPage';
import { IntakePage } from './pages/IntakePage';
import { ResourcesPage } from './pages/ResourcesPage';
import { TriageQueuePage } from './pages/TriageQueuePage';
import type { EsiLevel, NavSectionId, TriagePatient } from './types/dashboard';

export function App() {
  const [activeSection, setActiveSection] = useState<NavSectionId>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedEsi, setSelectedEsi] = useState<EsiLevel | 'all'>('all');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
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

  const unacknowledgedCount = alerts.filter((alert) => !alert.acknowledged).length;
  const selectedPatient =
    patients.find((patient) => patient.id === selectedPatientId) ?? null;

  function handleSelectPatient(patient: TriagePatient) {
    setSelectedPatientId(patient.id);
  }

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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <CommandSidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        unacknowledgedCount={unacknowledgedCount}
        sseState={sseState}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <CommandHeader
          onOpenMobileNav={() => setMobileNavOpen(true)}
          activeUnitLabel="Metro General ED · Sector A"
          sseState={sseState}
          resettingDemo={resettingDemo}
          simulatingSurge={simulatingSurge}
          onResetDemo={handleResetDemo}
          onSimulateSurge={handleSimulateSurge}
        />

        <main className="flex-1 p-4 sm:p-6 space-y-5 max-w-[1600px] w-full mx-auto">
          {(error || actionError) && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/45 bg-red-950/45 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-red-200"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
                <span>{actionError ?? error}</span>
              </div>
              <button
                type="button"
                onClick={() => void refreshAll()}
                className="rounded border border-red-400/40 bg-red-500/15 px-2.5 py-1 font-medium text-red-100 hover:bg-red-500/25"
              >
                Retry Sync
              </button>
            </div>
          )}

          {loading ? (
            <div className="rounded-lg border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">
              Synchronising live emergency command center state...
            </div>
          ) : (
            <>
              <AlertBanner
                alerts={alerts}
                onAcknowledge={(id) => void handleAcknowledgeAlert(id)}
                onResetAlerts={() => void handleResetDemo()}
              />

              {activeSection === 'dashboard' && (
                <>
                  <KpiCards patients={patients} resources={resources} />

                  <AcuityDistribution
                    patients={patients}
                    selectedEsi={selectedEsi}
                    onSelectEsi={setSelectedEsi}
                  />

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                    <div className="xl:col-span-8">
                      <TriageQueuePreview
                        patients={patients}
                        selectedEsi={selectedEsi}
                        onClearFilter={() => setSelectedEsi('all')}
                        onSelectPatient={handleSelectPatient}
                      />
                    </div>

                    <div className="xl:col-span-4 space-y-5">
                      <ResourceOverview resources={resources} />
                      <ActivityLog entries={activityLog} />
                    </div>
                  </div>
                </>
              )}

              {activeSection === 'intake' && (
                <IntakePage
                  onRegistered={refreshAll}
                  onSelectPatient={handleSelectPatient}
                  onGoToQueue={() => setActiveSection('queue')}
                />
              )}

              {activeSection === 'queue' && (
                <TriageQueuePage
                  patients={patients}
                  selectedEsi={selectedEsi}
                  onSelectEsi={setSelectedEsi}
                  onSelectPatient={handleSelectPatient}
                />
              )}

              {activeSection === 'resources' && (
                <ResourcesPage
                  resources={resources}
                  patients={patients}
                  onMutated={refreshAll}
                  onSelectPatient={handleSelectPatient}
                />
              )}

              {activeSection === 'alerts' && (
                <AlertsPage alerts={alerts} onMutated={refreshAll} />
              )}
            </>
          )}
        </main>
      </div>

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
