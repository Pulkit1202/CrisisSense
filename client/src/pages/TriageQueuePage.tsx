import { Search, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { ESI_META } from '../constants/esi';
import type { EsiLevel, PatientStatus, TriagePatient } from '../types/dashboard';

interface TriageQueuePageProps {
  patients: TriagePatient[];
  selectedEsi: EsiLevel | 'all';
  onSelectEsi: (level: EsiLevel | 'all') => void;
  onSelectPatient: (patient: TriagePatient) => void;
}

type SortMode = 'priority' | 'wait' | 'spo2';
type StatusFilter = 'all' | PatientStatus;

const ESI_TIERS: EsiLevel[] = [1, 2, 3, 4, 5];

export function TriageQueuePage({
  patients,
  selectedEsi,
  onSelectEsi,
  onSelectPatient
}: TriageQueuePageProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('priority');

  const query = searchTerm.trim().toLowerCase();

  const filtered = [...patients]
    .filter((patient) => (selectedEsi === 'all' ? true : patient.esiLevel === selectedEsi))
    .filter((patient) => (statusFilter === 'all' ? true : patient.status === statusFilter))
    .filter((patient) => {
      if (!query) return true;
      return (
        patient.mrn.toLowerCase().includes(query) ||
        patient.name.toLowerCase().includes(query) ||
        patient.chiefComplaint.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      if (sortMode === 'wait') {
        return b.waitMinutes - a.waitMinutes;
      }
      if (sortMode === 'spo2') {
        return a.vitals.spo2 - b.vitals.spo2;
      }
      if (a.esiLevel !== b.esiLevel) return a.esiLevel - b.esiLevel;
      if (a.priorityScore !== b.priorityScore) return b.priorityScore - a.priorityScore;
      return b.waitMinutes - a.waitMinutes;
    });

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-slate-800 bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">Emergency Triage Queue</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Illustrative prototype ranking with clinician override and bay assignment controls (human supervision required).
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400">
            {filtered.length} of {patients.length} active synthetic cases
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectEsi('all')}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
              selectedEsi === 'all'
                ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
            }`}
          >
            All ESI ({patients.length})
          </button>

          {ESI_TIERS.map((tier) => {
            const count = patients.filter((p) => p.esiLevel === tier).length;
            const active = selectedEsi === tier;
            return (
              <button
                key={tier}
                type="button"
                onClick={() => onSelectEsi(active ? 'all' : tier)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                  active
                    ? 'border-cyan-500/50 bg-cyan-500/20 text-cyan-100'
                    : 'border-slate-800 bg-slate-950 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {ESI_META[tier].shortLabel} ({count})
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="relative block text-xs">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search MRN (SIM-XXXX), name, or complaint"
              className="w-full rounded-md border border-slate-700 bg-slate-950 pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </label>

          <label className="flex items-center gap-2 text-xs">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              aria-label="Filter by patient status"
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            >
              <option value="all">Status: All Active</option>
              <option value="Pending Bed">Status: Pending Bed</option>
              <option value="Waiting">Status: Waiting</option>
              <option value="In Treatment">Status: In Treatment</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 shrink-0">Sort:</span>
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label="Sort triage queue"
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            >
              <option value="priority">Priority (ESI + Index)</option>
              <option value="wait">Longest Wait Time</option>
              <option value="spo2">Lowest SpO2 First</option>
            </select>
          </label>
        </div>
      </section>

      <section className="rounded-lg border border-slate-800 bg-slate-900 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No synthetic patients match the active filters.
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {filtered.map((patient, index) => {
              const esi = ESI_META[patient.esiLevel];
              return (
                <article
                  key={patient.id}
                  className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-800/35"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-slate-400">#{index + 1}</span>
                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${esi.badgeClass}`}
                      >
                        {esi.shortLabel}
                      </span>
                      <span className="text-sm font-semibold text-white">{patient.name}</span>
                      <span className="text-xs font-mono text-slate-400">
                        {patient.mrn} · {patient.age}y {patient.sex} · {patient.arrivalMode}
                      </span>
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

                    <p className="text-sm text-slate-200">{patient.chiefComplaint}</p>

                    <p className="text-xs text-slate-400">{patient.priorityRationale}</p>

                    {patient.overrideReason && (
                      <p className="text-xs text-amber-300">
                        Clinician Override Logged: {patient.overrideReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-mono text-slate-300 flex items-center gap-3">
                      <span>HR {patient.vitals.hr}</span>
                      <span>
                        BP {patient.vitals.bpSystolic}/{patient.vitals.bpDiastolic}
                      </span>
                      <span
                        className={
                          patient.vitals.spo2 < 92 ? 'text-red-300 font-semibold' : ''
                        }
                      >
                        SpO2 {patient.vitals.spo2}%
                      </span>
                      <span>Wait {patient.waitMinutes}m</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectPatient(patient)}
                      className="rounded-md border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
                    >
                      Review / Assign
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
