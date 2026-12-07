import { AlertTriangle, BedDouble, Bot, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../api/client';
import { ESI_META } from '../constants/esi';
import type {
  CopilotGuidance,
  EsiLevel,
  HospitalResource,
  PatientStatus,
  TriagePatient
} from '../types/dashboard';

interface PatientDetailDrawerProps {
  patient: TriagePatient | null;
  resources: HospitalResource[];
  onClose: () => void;
  onMutated: () => Promise<void>;
}

export function PatientDetailDrawer({
  patient,
  resources,
  onClose,
  onMutated
}: PatientDetailDrawerProps) {
  const [esiLevel, setEsiLevel] = useState<EsiLevel>(3);
  const [status, setStatus] = useState<PatientStatus>('Waiting');
  const [overrideReason, setOverrideReason] = useState('');
  const [actor, setActor] = useState('Charge Clinician');

  const assignableResources = resources.filter((r) => r.category !== 'staff');
  const [selectedResourceId, setSelectedResourceId] = useState('');
  const [locationLabel, setLocationLabel] = useState('');

  const [savingTriage, setSavingTriage] = useState(false);
  const [assigningBed, setAssigningBed] = useState(false);
  const [loadingCopilot, setLoadingCopilot] = useState(false);
  const [copilotGuidance, setCopilotGuidance] = useState<CopilotGuidance | null>(null);
  const [copilotError, setCopilotError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!patient) return;
    setEsiLevel(patient.esiLevel);
    setStatus(patient.status);
    setOverrideReason('');
    setLocationLabel(patient.assignedLocation ?? '');
    setCopilotGuidance(null);
    setCopilotError(null);
    setFeedback(null);

    const firstAvailable = assignableResources.find((r) => r.available > 0);
    setSelectedResourceId(firstAvailable?.id ?? assignableResources[0]?.id ?? '');
  }, [patient?.id]);

  if (!patient) return null;

  const esi = ESI_META[patient.esiLevel];

  async function handleRequestCopilot() {
    if (!patient) return;
    setLoadingCopilot(true);
    setCopilotError(null);
    try {
      const { guidance } = await api.getPatientCopilot(patient.id);
      setCopilotGuidance(guidance);
    } catch (err) {
      setCopilotError(
        err instanceof Error ? err.message : 'Unable to generate advisory guidance.'
      );
    } finally {
      setLoadingCopilot(false);
    }
  }

  async function handleOverrideSubmit(event: FormEvent) {
    event.preventDefault();
    if (!patient) return;
    setSavingTriage(true);
    setFeedback(null);

    try {
      await api.overrideTriage(patient.id, {
        esiLevel,
        status,
        overrideReason: overrideReason.trim(),
        actor: actor.trim() || 'Charge Clinician'
      });
      await onMutated();
      setOverrideReason('');
      setFeedback({
        type: 'ok',
        text: 'Clinician triage decision logged and synced across command center.'
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save triage override.'
      });
    } finally {
      setSavingTriage(false);
    }
  }

  async function handleAssignSubmit(event: FormEvent) {
    event.preventDefault();
    if (!patient || !selectedResourceId) return;
    setAssigningBed(true);
    setFeedback(null);

    try {
      const res = await api.assignResource(patient.id, {
        resourceId: selectedResourceId,
        locationLabel: locationLabel.trim() || undefined
      });
      await onMutated();
      setFeedback({
        type: 'ok',
        text: `Assigned ${res.patient.assignedLocation ?? res.resource.label} to ${patient.mrn}.`
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to assign resource.'
      });
    } finally {
      setAssigningBed(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Patient Details for ${patient.mrn}`}
    >
      <div
        className="fixed inset-0 bg-slate-950/75"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-xl bg-slate-900 border-l border-slate-800 h-full overflow-y-auto p-5 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold ${esi.badgeClass}`}
              >
                {esi.label}
              </span>
              <span className="text-xs font-mono text-slate-400">{patient.mrn}</span>
            </div>
            <h2 className="mt-1.5 text-lg font-bold text-white">{patient.name}</h2>
            <p className="text-xs text-slate-400">
              {patient.age}y {patient.sex} · {patient.arrivalMode} · Wait {patient.waitMinutes}m ·{' '}
              {patient.assignedLocation
                ? `${patient.status} (${patient.assignedLocation})`
                : patient.status}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:text-white"
            aria-label="Close patient detail drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0" />
          <span>Simulated Triage Data — Not for Clinical Use. Human sign-off governs all decisions.</span>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Chief Complaint &amp; Illustrative Rationale
          </h3>
          <p className="text-sm text-white rounded-md border border-slate-800 bg-slate-950 p-3">
            {patient.chiefComplaint}
          </p>
          <p className="text-xs text-slate-300 rounded-md border border-slate-800 bg-slate-950/70 p-3">
            {patient.priorityRationale} (Priority Index: {patient.priorityScore}/100)
          </p>
          {patient.overrideReason && (
            <p className="text-xs text-amber-200 rounded-md border border-amber-500/35 bg-amber-950/30 p-3">
              <strong>Last Override Reason:</strong> {patient.overrideReason}
            </p>
          )}
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Recorded Vital Signs
          </h3>
          <div className="grid grid-cols-3 gap-2 rounded-md border border-slate-800 bg-slate-950 p-3 text-xs font-mono">
            <div>
              <span className="block text-[10px] text-slate-500">HR</span>
              <span className="text-slate-100">{patient.vitals.hr} bpm</span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-500">BP</span>
              <span className="text-slate-100">
                {patient.vitals.bpSystolic}/{patient.vitals.bpDiastolic}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-500">SpO2</span>
              <span className="text-slate-100">{patient.vitals.spo2}%</span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-500">RR</span>
              <span className="text-slate-100">{patient.vitals.respRate}/min</span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-500">TEMP</span>
              <span className="text-slate-100">{patient.vitals.tempC.toFixed(1)} C</span>
            </div>
            <div>
              <span className="block text-[10px] text-slate-500">STATUS</span>
              <span className="text-slate-100">{patient.status}</span>
            </div>
          </div>
        </div>

        <section className="rounded-lg border border-cyan-500/30 bg-slate-950/75 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <Bot className="h-4 w-4" />
              <span>AI Triage Copilot (Advisory — Non-Diagnostic)</span>
            </div>

            <button
              type="button"
              disabled={loadingCopilot}
              onClick={() => void handleRequestCopilot()}
              className="rounded-md border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
            >
              {loadingCopilot
                ? 'Analyzing...'
                : copilotGuidance
                  ? 'Refresh Advisory'
                  : 'Generate Advisory'}
            </button>
          </div>

          {copilotError && (
            <div className="rounded border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs text-red-200">
              {copilotError}
            </div>
          )}

          {!copilotGuidance ? (
            <p className="text-xs text-slate-400">
              Request a backend-generated summary, red-flag screen, and prioritisation explanation (falls back deterministically when no LLM key is configured).
            </p>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                    copilotGuidance.mode === 'llm-assisted'
                      ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  {copilotGuidance.mode === 'llm-assisted'
                    ? `LLM-Assisted (${copilotGuidance.providerLabel})`
                    : 'Deterministic Fallback'}
                </span>
                <span
                  className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                    ESI_META[copilotGuidance.advisoryEsiSuggestion].badgeClass
                  }`}
                >
                  Advisory {ESI_META[copilotGuidance.advisoryEsiSuggestion].shortLabel}
                </span>
                {copilotGuidance.safetyFloorPreserved && (
                  <span className="rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                    Rule Safety Floor Preserved
                  </span>
                )}
              </div>

              <p className="text-slate-200 leading-relaxed">{copilotGuidance.summary}</p>

              <div className="space-y-1">
                <p className="font-semibold text-red-300 flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Potential Red Flags to Screen</span>
                </p>
                <ul className="list-disc pl-5 space-y-0.5 text-slate-300">
                  {copilotGuidance.redFlags.map((flag, idx) => (
                    <li key={idx}>{flag}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1">
                <p className="font-semibold text-emerald-300">Advisory Recommendations</p>
                <ul className="list-disc pl-5 space-y-0.5 text-slate-300">
                  {copilotGuidance.advisoryRecommendations.map((rec, idx) => (
                    <li key={idx}>{rec}</li>
                  ))}
                </ul>
              </div>

              <p className="text-slate-300 rounded border border-slate-800 bg-slate-900/70 p-2.5">
                <strong>Prioritisation Rationale:</strong>{' '}
                {copilotGuidance.prioritisationExplanation}
              </p>

              {copilotGuidance.fallbackReason && (
                <p className="text-[11px] text-slate-400">{copilotGuidance.fallbackReason}</p>
              )}

              <p className="text-[11px] text-amber-300/90">{copilotGuidance.disclaimer}</p>
            </div>
          )}
        </section>

        {feedback && (
          <div
            role="status"
            className={`rounded-md border px-3 py-2 text-xs ${
              feedback.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                : 'border-red-500/40 bg-red-950/40 text-red-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <form
          onSubmit={handleAssignSubmit}
          className="rounded-lg border border-slate-800 bg-slate-950/60 p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
            <BedDouble className="h-4 w-4" />
            <span>Assign Bed / Trauma Bay / Resource</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs">
              <span className="text-slate-300">Resource Pool *</span>
              <select
                value={selectedResourceId}
                onChange={(e) => setSelectedResourceId(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
              >
                {assignableResources.map((r) => (
                  <option key={r.id} value={r.id} disabled={r.available <= 0}>
                    {r.label} ({r.available}/{r.total} free)
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs">
              <span className="text-slate-300">Bay / Room Label (Optional)</span>
              <input
                type="text"
                maxLength={80}
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
                placeholder="e.g. Trauma Bay 2"
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={assigningBed || !selectedResourceId}
            className="rounded-md border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
          >
            {assigningBed ? 'Assigning...' : 'Assign Selected Resource'}
          </button>
        </form>

        <form
          onSubmit={handleOverrideSubmit}
          className="rounded-lg border border-slate-800 bg-slate-950/60 p-4 space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            <span>Clinician-Authorised Priority / Status Override</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block text-xs">
              <span className="text-slate-300">Authorised ESI</span>
              <select
                value={esiLevel}
                onChange={(e) => setEsiLevel(Number(e.target.value) as EsiLevel)}
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value={1}>ESI 1 — Resuscitation</option>
                <option value={2}>ESI 2 — Emergent</option>
                <option value={3}>ESI 3 — Urgent</option>
                <option value={4}>ESI 4 — Less Urgent</option>
                <option value={5}>ESI 5 — Non-Urgent</option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="text-slate-300">Care Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PatientStatus)}
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="Waiting">Waiting</option>
                <option value="Pending Bed">Pending Bed</option>
                <option value="In Treatment">In Treatment</option>
                <option value="Discharged">Discharged</option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="text-slate-300">Authorising Clinician</span>
              <input
                type="text"
                value={actor}
                onChange={(e) => setActor(e.target.value)}
                maxLength={80}
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
              />
            </label>
          </div>

          <label className="block text-xs">
            <span className="text-slate-300">Logged Override Reason * (Required)</span>
            <input
              type="text"
              required
              minLength={3}
              maxLength={300}
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder="Document clinical justification for priority or status change"
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={savingTriage}
            className="rounded-md border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50"
          >
            {savingTriage ? 'Saving...' : 'Save Authorised Override'}
          </button>
        </form>
      </div>
    </div>
  );
}
