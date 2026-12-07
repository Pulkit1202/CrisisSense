import { Activity, Flame, Plus, RotateCcw, ShieldAlert } from 'lucide-react';
import type { SseConnectionState } from '../hooks/useCrisisData';

interface CommandHeaderProps {
  sseState: SseConnectionState;
  resettingDemo: boolean;
  simulatingSurge: boolean;
  onOpenIntake: () => void;
  onSimulateSurge: () => void;
  onResetDemo: () => void;
}

export function CommandHeader({
  sseState,
  resettingDemo,
  simulatingSurge,
  onOpenIntake,
  onSimulateSurge,
  onResetDemo
}: CommandHeaderProps) {
  const isLive = sseState === 'connected';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0b111d]/95 backdrop-blur">
      <div className="border-b border-amber-500/20 bg-amber-500/10 px-4 sm:px-6 py-1.5">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-2 font-medium text-amber-200">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span>Simulated Triage Data — Not for Clinical Use.</span>
          </span>
          <span className="hidden sm:inline text-[11px] text-amber-200/80">
            Advisory Decision Support · Human Clinical Supervision Required
          </span>
        </div>
      </div>

      <div className="px-4 sm:px-6 py-3">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
                  CrisisSense
                </h1>
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300"
                  title={isLive ? 'Live SSE stream connected' : 'Reconnecting SSE stream'}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isLive ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                  <span className="text-[11px] text-slate-400">
                    {isLive ? 'Live' : 'Syncing'}
                  </span>
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Emergency Triage Command Center
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenIntake}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 transition-colors"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Register Patient</span>
            </button>

            <button
              type="button"
              disabled={simulatingSurge || resettingDemo}
              onClick={onSimulateSurge}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs font-medium text-orange-200 hover:border-orange-500/40 hover:bg-slate-800 disabled:opacity-50 transition-colors"
            >
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              <span>{simulatingSurge ? 'Simulating...' : 'Simulate Surge'}</span>
            </button>

            <button
              type="button"
              disabled={resettingDemo || simulatingSurge}
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-50 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
              <span>{resettingDemo ? 'Resetting...' : 'Reset'}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
