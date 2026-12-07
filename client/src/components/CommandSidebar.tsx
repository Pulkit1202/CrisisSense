import {
  Activity,
  BedDouble,
  BellRing,
  ClipboardPlus,
  LayoutDashboard,
  ListOrdered,
  ShieldCheck,
  X
} from 'lucide-react';
import type { SseConnectionState } from '../hooks/useCrisisData';
import type { NavSectionId } from '../types/dashboard';

interface CommandSidebarProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  unacknowledgedCount: number;
  sseState: SseConnectionState;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: NavSectionId;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Command Dashboard', icon: LayoutDashboard },
  { id: 'intake', label: 'Patient Intake', icon: ClipboardPlus },
  { id: 'queue', label: 'Triage Queue', icon: ListOrdered },
  { id: 'resources', label: 'Hospital Resources', icon: BedDouble },
  { id: 'alerts', label: 'Emergency Alerts', icon: BellRing }
];

export function CommandSidebar({
  activeSection,
  onSelectSection,
  unacknowledgedCount,
  sseState,
  mobileOpen,
  onCloseMobile
}: CommandSidebarProps) {
  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-slate-900 border-r border-slate-800 w-64 shrink-0">
      <div>
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-cyan-500/15 border border-cyan-500/40 text-cyan-300">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-white">CrisisSense</p>
              <p className="text-[11px] font-medium text-slate-400">ED Ops Command</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="p-3 space-y-1" aria-label="Command Center Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/30'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${isActive ? 'text-cyan-300' : 'text-slate-400'}`}
                  />
                  <span>{item.label}</span>
                </span>

                {item.id === 'alerts' && unacknowledgedCount > 0 ? (
                  <span className="inline-flex items-center justify-center rounded-full bg-red-500/20 border border-red-500/40 px-2 py-0.5 text-[11px] font-semibold text-red-200">
                    {unacknowledgedCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-800 space-y-3">
        <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Clinician-in-the-Loop</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            Priority rationales are illustrative indicators only. Final triage acuity requires human clinical sign-off.
          </p>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
          <span>
            SSE:{' '}
            <strong
              className={
                sseState === 'connected' ? 'text-emerald-300' : 'text-amber-300'
              }
            >
              {sseState === 'connected' ? 'Live' : 'Reconnecting'}
            </strong>
          </span>
          <span>Phase 5</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/80"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 flex h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
