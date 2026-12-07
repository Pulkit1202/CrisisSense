import { BellPlus, CheckCircle2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api } from '../api/client';
import type {
  ActivityLogEntry,
  AlertSeverity,
  EmergencyAlert
} from '../types/dashboard';

interface AlertsAndActivityPanelProps {
  alerts: EmergencyAlert[];
  activityLog: ActivityLogEntry[];
  onAcknowledge: (alertId: string) => Promise<void>;
  onMutated: () => Promise<void>;
}

export function AlertsAndActivityPanel({
  alerts,
  activityLog,
  onAcknowledge,
  onMutated
}: AlertsAndActivityPanelProps) {
  const [tab, setTab] = useState<'alerts' | 'activity'>('alerts');
  const [showNewAlert, setShowNewAlert] = useState(false);
  const [severity, setSeverity] = useState<AlertSeverity>('high');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unackCount = alerts.filter((a) => !a.acknowledged).length;

  async function handleCreateAlert(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.createAlert({
        severity,
        title: title.trim(),
        message: message.trim(),
        actor: 'Command Center'
      });
      setTitle('');
      setMessage('');
      setShowNewAlert(false);
      await onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to broadcast alert.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-label="Emergency Alerts and Recent Activity"
      className="rounded-2xl border border-[#E5E2DC] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(15,41,46,0.03)] overflow-hidden"
    >
      <div className="px-5 py-3.5 border-b border-[#E5E2DC] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-lg bg-[#F7F6F2] p-1 border border-[#E5E2DC]">
          <button
            type="button"
            onClick={() => setTab('alerts')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              tab === 'alerts'
                ? 'bg-[#FFFFFF] text-[#0F292E] shadow-sm'
                : 'text-[#5C6F75] hover:text-[#0F292E]'
            }`}
          >
            Alerts {unackCount > 0 ? `(${unackCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setTab('activity')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              tab === 'activity'
                ? 'bg-[#FFFFFF] text-[#0F292E] shadow-sm'
                : 'text-[#5C6F75] hover:text-[#0F292E]'
            }`}
          >
            Activity
          </button>
        </div>

        {tab === 'alerts' && (
          <button
            type="button"
            onClick={() => setShowNewAlert((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D7377] hover:text-[#0A5E61]"
          >
            <BellPlus className="h-3.5 w-3.5" />
            <span>{showNewAlert ? 'Close' : 'Issue Alert'}</span>
          </button>
        )}
      </div>

      {tab === 'alerts' ? (
        <div className="p-5 space-y-3">
          {showNewAlert && (
            <form
              onSubmit={handleCreateAlert}
              className="rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] p-3.5 space-y-2.5"
            >
              <div className="flex items-center gap-2">
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as AlertSeverity)}
                  className="rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#0F292E] focus:border-[#0D7377] focus:outline-none"
                >
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="warning">Warning</option>
                </select>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Alert title"
                  className="flex-1 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#0F292E] placeholder-[#5C6F75]/75 focus:border-[#0D7377] focus:outline-none"
                />
              </div>
              <input
                type="text"
                required
                minLength={5}
                maxLength={400}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Concise message for clinical command"
                className="w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#0F292E] placeholder-[#5C6F75]/75 focus:border-[#0D7377] focus:outline-none"
              />
              {error && <p className="text-[11px] text-[#C2412D]">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#0D7377] py-1.5 text-xs font-semibold text-white hover:bg-[#0A5E61] disabled:opacity-50 transition-colors"
              >
                {submitting ? 'Broadcasting...' : 'Broadcast Simulated Alert'}
              </button>
            </form>
          )}

          {alerts.length === 0 ? (
            <p className="text-xs text-[#5C6F75]">No simulated alerts recorded.</p>
          ) : (
            <ul className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {alerts.map((alert) => (
                <li
                  key={alert.id}
                  className={`flex items-start justify-between gap-2.5 text-xs pb-3 border-b border-[#E5E2DC] last:border-b-0 last:pb-0 ${
                    alert.acknowledged ? 'opacity-60' : ''
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                          alert.severity === 'critical'
                            ? 'bg-[#C2412D]'
                            : 'bg-[#B45309]'
                        }`}
                      />
                      <span className="font-medium text-[#0F292E] truncate">
                        {alert.title}
                      </span>
                      <span className="font-mono text-[11px] text-[#5C6F75] shrink-0">
                        {alert.timestamp}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5C6F75] leading-relaxed pl-3.5">
                      {alert.message}
                    </p>
                  </div>

                  {alert.acknowledged ? (
                    <CheckCircle2
                      className="h-3.5 w-3.5 text-[#0D7377] shrink-0 mt-0.5"
                      aria-label="Acknowledged"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => void onAcknowledge(alert.id)}
                      className="shrink-0 rounded-md border border-[#E5E2DC] bg-[#F7F6F2] px-2 py-1 text-[11px] font-medium text-[#0F292E] hover:bg-[#E5E2DC]/60 transition-colors"
                    >
                      Ack
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <ol className="p-5 space-y-3 max-h-80 overflow-y-auto">
          {activityLog.map((entry) => (
            <li
              key={entry.id}
              className="text-xs pb-3 border-b border-[#E5E2DC] last:border-b-0 last:pb-0"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-[#0F292E]">{entry.actor}</span>
                <span className="font-mono text-[11px] text-[#5C6F75]">
                  {entry.timestamp}
                </span>
              </div>
              <p className="text-[11px] text-[#5C6F75] mt-0.5 leading-relaxed">
                {entry.action}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
