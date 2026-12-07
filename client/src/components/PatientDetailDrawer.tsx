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

  useEffect(() => {
    if (!patient) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [patient, onClose]);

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
        text: 'Clinician triage decision logged and synchronised.'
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
        className="fixed inset-0 bg-[#0F292E]/25 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-xl bg-[#FFFFFF] border-l border-[#E5E2DC] shadow-2xl h-full overflow-y-auto p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E2DC] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 font-display text-xs font-semibold ${esi.badgeClass}`}
              >
                {esi.label}
              </span>
              <span className="text-xs font-mono text-[#5C6F75]">{patient.mrn}</span>
            </div>
            <h2 className="mt-2 font-display text-lg font-bold text-[#0F292E]">
              {patient.name}
            </h2>
            <p className="text-xs text-[#5C6F75] mt-0.5">
              {patient.age}y {patient.sex} · {patient.arrivalMode} · Wait{' '}
              <span className="font-mono">{patient.waitMinutes}m</span> ·{' '}
              {patient.assignedLocation
                ? `${patient.status} (${patient.assignedLocation})`
                : patient.status}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] p-1.5 text-[#5C6F75] hover:text-[#0F292E] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] focus-visible:ring-offset-2"
            aria-label="Close patient detail drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl border border-[#E5E2DC] bg-[#FBF6EC] px-3.5 py-2.5 text-xs text-[#B45309] flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>Simulated Triage Data — Not for Clinical Use. Clinician sign-off required.</span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] p-3.5 text-xs font-mono">
          <div>
            <span className="block text-[10px] font-sans font-medium uppercase text-[#5C6F75]">
              HR
            </span>
            <span className="text-[#0F292E] font-medium">{patient.vitals.hr}</span>
          </div>
          <div>
            <span className="block text-[10px] font-sans font-medium uppercase text-[#5C6F75]">
              BP
            </span>
            <span className="text-[#0F292E] font-medium">
              {patient.vitals.bpSystolic}/{patient.vitals.bpDiastolic}
            </span>
          </div>
          <div>
            <span className="block text-[10px] font-sans font-medium uppercase text-[#5C6F75]">
              SpO2
            </span>
            <span className="text-[#0F292E] font-medium">{patient.vitals.spo2}%</span>
          </div>
          <div>
            <span className="block text-[10px] font-sans font-medium uppercase text-[#5C6F75]">
              RR
            </span>
            <span className="text-[#0F292E] font-medium">{patient.vitals.respRate}</span>
          </div>
          <div>
            <span className="block text-[10px] font-sans font-medium uppercase text-[#5C6F75]">
              TEMP
            </span>
            <span className="text-[#0F292E] font-medium">
              {patient.vitals.tempC.toFixed(1)}C
            </span>
          </div>
          <div>
            <span className="block text-[10px] font-sans font-medium uppercase text-[#5C6F75]">
              INDEX
            </span>
            <span className="text-[#0D7377] font-semibold">{patient.priorityScore}</span>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#0F292E]">{patient.chiefComplaint}</p>
          <p className="text-xs text-[#5C6F75] leading-relaxed">
            {patient.priorityRationale}
          </p>
          {patient.overrideReason && (
            <p className="text-xs text-[#B45309] rounded-xl border border-[#B45309]/25 bg-[#FEF8EC] px-3.5 py-2.5">
              <strong>Override Logged:</strong> {patient.overrideReason}
            </p>
          )}
        </div>

        <section className="rounded-xl border border-[#0D7377]/25 bg-[#F4FAFA] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-display text-xs font-semibold text-[#0D7377]">
              <Bot className="h-4 w-4" />
              <span>Advisory AI Triage Copilot (Non-Diagnostic)</span>
            </div>

            <button
              type="button"
              disabled={loadingCopilot}
              onClick={() => void handleRequestCopilot()}
              className="rounded-lg bg-[#0D7377] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0A5E61] disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] focus-visible:ring-offset-2"
            >
              {loadingCopilot
                ? 'Analyzing...'
                : copilotGuidance
                  ? 'Refresh Advisory'
                  : 'Generate Advisory'}
            </button>
          </div>

          {copilotError && (
            <div className="rounded-lg border border-[#C2412D]/30 bg-[#FEF2F0] px-3 py-2 text-xs text-[#C2412D]">
              {copilotError}
            </div>
          )}

          {!copilotGuidance ? (
            <p className="text-xs text-[#5C6F75] leading-relaxed">
              Generate a concise handoff summary, potential red-flag screen, and prioritisation rationale. Uses deterministic rule fallback if no LLM key is set, and enforces a safety floor so critical ESI tiers cannot be downgraded.
            </p>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-md border border-[#E5E2DC] bg-[#FFFFFF] px-2 py-0.5 font-display text-[10px] font-semibold uppercase text-[#5C6F75]">
                  {copilotGuidance.mode === 'llm-assisted'
                    ? `LLM (${copilotGuidance.providerLabel})`
                    : 'Rule Fallback'}
                </span>
                <span
                  className={`rounded-md border px-2 py-0.5 font-display text-[10px] font-semibold ${
                    ESI_META[copilotGuidance.advisoryEsiSuggestion].badgeClass
                  }`}
                >
                  Advisory {ESI_META[copilotGuidance.advisoryEsiSuggestion].shortLabel}
                </span>
                {copilotGuidance.safetyFloorPreserved && (
                  <span className="rounded-md border border-[#B45309]/25 bg-[#FEF8EC] px-2 py-0.5 font-display text-[10px] font-semibold text-[#B45309]">
                    Safety Floor Preserved
                  </span>
                )}
              </div>

              <p className="text-[#0F292E] leading-relaxed">{copilotGuidance.summary}</p>

              <div className="space-y-1">
                <p className="font-display font-semibold text-[#C2412D] flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Red Flags to Screen</span>
                </p>
                <ul className="list-disc pl-5 space-y-0.5 text-[#0F292E]">
                  {copilotGuidance.redFlags.map((flag, idx) => (
                    <li key={idx}>{flag}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1">
                <p className="font-display font-semibold text-[#0D7377]">
                  Advisory Steps
                </p>
                <ul className="list-disc pl-5 space-y-0.5 text-[#0F292E]">
                  {copilotGuidance.advisoryRecommendations.map((rec, idx) => (
                    <li key={idx}>{rec}</li>
                  ))}
                </ul>
              </div>

              <p className="text-[#5C6F75] leading-relaxed">
                <strong className="text-[#0F292E]">Prioritisation:</strong>{' '}
                {copilotGuidance.prioritisationExplanation}
              </p>

              <p className="text-[11px] text-[#5C6F75]">
                <strong className="text-[#0F292E]">Safety-Floor Guardrail:</strong>{' '}
                {copilotGuidance.safetyFloorPreserved
                  ? 'Active — advisory ESI was clamped to preserve the deterministic safety baseline.'
                  : 'Active — advisory suggestion aligns with or exceeds the deterministic safety baseline.'}
              </p>

              <p className="text-[11px] text-[#B45309]">{copilotGuidance.disclaimer}</p>
            </div>
          )}
        </section>

        {feedback && (
          <div
            role="status"
            className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
              feedback.type === 'ok'
                ? 'border-[#0D7377]/30 bg-[#F4FAFA] text-[#0D7377]'
                : 'border-[#C2412D]/30 bg-[#FEF2F0] text-[#C2412D]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        <form
          onSubmit={handleAssignSubmit}
          className="rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] p-4 space-y-3"
        >
          <div className="flex items-center gap-2 font-display text-xs font-semibold text-[#0F292E]">
            <BedDouble className="h-4 w-4 text-[#0D7377]" />
            <span>Assign Bed / Bay</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={selectedResourceId}
              onChange={(e) => setSelectedResourceId(e.target.value)}
              aria-label="Resource Pool"
              className="rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-2.5 py-2 text-xs text-[#0F292E] focus:border-[#0D7377] focus:outline-none"
            >
              {assignableResources.map((r) => (
                <option key={r.id} value={r.id} disabled={r.available <= 0}>
                  {r.label} ({r.available}/{r.total} free)
                </option>
              ))}
            </select>

            <input
              type="text"
              maxLength={80}
              value={locationLabel}
              onChange={(e) => setLocationLabel(e.target.value)}
              placeholder="Optional bay label (e.g. Bay 2)"
              className="rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-2.5 py-2 text-xs text-[#0F292E] placeholder-[#5C6F75]/75 focus:border-[#0D7377] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={assigningBed || !selectedResourceId}
            className="rounded-lg border border-[#0D7377] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#0D7377] hover:bg-[#0D7377] hover:text-white disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] focus-visible:ring-offset-2"
          >
            {assigningBed ? 'Assigning...' : 'Assign Resource'}
          </button>
        </form>

        <form
          onSubmit={handleOverrideSubmit}
          className="rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] p-4 space-y-3"
        >
          <div className="flex items-center gap-2 font-display text-xs font-semibold text-[#0F292E]">
            <ShieldCheck className="h-4 w-4 text-[#0D7377]" />
            <span>Human-Authorised Priority Override</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={esiLevel}
              onChange={(e) => setEsiLevel(Number(e.target.value) as EsiLevel)}
              aria-label="Authorised ESI Level"
              className="rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-2.5 py-2 text-xs text-[#0F292E] focus:border-[#0D7377] focus:outline-none"
            >
              <option value={1}>ESI 1 — Resuscitation</option>
              <option value={2}>ESI 2 — Emergent</option>
              <option value={3}>ESI 3 — Urgent</option>
              <option value={4}>ESI 4 — Less Urgent</option>
              <option value={5}>ESI 5 — Non-Urgent</option>
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as PatientStatus)}
              aria-label="Care Status"
              className="rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-2.5 py-2 text-xs text-[#0F292E] focus:border-[#0D7377] focus:outline-none"
            >
              <option value="Waiting">Waiting</option>
              <option value="Pending Bed">Pending Bed</option>
              <option value="In Treatment">In Treatment</option>
              <option value="Discharged">Discharged</option>
            </select>

            <input
              type="text"
              value={actor}
              onChange={(e) => setActor(e.target.value)}
              maxLength={80}
              aria-label="Authorising Clinician"
              className="rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-2.5 py-2 text-xs text-[#0F292E] focus:border-[#0D7377] focus:outline-none"
            />
          </div>

          <input
            type="text"
            required
            minLength={3}
            maxLength={300}
            value={overrideReason}
            onChange={(e) => setOverrideReason(e.target.value)}
            placeholder="Required clinical reason for priority or status change"
            className="w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 py-2 text-xs text-[#0F292E] placeholder-[#5C6F75]/75 focus:border-[#0D7377] focus:outline-none"
          />

          <button
            type="submit"
            disabled={savingTriage}
            className="rounded-lg bg-[#0D7377] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A5E61] disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] focus-visible:ring-offset-2"
          >
            {savingTriage ? 'Saving...' : 'Save Authorised Override'}
          </button>
        </form>
      </div>
    </div>
  );
}
