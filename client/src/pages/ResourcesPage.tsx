import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { api } from '../api/client';
import { ESI_META } from '../constants/esi';
import type { HospitalResource, TriagePatient } from '../types/dashboard';

interface ResourcesPageProps {
  resources: HospitalResource[];
  patients: TriagePatient[];
  onMutated: () => Promise<void>;
  onSelectPatient: (patient: TriagePatient) => void;
}

export function ResourcesPage({
  resources,
  patients,
  onMutated,
  onSelectPatient
}: ResourcesPageProps) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pendingPatients = patients.filter((p) => p.status !== 'In Treatment');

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
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      <section className="xl:col-span-7 rounded-lg border border-slate-800 bg-slate-900 p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-white">
            Hospital Resource Management
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Adjust simulated unit availability or coordinate bed turnovers across emergency care pools.
          </p>
        </div>

        {error && (
          <div className="rounded-md border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs text-red-200">
            {error}
          </div>
        )}

        <div className="space-y-3">
          {resources.map((resource) => {
            const used = resource.total - resource.available;
            const occupancyPct =
              resource.total > 0 ? Math.round((used / resource.total) * 100) : 0;
            const busy = updatingId === resource.id;

            return (
              <article
                key={resource.id}
                className="rounded-lg border border-slate-800 bg-slate-950/75 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-white">{resource.label}</h3>
                    <p className="text-xs text-slate-400">{resource.detail}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy || resource.available <= 0}
                      onClick={() => adjustAvailability(resource, -1)}
                      aria-label={`Decrease available ${resource.label}`}
                      className="rounded-md border border-slate-700 bg-slate-900 p-1.5 text-slate-200 hover:bg-slate-800 disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>

                    <span className="min-w-[115px] text-center font-mono text-xs font-semibold text-cyan-200">
                      {resource.available}/{resource.total} {resource.unitLabel}
                    </span>

                    <button
                      type="button"
                      disabled={busy || resource.available >= resource.total}
                      onClick={() => adjustAvailability(resource, 1)}
                      aria-label={`Increase available ${resource.label}`}
                      className="rounded-md border border-slate-700 bg-slate-900 p-1.5 text-slate-200 hover:bg-slate-800 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                  <div
                    className={`h-full ${
                      resource.available <= 2 && resource.category !== 'staff'
                        ? 'bg-red-500'
                        : occupancyPct >= 75
                          ? 'bg-amber-400'
                          : 'bg-cyan-400'
                    }`}
                    style={{ width: `${occupancyPct}%` }}
                  />
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="xl:col-span-5 rounded-lg border border-slate-800 bg-slate-900 p-4 sm:p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Awaiting Bed / Bay Assignment ({pendingPatients.length})
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Select any waiting or pending-bed synthetic case to assign an open treatment resource.
          </p>
        </div>

        {pendingPatients.length === 0 ? (
          <p className="text-xs text-slate-400">All active synthetic patients are assigned.</p>
        ) : (
          <div className="space-y-2.5">
            {pendingPatients.map((patient) => (
              <div
                key={patient.id}
                className="rounded-md border border-slate-800 bg-slate-950/70 p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                        ESI_META[patient.esiLevel].badgeClass
                      }`}
                    >
                      {ESI_META[patient.esiLevel].shortLabel}
                    </span>
                    <span className="text-xs font-semibold text-white truncate">
                      {patient.name}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {patient.mrn}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 truncate mt-1">
                    {patient.chiefComplaint}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPatient(patient)}
                  className="shrink-0 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25"
                >
                  Assign Bay
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
