import { History } from 'lucide-react';
import type { ActivityLogEntry } from '../types/dashboard';

interface ActivityLogProps {
  entries: ActivityLogEntry[];
}

const CATEGORY_BADGE: Record<ActivityLogEntry['category'], string> = {
  alert: 'border-red-500/35 bg-red-500/10 text-red-300',
  intake: 'border-cyan-500/35 bg-cyan-500/10 text-cyan-300',
  triage: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
  resource: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
};

export function ActivityLog({ entries }: ActivityLogProps) {
  return (
    <section
      aria-label="Recent Activity Log"
      className="rounded-lg border border-slate-800 bg-slate-900 p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-sm font-semibold text-white">Recent Activity Log</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Latest simulated intake, triage, bed control, and alert events.
          </p>
        </div>
        <History className="h-4 w-4 text-slate-400 shrink-0" />
      </div>

      <ol className="space-y-2.5">
        {entries.map((entry) => (
          <li
            key={entry.id}
            className="rounded-md border border-slate-800 bg-slate-950/70 p-3 text-xs"
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-semibold text-slate-200">{entry.actor}</span>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${CATEGORY_BADGE[entry.category]}`}
                >
                  {entry.category}
                </span>
                <span className="font-mono text-[11px] text-slate-400">{entry.timestamp}</span>
              </div>
            </div>
            <p className="text-slate-300 leading-relaxed">{entry.action}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
