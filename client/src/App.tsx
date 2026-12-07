import { Info } from 'lucide-react';
import { useState } from 'react';
import { AcuityDistribution } from './components/AcuityDistribution';
import { ActivityLog } from './components/ActivityLog';
import { AlertBanner } from './components/AlertBanner';
import { CommandHeader } from './components/CommandHeader';
import { CommandSidebar } from './components/CommandSidebar';
import { KpiCards } from './components/KpiCards';
import { ResourceOverview } from './components/ResourceOverview';
import { TriageQueuePreview } from './components/TriageQueuePreview';
import {
  MOCK_ACTIVITY_LOG,
  MOCK_ALERTS,
  MOCK_PATIENTS,
  MOCK_RESOURCES
} from './data/mockCommandData';
import type {
  ActivityLogEntry,
  EmergencyAlert,
  EsiLevel,
  NavSectionId
} from './types/dashboard';

const PLANNED_SECTION_NOTES: Record<Exclude<NavSectionId, 'dashboard'>, string> = {
  intake: 'Patient Registration & Intake workflow is scheduled for Phase 3.',
  queue: 'Full Emergency Triage Queue management & clinician overrides are scheduled for Phase 4.',
  resources: 'Interactive Hospital Resource Allocation is scheduled for Phase 5.',
  alerts: 'Live Emergency Alert Rules & real-time event feed are scheduled for Phase 6.'
};

export function App() {
  const [activeSection, setActiveSection] = useState<NavSectionId>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedEsi, setSelectedEsi] = useState<EsiLevel | 'all'>('all');
  const [alerts, setAlerts] = useState<EmergencyAlert[]>(MOCK_ALERTS);
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>(MOCK_ACTIVITY_LOG);

  const unacknowledgedCount = alerts.filter((alert) => !alert.acknowledged).length;

  function handleAcknowledgeAlert(alertId: string) {
    const target = alerts.find((a) => a.id === alertId);
    if (!target || target.acknowledged) return;

    setAlerts((prev) =>
      prev.map((alert) =>
        alert.id === alertId ? { ...alert, acknowledged: true } : alert
      )
    );

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');

    setActivityLog((prev) => [
      {
        id: `log-ack-${Date.now()}`,
        timestamp: `${hh}:${mm}`,
        actor: 'Charge Clinician (Demo)',
        action: `Acknowledged alert: ${target.title}`,
        category: 'alert'
      },
      ...prev
    ]);
  }

  function handleResetAlerts() {
    setAlerts(MOCK_ALERTS);
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <CommandSidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        unacknowledgedCount={unacknowledgedCount}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <CommandHeader
          onOpenMobileNav={() => setMobileNavOpen(true)}
          activeUnitLabel="Metro General ED · Sector A"
        />

        <main className="flex-1 p-4 sm:p-6 space-y-5 max-w-[1600px] w-full mx-auto">
          {activeSection !== 'dashboard' && (
            <div className="rounded-lg border border-cyan-500/35 bg-cyan-950/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-cyan-100">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-cyan-300 shrink-0" />
                <span>
                  <strong>Phase 2 Scope:</strong> {PLANNED_SECTION_NOTES[activeSection]} Displaying the Command Dashboard preview below.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection('dashboard')}
                className="rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 font-medium text-cyan-200 hover:bg-cyan-500/25"
              >
                Return to Command Dashboard
              </button>
            </div>
          )}

          <AlertBanner
            alerts={alerts}
            onAcknowledge={handleAcknowledgeAlert}
            onResetAlerts={handleResetAlerts}
          />

          <KpiCards patients={MOCK_PATIENTS} resources={MOCK_RESOURCES} />

          <AcuityDistribution
            patients={MOCK_PATIENTS}
            selectedEsi={selectedEsi}
            onSelectEsi={setSelectedEsi}
          />

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-8">
              <TriageQueuePreview
                patients={MOCK_PATIENTS}
                selectedEsi={selectedEsi}
                onClearFilter={() => setSelectedEsi('all')}
              />
            </div>

            <div className="xl:col-span-4 space-y-5">
              <ResourceOverview resources={MOCK_RESOURCES} />
              <ActivityLog entries={activityLog} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
