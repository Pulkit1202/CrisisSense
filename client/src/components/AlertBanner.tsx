import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import type { AlertSeverity, EmergencyAlert } from '../types/dashboard';

interface AlertBannerProps {
  alerts: EmergencyAlert[];
  onAcknowledge: (alertId: string) => void;
}

const SEVERITY_MAP: Record<
  AlertSeverity,
  { bar: string; tag: string; icon: string; label: string }
> = {
  critical: {
    bar: 'border-[#C2412D]/30 bg-[#FEF2F0]',
    tag: 'text-[#C2412D] bg-[#C2412D]/10 border-[#C2412D]/25',
    icon: 'text-[#C2412D]',
    label: 'CRITICAL'
  },
  high: {
    bar: 'border-[#B45309]/30 bg-[#FEF8EC]',
    tag: 'text-[#B45309] bg-[#B45309]/10 border-[#B45309]/25',
    icon: 'text-[#B45309]',
    label: 'HIGH'
  },
  warning: {
    bar: 'border-[#B45309]/25 bg-[#FEF8EC]',
    tag: 'text-[#B45309] bg-[#B45309]/10 border-[#B45309]/25',
    icon: 'text-[#B45309]',
    label: 'CAPACITY'
  }
};

export function AlertBanner({ alerts, onAcknowledge }: AlertBannerProps) {
  const [expanded, setExpanded] = useState(false);
  const activeAlerts = alerts.filter((alert) => !alert.acknowledged);

  if (activeAlerts.length === 0) {
    return null;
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
          <AlertTriangle className={`h-4 w-4 shrink-0 ${leadStyle.icon}`} />
          <span
            className={`rounded-md border px-1.5 py-0.5 font-display text-[10px] font-semibold tracking-wider shrink-0 ${leadStyle.tag}`}
          >
            {leadStyle.label}
          </span>
          <p className="text-xs sm:text-sm font-medium text-[#0F292E] truncate">
            {lead.title}
          </p>
          <span className="hidden md:inline text-xs text-[#5C6F75] truncate">
            — {lead.message}
          </span>
          <span className="text-[11px] font-mono text-[#5C6F75] shrink-0">
            {lead.timestamp}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onAcknowledge(lead.id)}
            className="rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#0F292E] hover:bg-[#F7F6F2] transition-colors"
          >
            Acknowledge
          </button>

          {activeAlerts.length > 1 && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#5C6F75] hover:text-[#0F292E]"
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
        <div className="border-t border-[#E5E2DC] bg-[#FFFFFF]/80 divide-y divide-[#E5E2DC]">
          {activeAlerts.slice(1).map((alert) => {
            const style = SEVERITY_MAP[alert.severity];
            return (
              <div
                key={alert.id}
                className="px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span
                    className={`rounded-md border px-1.5 py-0.5 font-display text-[10px] font-semibold ${style.tag}`}
                  >
                    {style.label}
                  </span>
                  <span className="font-medium text-[#0F292E] truncate">
                    {alert.title}
                  </span>
                  <span className="font-mono text-[11px] text-[#5C6F75] shrink-0">
                    {alert.timestamp}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onAcknowledge(alert.id)}
                  className="rounded-md border border-[#E5E2DC] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#0F292E] hover:bg-[#F7F6F2]"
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
