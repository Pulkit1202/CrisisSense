import { Building2, Clock, Menu, ShieldAlert, UserCheck } from 'lucide-react';

interface CommandHeaderProps {
  onOpenMobileNav: () => void;
  activeUnitLabel: string;
}

export function CommandHeader({ onOpenMobileNav, activeUnitLabel }: CommandHeaderProps) {
  return (
    <header className="border-b border-slate-800 bg-slate-900/95">
      <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
          <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0" />
          <span>Simulated Triage Data — Not for Clinical Use.</span>
        </div>
        <span className="text-[11px] text-amber-300/90">
          Advisory Decision Support · Human Clinical Supervision Required
        </span>
      </div>

      <div className="px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="lg:hidden rounded-md border border-slate-700 bg-slate-800 p-2 text-slate-200 hover:bg-slate-700"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                Hospital Emergency Command Dashboard
              </h1>
              <span className="hidden sm:inline-flex items-center rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-medium text-cyan-300">
                Live Preview (Synthetic)
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Real-time overview of intake demand, priority queue, bed capacity, and critical alerts.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-slate-300">
            <Building2 className="h-3.5 w-3.5 text-cyan-400" />
            <span>{activeUnitLabel}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-slate-300">
            <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>Charge Clinician</span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-slate-400 font-mono">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <span>SHIFT 14:00–22:00</span>
          </div>
        </div>
      </div>
    </header>
  );
}
