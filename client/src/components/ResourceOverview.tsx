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
      className="rounded-2xl border border-[#E5E2DC] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(15,41,46,0.03)] space-y-4"
    >
      <div>
        <h2 className="font-display text-base font-semibold text-[#0F292E]">
          Hospital Resources
        </h2>
        <p className="text-xs text-[#5C6F75] mt-0.5">
          Simulated unit capacity and staffing availability.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-[#C2412D]/30 bg-[#FEF2F0] px-3 py-2 text-xs text-[#C2412D]">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {resources.map((resource) => {
          const used = resource.total - resource.available;
          const occupancyPct =
            resource.total > 0 ? Math.round((used / resource.total) * 100) : 0;
          const isCritical = resource.available <= 2 && resource.category !== 'staff';
          const isElevated = occupancyPct >= 75 && !isCritical;
          const busy = updatingId === resource.id;

          const barColor = isCritical
            ? 'bg-[#C2412D]'
            : isElevated
              ? 'bg-[#B45309]'
              : 'bg-[#0D7377]';

          return (
            <div key={resource.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#0F292E] truncate">
                    {resource.label}
                  </p>
                  <p className="text-[11px] text-[#5C6F75] truncate">
                    {resource.detail}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={busy || resource.available <= 0}
                    onClick={() => void adjustAvailability(resource, -1)}
                    aria-label={`Decrease available ${resource.label}`}
                    className="rounded-md border border-[#E5E2DC] bg-[#F7F6F2] p-1 text-[#5C6F75] hover:bg-[#E5E2DC]/60 hover:text-[#0F292E] disabled:opacity-35 transition-colors"
                  >
                    <Minus className="h-3 w-3" />
                  </button>

                  <span
                    className={`min-w-[46px] text-center font-mono text-xs font-semibold tabular-nums ${
                      isCritical ? 'text-[#C2412D]' : 'text-[#0F292E]'
                    }`}
                  >
                    {resource.available}/{resource.total}
                  </span>

                  <button
                    type="button"
                    disabled={busy || resource.available >= resource.total}
                    onClick={() => void adjustAvailability(resource, 1)}
                    aria-label={`Increase available ${resource.label}`}
                    className="rounded-md border border-[#E5E2DC] bg-[#F7F6F2] p-1 text-[#5C6F75] hover:bg-[#E5E2DC]/60 hover:text-[#0F292E] disabled:opacity-35 transition-colors"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="h-1.5 w-full rounded-full bg-[#F7F6F2] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${barColor}`}
                  style={{ width: `${occupancyPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
