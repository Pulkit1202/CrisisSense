import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import type { AlertSeverity, EmergencyAlert } from '../types/dashboard';

interface AlertBannerProps {
  alerts: EmergencyAlert[];
  onAcknowledge: (alertId: string) => void;
  onResetAlerts: () => void;
}

const SEVERITY_STYLES: Record<
  AlertSeverity,
  { container: string; badge: string; label: string }
> = {
  critical: {
    container: 'border-red-500/50 bg-red-950/50',
    badge: 'bg-red-500/20 text-red-200 border-red-500/50',
    label: 'CRITICAL'
  },
  high: {
    container: 'border-orange-500/45 bg-orange-950/35',
    badge: 'bg-orange-500/20 text-orange-200 border-orange-500/40',
    label: 'HIGH'
  },
  warning: {
    container: 'border-amber-500/40 bg-amber-950/30',
    badge: 'bg-amber-500/20 text-amber-200 border-amber-500/40',
    label: 'CAPACITY'
  }
};

export function AlertBanner({ alerts, onAcknowledge, onResetAlerts }: AlertBannerProps) {
  const [expanded, setExpanded] = useState(false);

  const activeAlerts = alerts.filter((alert) => !alert.acknowledged);
  const leadAlert = activeAlerts[0];

  if (activeAlerts.length === 0) {
    return (
      <section
        aria-label="Emergency Alert Status"
        className="rounded-lg border border-emerald-500/30 bg-emerald-950/25 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>
            All simulated emergency alerts acknowledged ({alerts.length}/{alerts.length} reviewed).
          </span>
        </div>

        <button
          type="button"
          onClick={onResetAlerts}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Restore Simulated Alerts</span>
        </button>
      </section>
    );
  }

  const leadStyle = SEVERITY_STYLES[leadAlert.severity];

  return (
    <section
      aria-label="Active Emergency Alerts"
      className={`rounded-lg border ${leadStyle.container} overflow-hidden`}
    >
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <AlertTriangle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-bold tracking-wider ${leadStyle.badge}`}
              >
                {leadStyle.label}
              </span>
              <span className="text-sm font-semibold text-white">{leadAlert.title}</span>
              <span className="text-xs font-mono text-slate-400">{leadAlert.timestamp}</span>
            </div>
            <p className="text-xs text-slate-200 mt-1">{leadAlert.message}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onAcknowledge(leadAlert.id)}
            className="rounded-md border border-slate-200/20 bg-slate-950/80 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Acknowledge
          </button>

          {activeAlerts.length > 1 && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <span>+{activeAlerts.length - 1} more</span>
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
        <div className="border-t border-slate-800/80 bg-slate-950/60 divide-y divide-slate-800/80">
          {activeAlerts.slice(1).map((alert) => {
            const style = SEVERITY_STYLES[alert.severity];
            return (
              <div
                key={alert.id}
                className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-bold tracking-wider ${style.badge}`}
                    >
                      {style.label}
                    </span>
                    <span className="text-xs font-semibold text-slate-100">{alert.title}</span>
                    <span className="text-[11px] font-mono text-slate-400">{alert.timestamp}</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">{alert.message}</p>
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
