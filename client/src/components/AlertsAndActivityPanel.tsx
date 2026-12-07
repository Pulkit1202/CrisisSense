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
      className="rounded-xl border border-slate-800/80 bg-[#0f1623] overflow-hidden"
    >
      <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-lg bg-slate-950 p-1 border border-slate-800/80">
          <button
            type="button"
            onClick={() => setTab('alerts')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              tab === 'alerts'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Alerts {unackCount > 0 ? `(${unackCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setTab('activity')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
              tab === 'activity'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Activity
          </button>
        </div>

        {tab === 'alerts' && (
          <button
            type="button"
            onClick={() => setShowNewAlert((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200"
          >
            <BellPlus className="h-3.5 w-3.5" />
            <span>{showNewAlert ? 'Close' : 'Issue Alert'}</span>
          </button>
        )}
      </div>

      {tab === 'alerts' ? (
        <div className="p-4 space-y-3">
          {showNewAlert && (
            <form
              onSubmit={handleCreateAlert}
              className="rounded-lg border border-slate-800 bg-slate-950/80 p-3 space-y-2.5"
            >
              <div className="flex items-center gap-2">
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as AlertSeverity)}
                  className="rounded-md border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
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
                  className="flex-1 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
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
                className="w-full rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              />
              {error && <p className="text-[11px] text-rose-300">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-md bg-cyan-500/20 border border-cyan-500/40 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/30 disabled:opacity-50"
              >
                {submitting ? 'Broadcasting...' : 'Broadcast Simulated Alert'}
              </button>
            </form>
          )}

          {alerts.length === 0 ? (
            <p className="text-xs text-slate-400">No simulated alerts recorded.</p>
          ) : (
            <ul className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {alerts.map((alert) => (
                <li
                  key={alert.id}
                  className={`flex items-start justify-between gap-2.5 text-xs pb-2.5 border-b border-slate-800/60 last:border-b-0 last:pb-0 ${
                    alert.acknowledged ? 'opacity-55' : ''
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                          alert.severity === 'critical'
                            ? 'bg-rose-400'
                            : alert.severity === 'high'
                              ? 'bg-orange-400'
                              : 'bg-amber-400'
                        }`}
                      />
                      <span className="font-medium text-slate-100 truncate">
                        {alert.title}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 shrink-0">
                        {alert.timestamp}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed pl-3.5">
                      {alert.message}
                    </p>
                  </div>

                  {alert.acknowledged ? (
                    <CheckCircle2
                      className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5"
                      aria-label="Acknowledged"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => void onAcknowledge(alert.id)}
                      className="shrink-0 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800"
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
        <ol className="p-4 space-y-2.5 max-h-80 overflow-y-auto">
          {activityLog.map((entry) => (
            <li
              key={entry.id}
              className="text-xs pb-2.5 border-b border-slate-800/60 last:border-b-0 last:pb-0"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-200">{entry.actor}</span>
                <span className="font-mono text-[11px] text-slate-500">
                  {entry.timestamp}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                {entry.action}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
