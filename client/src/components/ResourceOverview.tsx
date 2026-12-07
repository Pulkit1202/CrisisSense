import { Activity, BedDouble, HeartPulse, Shield, Users } from 'lucide-react';
import type { HospitalResource, ResourceCategory } from '../types/dashboard';

interface ResourceOverviewProps {
  resources: HospitalResource[];
}

const CATEGORY_ICON: Record<ResourceCategory, typeof BedDouble> = {
  ed_beds: BedDouble,
  icu_beds: HeartPulse,
  ventilators: Activity,
  trauma_bays: Shield,
  staff: Users
};

export function ResourceOverview({ resources }: ResourceOverviewProps) {
  return (
    <section
      aria-label="Hospital Resource Overview"
      className="rounded-lg border border-slate-800 bg-slate-900 p-4 sm:p-5"
    >
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-white">Hospital Resource Overview</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Simulated unit capacity and staffing availability across critical care areas.
        </p>
      </div>

      <div className="space-y-3.5">
        {resources.map((resource) => {
          const Icon = CATEGORY_ICON[resource.category];
          const used = resource.total - resource.available;
          const occupancyPct =
            resource.total > 0 ? Math.round((used / resource.total) * 100) : 0;

          const isCritical = resource.available <= 2 && resource.category !== 'staff';
          const isElevated = occupancyPct >= 75 && !isCritical;

          const barColor = isCritical
            ? 'bg-red-500'
            : isElevated
              ? 'bg-amber-400'
              : 'bg-cyan-400';

          const statusPill = isCritical
            ? 'border-red-500/40 bg-red-500/15 text-red-200'
            : isElevated
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
              : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300';

          return (
            <div
              key={resource.id}
              className="rounded-md border border-slate-800 bg-slate-950/75 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className="h-4 w-4 text-slate-400 shrink-0" />
                  <span className="text-xs font-semibold text-slate-100 truncate">
                    {resource.label}
                  </span>
                </div>

                <span
                  className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold tabular-nums shrink-0 ${statusPill}`}
                >
                  {resource.available}/{resource.total} {resource.unitLabel}
                </span>
              </div>

              <div className="mt-2.5 h-2 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                <div
                  className={`h-full ${barColor}`}
                  style={{ width: `${occupancyPct}%` }}
                />
              </div>

              <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                <span>{resource.detail}</span>
                <span className="font-mono">{occupancyPct}% utilized</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
