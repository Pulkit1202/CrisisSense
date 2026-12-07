import { Flame, Plus, RotateCcw, ShieldAlert } from 'lucide-react';
import type { SseConnectionState } from '../hooks/useCrisisData';
import { BrandLogo } from './BrandLogo';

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
  const isPolling = sseState === 'polling';
  const isSynced = isLive || isPolling;
  const syncLabel = isLive ? 'Live Sync' : isPolling ? 'Auto Sync' : 'Syncing';
  const syncTitle = isLive
    ? 'Live SSE stream connected'
    : isPolling
      ? 'Background polling active (4s)'
      : 'Connecting live sync';

  return (
    <header className="sticky top-0 z-30 border-b border-[#E5E2DC] bg-[#FFFFFF]/95 backdrop-blur">
      <div className="border-b border-[#E5E2DC] bg-[#FBF6EC] px-4 sm:px-8 py-1.5">
        <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-2 font-medium text-[#B45309]">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            <span>Simulated Triage Data — Not for Clinical Use.</span>
          </span>
          <span className="hidden sm:inline text-[11px] text-[#5C6F75]">
            Advisory Decision Support · Human Supervision Required
          </span>
        </div>
      </div>

      <div className="px-4 sm:px-8 py-3.5">
        <div className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BrandLogo />
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E2DC] bg-[#F7F6F2] px-2.5 py-1 text-[11px] font-medium text-[#5C6F75]"
              title={syncTitle}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isSynced ? 'bg-[#0D7377]' : 'bg-[#B45309]'
                }`}
              />
              <span>{syncLabel}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenIntake}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D7377] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#0A5E61] transition-colors"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Register Patient</span>
            </button>

            <button
              type="button"
              disabled={simulatingSurge || resettingDemo}
              onClick={onSimulateSurge}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#B45309] hover:border-[#B45309]/40 hover:bg-[#FFFBEB] disabled:opacity-50 transition-colors"
            >
              <Flame className="h-3.5 w-3.5" />
              <span>{simulatingSurge ? 'Simulating...' : 'Simulate Surge'}</span>
            </button>

            <button
              type="button"
              disabled={resettingDemo || simulatingSurge}
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 py-2 text-xs font-medium text-[#5C6F75] hover:bg-[#F7F6F2] hover:text-[#0F292E] disabled:opacity-50 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{resettingDemo ? 'Resetting...' : 'Reset'}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
