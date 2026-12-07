import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { api } from '../api/client';
import type { HospitalResource } from '../types/dashboard';

interface ResourceOverviewProps {
  resources: HospitalResource[];
  onMutated: () => Promise<void>;
}

export function ResourceOverview({ resources, onMutated }: ResourceOverviewProps) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function adjustAvailability(resource: HospitalResource, delta: number) {
    const nextAvailable = resource.available + delta;
    if (nextAvailable < 0 || nextAvailable > resource.total) return;

    setUpdatingId(resource.id);
    setError(null);
    try {
      await api.updateResource(resource.id, nextAvailable);
      await onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update resource.');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <section
      aria-label="Hospital Resources"
      className="rounded-xl border border-slate-800/80 bg-[#0f1623] p-5 space-y-4"
    >
      <div>
        <h2 className="text-sm font-semibold text-white">Hospital Resources</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Simulated unit capacity and staffing availability.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/35 bg-rose-950/35 px-3 py-2 text-xs text-rose-200">
          {error}
        </div>
      )}

      <div className="space-y-3.5">
        {resources.map((resource) => {
          const used = resource.total - resource.available;
          const occupancyPct =
            resource.total > 0 ? Math.round((used / resource.total) * 100) : 0;
          const isCritical = resource.available <= 2 && resource.category !== 'staff';
          const isElevated = occupancyPct >= 75 && !isCritical;
          const busy = updatingId === resource.id;

          const barColor = isCritical
            ? 'bg-rose-500'
            : isElevated
              ? 'bg-amber-400'
              : 'bg-cyan-400';

          return (
            <div key={resource.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-200 truncate">
                    {resource.label}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">{resource.detail}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={busy || resource.available <= 0}
                    onClick={() => void adjustAvailability(resource, -1)}
                    aria-label={`Decrease available ${resource.label}`}
                    className="rounded-md border border-slate-800 bg-slate-900 p-1 text-slate-300 hover:bg-slate-800 disabled:opacity-35"
                  >
                    <Minus className="h-3 w-3" />
                  </button>

                  <span
                    className={`min-w-[46px] text-center font-mono text-xs font-semibold tabular-nums ${
                      isCritical ? 'text-rose-300' : 'text-slate-200'
                    }`}
                  >
                    {resource.available}/{resource.total}
                  </span>

                  <button
                    type="button"
                    disabled={busy || resource.available >= resource.total}
                    onClick={() => void adjustAvailability(resource, 1)}
                    aria-label={`Increase available ${resource.label}`}
                    className="rounded-md border border-slate-800 bg-slate-900 p-1 text-slate-300 hover:bg-slate-800 disabled:opacity-35"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
                <div className={`h-full ${barColor}`} style={{ width: `${occupancyPct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
