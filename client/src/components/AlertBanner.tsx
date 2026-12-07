import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import type { AlertSeverity, EmergencyAlert } from '../types/dashboard';

interface AlertBannerProps {
  alerts: EmergencyAlert[];
  onAcknowledge: (alertId: string) => void;
}

const SEVERITY_MAP: Record<AlertSeverity, { bar: string; tag: string; label: string }> = {
  critical: {
    bar: 'border-rose-500/35 bg-rose-950/30',
    tag: 'text-rose-300 bg-rose-500/15 border-rose-500/30',
    label: 'CRITICAL'
  },
  high: {
    bar: 'border-orange-500/35 bg-orange-950/25',
    tag: 'text-orange-300 bg-orange-500/15 border-orange-500/30',
    label: 'HIGH'
  },
  warning: {
    bar: 'border-amber-500/30 bg-amber-950/20',
    tag: 'text-amber-300 bg-amber-500/15 border-amber-500/30',
    label: 'CAPACITY'
  }
};

export function AlertBanner({ alerts, onAcknowledge }: AlertBannerProps) {
  const [expanded, setExpanded] = useState(false);
  const activeAlerts = alerts.filter((alert) => !alert.acknowledged);

  if (activeAlerts.length === 0) {
    return (
      <section
        aria-label="Emergency Alert Status"
        className="rounded-xl border border-emerald-500/25 bg-emerald-950/20 px-4 py-2.5 flex items-center gap-2 text-xs text-emerald-200"
      >
        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
        <span>All simulated emergency alerts acknowledged.</span>
      </section>
    );
  }

  const lead = activeAlerts[0];
  const leadStyle = SEVERITY_MAP[lead.severity];

  return (
    <section
      aria-label="Active Emergency Alerts"
      className={`rounded-xl border ${leadStyle.bar} overflow-hidden`}
    >
      <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
          <span
            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold tracking-wider shrink-0 ${leadStyle.tag}`}
          >
            {leadStyle.label}
          </span>
          <p className="text-xs sm:text-sm font-medium text-white truncate">
            {lead.title}
          </p>
          <span className="hidden md:inline text-xs text-slate-300 truncate">
            — {lead.message}
          </span>
          <span className="text-[11px] font-mono text-slate-400 shrink-0">
            {lead.timestamp}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onAcknowledge(lead.id)}
            className="rounded-lg bg-slate-950/80 border border-slate-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
          >
            Acknowledge
          </button>

          {activeAlerts.length > 1 && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
            >
              <span>+{activeAlerts.length - 1}</span>
              {expanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {expanded && activeAlerts.length > 1 && (
        <div className="border-t border-slate-800/70 bg-slate-950/50 divide-y divide-slate-800/70">
          {activeAlerts.slice(1).map((alert) => {
            const style = SEVERITY_MAP[alert.severity];
            return (
              <div
                key={alert.id}
                className="px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${style.tag}`}
                  >
                    {style.label}
                  </span>
                  <span className="font-medium text-slate-100 truncate">{alert.title}</span>
                  <span className="font-mono text-[11px] text-slate-400 shrink-0">
                    {alert.timestamp}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onAcknowledge(alert.id)}
                  className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  Acknowledge
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
