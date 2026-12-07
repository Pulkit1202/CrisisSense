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
      className="rounded-2xl border border-[#E5E2DC] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(15,41,46,0.03)] overflow-hidden"
    >
      <div className="px-6 py-4 border-b border-[#E5E2DC] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0F292E]">
              Prioritised Triage Queue
            </h2>
            <p className="text-xs text-[#5C6F75] mt-0.5">
              Select any case to inspect full vitals, bay assignment, overrides, or AI Copilot.
            </p>
          </div>
          <span className="rounded-full border border-[#E5E2DC] bg-[#F7F6F2] px-2.5 py-1 text-xs font-mono text-[#5C6F75]">
            {filtered.length}/{patients.length} active
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectEsi('all')}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] focus-visible:ring-offset-2 ${
                selectedEsi === 'all'
                  ? 'border-[#0D7377] bg-[#0D7377] text-white'
                  : 'border-[#E5E2DC] bg-[#F7F6F2] text-[#5C6F75] hover:text-[#0F292E]'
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
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] focus-visible:ring-offset-2 ${
                    active
                      ? 'border-[#0D7377] bg-[#0D7377] text-white'
                      : 'border-[#E5E2DC] bg-[#F7F6F2] text-[#5C6F75] hover:text-[#0F292E]'
                  }`}
                >
                  {ESI_META[tier].shortLabel} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <label className="relative flex-1 sm:w-52">
              <Search className="h-3.5 w-3.5 text-[#5C6F75] absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search name, SIM-ID..."
                className="w-full rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] pl-8 pr-3 py-1.5 text-xs text-[#0F292E] placeholder-[#5C6F75]/75 focus:bg-[#FFFFFF] focus:border-[#0D7377] focus:outline-none transition-colors"
              />
            </label>

            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              aria-label="Sort triage queue"
              className="rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] px-2.5 py-1.5 text-xs font-medium text-[#0F292E] focus:bg-[#FFFFFF] focus:border-[#0D7377] focus:outline-none transition-colors"
            >
              <option value="priority">Sort: Acuity Priority</option>
              <option value="wait">Sort: Wait Time</option>
              <option value="spo2">Sort: Lowest SpO2</option>
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-[#5C6F75]">
          No synthetic cases match the current filter.
        </div>
      ) : (
        <div className="divide-y divide-[#E5E2DC]">
          {filtered.map((patient) => {
            const esi = ESI_META[patient.esiLevel];
            const lowSpo2 = patient.vitals.spo2 < 92;
            const lowBp = patient.vitals.bpSystolic < 95;
            const highHr = patient.vitals.hr >= 115;
            const isWaitingState =
              patient.status === 'Waiting' || patient.status === 'Pending Bed';
            const statusLabel = patient.assignedLocation ?? patient.status;
            const statusPillClass = isWaitingState
              ? 'border-[#B45309]/25 bg-[#FEF8EC] text-[#B45309]'
              : patient.status === 'In Treatment'
                ? 'border-[#0D7377]/25 bg-[#F4FAFA] text-[#0D7377]'
                : 'border-[#E5E2DC] bg-[#F7F6F2] text-[#5C6F75]';

            return (
              <button
                key={patient.id}
                type="button"
                onClick={() => onSelectPatient(patient)}
                className="w-full text-left px-6 py-4 hover:bg-[#F7F6F2]/75 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0D7377]"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-display text-[11px] font-semibold ${esi.badgeClass}`}
                    >
                      {esi.shortLabel}
                    </span>
                    <span className="font-display text-sm font-semibold text-[#0F292E] group-hover:text-[#0D7377] transition-colors">
                      {patient.name}
                    </span>
                  </div>

                  <p className="text-sm text-[#5C6F75] truncate">
                    {patient.chiefComplaint}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-4 shrink-0">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-display text-[11px] font-medium ${statusPillClass}`}
                  >
                    {statusLabel}
                  </span>

                  <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                    <div>
                      <span className="text-[10px] uppercase text-[#5C6F75] mr-1">
                        HR
                      </span>
                      <span
                        className={
                          highHr
                            ? 'font-semibold text-[#B45309]'
                            : 'font-medium text-[#0F292E]'
                        }
                      >
                        {patient.vitals.hr}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase text-[#5C6F75] mr-1">
                        BP
                      </span>
                      <span
                        className={
                          lowBp
                            ? 'font-semibold text-[#C2412D]'
                            : 'font-medium text-[#0F292E]'
                        }
                      >
                        {patient.vitals.bpSystolic}/{patient.vitals.bpDiastolic}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase text-[#5C6F75] mr-1">
                        SpO2
                      </span>
                      <span
                        className={
                          lowSpo2
                            ? 'font-semibold text-[#C2412D]'
                            : 'font-medium text-[#0F292E]'
                        }
                      >
                        {patient.vitals.spo2}%
                      </span>
                    </div>
                  </div>

                  <ChevronRight className="h-4 w-4 text-[#5C6F75]/60 group-hover:text-[#0D7377] shrink-0 transition-colors" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
