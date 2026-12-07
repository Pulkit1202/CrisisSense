import { ChevronRight, Search } from 'lucide-react';
import { useState } from 'react';
import { ESI_META } from '../constants/esi';
import type { EsiLevel, TriagePatient } from '../types/dashboard';

interface TriageQueuePanelProps {
  patients: TriagePatient[];
  selectedEsi: EsiLevel | 'all';
  onSelectEsi: (level: EsiLevel | 'all') => void;
  onSelectPatient: (patient: TriagePatient) => void;
}

type SortMode = 'priority' | 'wait' | 'spo2';

const ESI_TIERS: EsiLevel[] = [1, 2, 3, 4, 5];

export function TriageQueuePanel({
  patients,
  selectedEsi,
  onSelectEsi,
  onSelectPatient
}: TriageQueuePanelProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('priority');

  const query = searchTerm.trim().toLowerCase();

  const filtered = [...patients]
    .filter((patient) => (selectedEsi === 'all' ? true : patient.esiLevel === selectedEsi))
    .filter((patient) => {
      if (!query) return true;
      return (
        patient.mrn.toLowerCase().includes(query) ||
        patient.name.toLowerCase().includes(query) ||
        patient.chiefComplaint.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      if (sortMode === 'wait') return b.waitMinutes - a.waitMinutes;
      if (sortMode === 'spo2') return a.vitals.spo2 - b.vitals.spo2;
      if (a.esiLevel !== b.esiLevel) return a.esiLevel - b.esiLevel;
      if (a.priorityScore !== b.priorityScore) return b.priorityScore - a.priorityScore;
      return b.waitMinutes - a.waitMinutes;
    });

  return (
    <section
      aria-label="Prioritised Triage Queue"
      className="rounded-xl border border-slate-800/80 bg-[#0f1623] overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-800/80 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-white">Prioritised Triage Queue</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Illustrative priority order — click any case to review rationale, assign a bay, or override.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400">
            {filtered.length}/{patients.length} active
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectEsi('all')}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedEsi === 'all'
                  ? 'border-cyan-500/45 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
              }`}
            >
              All ({patients.length})
            </button>

            {ESI_TIERS.map((tier) => {
              const count = patients.filter((p) => p.esiLevel === tier).length;
              const active = selectedEsi === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => onSelectEsi(active ? 'all' : tier)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-cyan-500/45 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {ESI_META[tier].shortLabel} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <label className="relative flex-1 sm:w-52">
              <Search className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search SIM-ID, name..."
                className="w-full rounded-lg border border-slate-800 bg-slate-950/90 pl-8 pr-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:border-cyan-500/60 focus:outline-none"
              />
            </label>

            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label="Sort triage queue"
              className="rounded-lg border border-slate-800 bg-slate-950/90 px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-500/60 focus:outline-none"
            >
              <option value="priority">Sort: Priority</option>
              <option value="wait">Sort: Wait Time</option>
              <option value="spo2">Sort: Lowest SpO2</option>
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-slate-400">
          No synthetic cases match the current filter.
        </div>
      ) : (
        <div className="divide-y divide-slate-800/70">
          {filtered.map((patient, index) => {
            const esi = ESI_META[patient.esiLevel];
            const lowSpo2 = patient.vitals.spo2 < 92;
            const lowBp = patient.vitals.bpSystolic < 95;
            const highHr = patient.vitals.hr >= 115;

            return (
              <button
                key={patient.id}
                type="button"
                onClick={() => onSelectPatient(patient)}
                className="w-full text-left px-5 py-3.5 hover:bg-slate-800/30 transition-colors flex items-center justify-between gap-4 group"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-slate-500 w-5">
                      #{index + 1}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${esi.badgeClass}`}
                    >
                      {esi.shortLabel}
                    </span>
                    <span className="text-sm font-semibold text-white group-hover:text-cyan-200 transition-colors">
                      {patient.name}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      {patient.mrn}
                    </span>
                    <span className="text-xs text-slate-500">
                      {patient.age}y {patient.sex} · {patient.arrivalMode}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        patient.status === 'In Treatment'
                          ? 'bg-emerald-500/10 text-emerald-300'
                          : patient.status === 'Pending Bed'
                            ? 'bg-rose-500/15 text-rose-300'
                            : 'bg-slate-800/80 text-slate-300'
                      }`}
                    >
                      {patient.assignedLocation
                        ? `${patient.status} · ${patient.assignedLocation}`
                        : patient.status}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-300 truncate">
                    {patient.chiefComplaint}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-slate-400">
                    <span className={highHr ? 'text-orange-300 font-medium' : ''}>
                      HR {patient.vitals.hr}
                    </span>
                    <span className={lowBp ? 'text-rose-300 font-medium' : ''}>
                      BP {patient.vitals.bpSystolic}/{patient.vitals.bpDiastolic}
                    </span>
                    <span className={lowSpo2 ? 'text-rose-300 font-medium' : ''}>
                      SpO2 {patient.vitals.spo2}%
                    </span>
                    <span>RR {patient.vitals.respRate}</span>
                    <span>Wait {patient.waitMinutes}m</span>
                    {patient.overrideReason && (
                      <span className="font-sans text-amber-300">· Clinician override</span>
                    )}
                  </div>
                </div>

                <ChevronRight className="h-4 w-4 text-slate-600 group-hover:text-cyan-300 shrink-0 transition-colors" />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
