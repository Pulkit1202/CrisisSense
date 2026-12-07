import { Ambulance, Info, Plane, Stethoscope, UserRound } from 'lucide-react';
import { ESI_META } from '../constants/esi';
import type { ArrivalMode, EsiLevel, TriagePatient } from '../types/dashboard';

interface TriageQueuePreviewProps {
  patients: TriagePatient[];
  selectedEsi: EsiLevel | 'all';
  onClearFilter: () => void;
  onSelectPatient?: (patient: TriagePatient) => void;
}

function ArrivalBadge({ mode }: { mode: ArrivalMode }) {
  const Icon =
    mode === 'Ambulance'
      ? Ambulance
      : mode === 'Air Ambulance'
        ? Plane
        : mode === 'Transfer'
          ? Stethoscope
          : UserRound;

  return (
    <span className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-[11px] text-slate-300">
      <Icon className="h-3 w-3 text-slate-400" />
      <span>{mode}</span>
    </span>
  );
}

export function TriageQueuePreview({
  patients,
  selectedEsi,
  onClearFilter,
  onSelectPatient
}: TriageQueuePreviewProps) {
  const sorted = [...patients]
    .filter((patient) => (selectedEsi === 'all' ? true : patient.esiLevel === selectedEsi))
    .sort((a, b) => {
      if (a.esiLevel !== b.esiLevel) return a.esiLevel - b.esiLevel;
      if (a.priorityScore !== b.priorityScore) return b.priorityScore - a.priorityScore;
      return b.waitMinutes - a.waitMinutes;
    });

  return (
    <section
      aria-label="Prioritised Triage Queue Preview"
      className="rounded-lg border border-slate-800 bg-slate-900 overflow-hidden"
    >
      <div className="px-4 sm:px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-white">
              Prioritised Triage Queue Preview
            </h2>
            {selectedEsi !== 'all' && (
              <span className="inline-flex items-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-medium text-cyan-200">
                Filtered: {ESI_META[selectedEsi].shortLabel}
                <button
                  type="button"
                  onClick={onClearFilter}
                  className="underline hover:text-white ml-1"
                >
                  Clear
                </button>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Ordered by illustrative acuity tier and composite vital-sign priority (advisory only; clinician sign-off required).
          </p>
        </div>

        <span className="text-xs font-mono text-slate-400">
          Showing {sorted.length} of {patients.length} synthetic cases
        </span>
      </div>

      {sorted.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-400">
          No simulated patients match this acuity filter.
        </div>
      ) : (
        <div className="divide-y divide-slate-800">
          {sorted.map((patient, index) => {
            const esi = ESI_META[patient.esiLevel];
            const lowSpo2 = patient.vitals.spo2 < 92;
            const highHr = patient.vitals.hr >= 115;
            const lowBp = patient.vitals.bpSystolic < 95;

            return (
              <article
                key={patient.id}
                className="p-4 sm:px-5 hover:bg-slate-800/35 transition-colors"
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-slate-400">
                        #{index + 1}
                      </span>
                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${esi.badgeClass}`}
                      >
                        {esi.shortLabel}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        {patient.name}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        {patient.mrn} · {patient.age}y {patient.sex}
                      </span>
                      <ArrivalBadge mode={patient.arrivalMode} />
                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${
                          patient.status === 'In Treatment'
                            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                            : patient.status === 'Pending Bed'
                              ? 'border-red-500/40 bg-red-500/15 text-red-200'
                              : 'border-slate-700 bg-slate-950 text-slate-300'
                        }`}
                      >
                        {patient.assignedLocation
                          ? `${patient.status} · ${patient.assignedLocation}`
                          : patient.status}
                      </span>
                    </div>

                    <p className="text-sm text-slate-100">{patient.chiefComplaint}</p>

                    <div className="flex items-start gap-2 rounded-md border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-slate-300">
                      <Info className="h-3.5 w-3.5 text-cyan-400 shrink-0 mt-0.5" />
                      <span>{patient.priorityRationale}</span>
                    </div>
                  </div>

                  <div className="lg:w-72 shrink-0 flex flex-col gap-2">
                    <div className="grid grid-cols-3 gap-1.5 rounded-md border border-slate-800 bg-slate-950 p-2 text-xs font-mono">
                      <div>
                        <span className="block text-[10px] text-slate-500">HR</span>
                        <span className={highHr ? 'text-orange-300 font-semibold' : 'text-slate-200'}>
                          {patient.vitals.hr} bpm
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500">BP</span>
                        <span className={lowBp ? 'text-red-300 font-semibold' : 'text-slate-200'}>
                          {patient.vitals.bpSystolic}/{patient.vitals.bpDiastolic}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500">SpO2</span>
                        <span className={lowSpo2 ? 'text-red-300 font-semibold' : 'text-slate-200'}>
                          {patient.vitals.spo2}%
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500">RR</span>
                        <span className="text-slate-200">{patient.vitals.respRate}/min</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500">TEMP</span>
                        <span className="text-slate-200">{patient.vitals.tempC.toFixed(1)} C</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500">WAIT</span>
                        <span className="text-slate-200">{patient.waitMinutes}m</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                      <span>Illustrative Priority Index</span>
                      <span className="font-mono font-semibold text-cyan-300">
                        {patient.priorityScore}/100
                      </span>
                    </div>

                    {onSelectPatient && (
                      <button
                        type="button"
                        onClick={() => onSelectPatient(patient)}
                        className="rounded-md border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20"
                      >
                        Review / Assign Bay
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
