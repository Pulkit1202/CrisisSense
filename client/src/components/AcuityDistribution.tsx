import { ESI_META } from '../data/mockCommandData';
import type { EsiLevel, TriagePatient } from '../types/dashboard';

interface AcuityDistributionProps {
  patients: TriagePatient[];
  selectedEsi: EsiLevel | 'all';
  onSelectEsi: (level: EsiLevel | 'all') => void;
}

const ESI_LEVELS: EsiLevel[] = [1, 2, 3, 4, 5];

export function AcuityDistribution({
  patients,
  selectedEsi,
  onSelectEsi
}: AcuityDistributionProps) {
  const total = patients.length;

  const counts = ESI_LEVELS.map((level) => {
    const count = patients.filter((p) => p.esiLevel === level).length;
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    return { level, count, pct, meta: ESI_META[level] };
  });

  return (
    <section
      aria-label="Acuity Distribution"
      className="rounded-lg border border-slate-800 bg-slate-900 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Acuity Distribution (ESI 1–5)
          </h2>
          <p className="text-xs text-slate-400">
            Select an acuity tier to filter the prioritised triage queue preview.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectEsi('all')}
          className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
            selectedEsi === 'all'
              ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
              : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
          }`}
        >
          All Tiers ({total})
        </button>
      </div>

      <div
        className="h-2.5 w-full rounded-full bg-slate-950 overflow-hidden flex gap-0.5 mb-4 border border-slate-800"
        role="img"
        aria-label="Proportional patient distribution across ESI levels 1 through 5"
      >
        {counts.map(({ level, count, pct, meta }) =>
          count > 0 ? (
            <div
              key={level}
              style={{ width: `${pct}%` }}
              className={`${meta.barClass} h-full`}
              title={`${meta.label}: ${count} (${pct}%)`}
            />
          ) : null
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {counts.map(({ level, count, pct, meta }) => {
          const isSelected = selectedEsi === level;
          return (
            <button
              key={level}
              type="button"
              onClick={() => onSelectEsi(isSelected ? 'all' : level)}
              aria-pressed={isSelected}
              className={`rounded-lg border p-3 text-left transition-colors ${
                isSelected
                  ? 'border-cyan-400/60 bg-slate-800/90'
                  : 'border-slate-800 bg-slate-950/70 hover:border-slate-700 hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                >
                  {meta.shortLabel}
                </span>
                <span className="text-xs font-mono text-slate-400">{pct}%</span>
              </div>
              <p className="mt-2 text-xl font-bold text-white tabular-nums">{count}</p>
              <p className="mt-0.5 text-[11px] text-slate-400 truncate" title={meta.description}>
                {meta.description}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
