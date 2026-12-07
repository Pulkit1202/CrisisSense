import { AlertTriangle, BellPlus, CheckCircle2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api } from '../api/client';
import type { AlertSeverity, EmergencyAlert } from '../types/dashboard';

interface AlertsPageProps {
  alerts: EmergencyAlert[];
  onMutated: () => Promise<void>;
}

export function AlertsPage({ alerts, onMutated }: AlertsPageProps) {
  const [severity, setSeverity] = useState<AlertSeverity>('high');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [relatedMrn, setRelatedMrn] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeAlerts = alerts.filter((a) => !a.acknowledged);
  const reviewedAlerts = alerts.filter((a) => a.acknowledged);

  async function handleAck(alertId: string) {
    setError(null);
    try {
      await api.acknowledgeAlert(alertId);
      await onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to acknowledge alert.');
    }
  }

  async function handleCreateAlert(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.createAlert({
        severity,
        title: title.trim(),
        message: message.trim(),
        relatedMrn: relatedMrn.trim() || undefined,
        actor: 'Command Center'
      });
      setTitle('');
      setMessage('');
      setRelatedMrn('');
      await onMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create alert.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      <section className="xl:col-span-7 rounded-lg border border-slate-800 bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-white">
              Emergency Alerts Feed ({activeAlerts.length} active)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Live SSE-synced critical vital and surge capacity alerts requiring clinician review.
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-md border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs text-red-200">
            {error}
          </div>
        )}

        <div className="space-y-3">
          {activeAlerts.length === 0 ? (
            <div className="rounded-md border border-emerald-500/30 bg-emerald-950/20 p-4 flex items-center gap-2 text-xs text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>All simulated emergency alerts have been acknowledged.</span>
            </div>
          ) : (
            activeAlerts.map((alert) => (
              <article
                key={alert.id}
                className="rounded-lg border border-red-500/40 bg-red-950/30 p-4 flex flex-wrap items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
                    <span className="rounded border border-red-500/40 bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-red-200">
                      {alert.severity}
                    </span>
                    <span className="text-sm font-semibold text-white">{alert.title}</span>
                    <span className="text-xs font-mono text-slate-400">{alert.timestamp}</span>
                  </div>
                  <p className="text-xs text-slate-200">{alert.message}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleAck(alert.id)}
                  className="rounded-md border border-slate-200/20 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Acknowledge
                </button>
              </article>
            ))
          )}
        </div>

        {reviewedAlerts.length > 0 && (
          <div className="pt-3 border-t border-slate-800 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Acknowledged Alerts ({reviewedAlerts.length})
            </h3>
            {reviewedAlerts.map((alert) => (
              <div
                key={alert.id}
                className="rounded-md border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-400"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-300">{alert.title}</span>
                  <span className="font-mono">{alert.timestamp}</span>
                </div>
                <p className="mt-1">{alert.message}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="xl:col-span-5 rounded-lg border border-slate-800 bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2">
          <BellPlus className="h-4 w-4 text-cyan-300" />
          <h2 className="text-sm font-semibold text-white">Issue Command Alert</h2>
        </div>

        <form onSubmit={handleCreateAlert} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="text-slate-300">Severity *</span>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as AlertSeverity)}
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="warning">Capacity / Warning</option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="text-slate-300">Synthetic MRN (Optional)</span>
              <input
                type="text"
                maxLength={24}
                value={relatedMrn}
                onChange={(e) => setRelatedMrn(e.target.value)}
                placeholder="e.g. SIM-4082"
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="text-slate-300">Alert Title *</span>
            <input
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Code STEMI Activation — Bay 1"
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </label>

          <label className="block text-xs">
            <span className="text-slate-300">Operational Message *</span>
            <textarea
              required
              rows={3}
              minLength={5}
              maxLength={400}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Broadcast instructions to on-duty clinical command staff"
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
          >
            {submitting ? 'Broadcasting...' : 'Broadcast Simulated Alert'}
          </button>
        </form>
      </section>
    </div>
  );
}
