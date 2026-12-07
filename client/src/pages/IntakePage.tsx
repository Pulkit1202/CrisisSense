import { CheckCircle2, ClipboardPlus, ShieldAlert, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api } from '../api/client';
import { ESI_META } from '../constants/esi';
import type { ArrivalMode, EmergencyAlert, TriagePatient } from '../types/dashboard';

interface IntakePageProps {
  onRegistered: () => Promise<void>;
  onSelectPatient: (patient: TriagePatient) => void;
  onGoToQueue: () => void;
}

const SYMPTOM_TAGS = [
  'Shortness of breath',
  'Chest pain',
  'Diaphoresis',
  'Fever / rigors',
  'Altered mental status',
  'Active bleeding',
  'Dizziness / syncope'
];

interface SyntheticPreset {
  label: string;
  name: string;
  age: string;
  sex: 'F' | 'M' | 'X';
  arrivalMode: ArrivalMode;
  chiefComplaint: string;
  symptoms: string[];
  hr: string;
  bpSystolic: string;
  bpDiastolic: string;
  spo2: string;
  respRate: string;
  tempC: string;
}

const SYNTHETIC_PRESETS: SyntheticPreset[] = [
  {
    label: 'Critical Chest Pain',
    name: 'Clara Dawson (Sim)',
    age: '64',
    sex: 'F',
    arrivalMode: 'Ambulance',
    chiefComplaint: 'Crushing chest pain radiating to left arm',
    symptoms: ['Chest pain', 'Shortness of breath', 'Diaphoresis'],
    hr: '134',
    bpSystolic: '86',
    bpDiastolic: '54',
    spo2: '88',
    respRate: '28',
    tempC: '36.7'
  },
  {
    label: 'Suspected Stroke',
    name: 'Robert Kim (Sim)',
    age: '71',
    sex: 'M',
    arrivalMode: 'Ambulance',
    chiefComplaint: 'Sudden facial droop and slurred speech',
    symptoms: ['Altered mental status', 'Dizziness / syncope'],
    hr: '92',
    bpSystolic: '182',
    bpDiastolic: '100',
    spo2: '96',
    respRate: '18',
    tempC: '37.0'
  },
  {
    label: 'Asthma Distress',
    name: 'Maya Lin (Sim)',
    age: '27',
    sex: 'F',
    arrivalMode: 'Walk-in',
    chiefComplaint: 'Progressive wheezing and respiratory distress',
    symptoms: ['Shortness of breath'],
    hr: '120',
    bpSystolic: '126',
    bpDiastolic: '78',
    spo2: '91',
    respRate: '26',
    tempC: '37.1'
  },
  {
    label: 'Minor Laceration',
    name: 'Samir Rao (Sim)',
    age: '31',
    sex: 'M',
    arrivalMode: 'Walk-in',
    chiefComplaint: 'Superficial hand laceration, bleeding controlled',
    symptoms: [],
    hr: '76',
    bpSystolic: '120',
    bpDiastolic: '76',
    spo2: '99',
    respRate: '15',
    tempC: '36.6'
  }
];

export function IntakePage({
  onRegistered,
  onSelectPatient,
  onGoToQueue
}: IntakePageProps) {
  const [name, setName] = useState('');
  const [age, setAge] = useState('45');
  const [sex, setSex] = useState<'F' | 'M' | 'X'>('F');
  const [arrivalMode, setArrivalMode] = useState<ArrivalMode>('Walk-in');
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [symptomNotes, setSymptomNotes] = useState('');
  const [hr, setHr] = useState('84');
  const [bpSystolic, setBpSystolic] = useState('122');
  const [bpDiastolic, setBpDiastolic] = useState('78');
  const [spo2, setSpo2] = useState('98');
  const [respRate, setRespRate] = useState('16');
  const [tempC, setTempC] = useState('37.0');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<{
    patient: TriagePatient;
    createdAlert: EmergencyAlert | null;
  } | null>(null);

  function applyPreset(preset: SyntheticPreset) {
    setName(preset.name);
    setAge(preset.age);
    setSex(preset.sex);
    setArrivalMode(preset.arrivalMode);
    setChiefComplaint(preset.chiefComplaint);
    setSelectedSymptoms(preset.symptoms);
    setSymptomNotes('');
    setHr(preset.hr);
    setBpSystolic(preset.bpSystolic);
    setBpDiastolic(preset.bpDiastolic);
    setSpo2(preset.spo2);
    setRespRate(preset.respRate);
    setTempC(preset.tempC);
    setSubmitError(null);
  }

  function toggleSymptom(tag: string) {
    setSelectedSymptoms((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    const symptomList = [
      ...selectedSymptoms,
      ...(symptomNotes.trim() ? [symptomNotes.trim()] : [])
    ];
    const combinedComplaint =
      symptomList.length > 0
        ? `${chiefComplaint.trim()} (Symptoms: ${symptomList.join(', ')})`
        : chiefComplaint.trim();

    try {
      const result = await api.registerPatient({
        name: name.trim(),
        age: Number(age),
        sex,
        arrivalMode,
        chiefComplaint: combinedComplaint,
        vitals: {
          hr: Number(hr),
          bpSystolic: Number(bpSystolic),
          bpDiastolic: Number(bpDiastolic),
          spo2: Number(spo2),
          respRate: Number(respRate),
          tempC: Number(tempC)
        }
      });

      setLastResult(result);
      await onRegistered();
      setName('');
      setChiefComplaint('');
      setSelectedSymptoms([]);
      setSymptomNotes('');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to register synthetic patient.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-slate-800 bg-slate-900 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <ClipboardPlus className="h-4 w-4 text-cyan-300" />
              <h2 className="text-base font-semibold text-white">
                Patient Registration &amp; Triage Intake
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Submit synthetic arrival demographics, symptoms, and vital signs. Illustrative prototype rules suggest an initial ESI tier pending clinician sign-off.
            </p>
          </div>
        </div>

        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200 flex items-center gap-2 mb-4">
          <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0" />
          <span>
            Enter synthetic test cases only — never real patient names or protected health information.
          </span>
        </div>

        <div className="mb-5">
          <p className="text-xs font-medium text-slate-400 mb-2 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
            <span>Quick-Fill Synthetic Scenarios:</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {SYNTHETIC_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/50 hover:bg-slate-800"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="block text-xs">
              <span className="font-medium text-slate-300">Synthetic Name *</span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Alex Mercer (Sim)"
                className="mt-1.5 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="font-medium text-slate-300">Age (years) *</span>
              <input
                type="number"
                required
                min={0}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="font-medium text-slate-300">Sex *</span>
              <select
                value={sex}
                onChange={(e) => setSex(e.target.value as 'F' | 'M' | 'X')}
                className="mt-1.5 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="F">Female (F)</option>
                <option value="M">Male (M)</option>
                <option value="X">Other / Unspecified (X)</option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="font-medium text-slate-300">Arrival Mode *</span>
              <select
                value={arrivalMode}
                onChange={(e) => setArrivalMode(e.target.value as ArrivalMode)}
                className="mt-1.5 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="Walk-in">Walk-in</option>
                <option value="Ambulance">Ambulance</option>
                <option value="Air Ambulance">Air Ambulance</option>
                <option value="Transfer">Transfer</option>
              </select>
            </label>
          </div>

          <div className="space-y-3">
            <label className="block text-xs">
              <span className="font-medium text-slate-300">Chief Complaint *</span>
              <input
                type="text"
                required
                minLength={3}
                maxLength={300}
                value={chiefComplaint}
                onChange={(e) => setChiefComplaint(e.target.value)}
                placeholder="Primary reason for emergency presentation"
                className="mt-1.5 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </label>

            <div>
              <span className="block text-xs font-medium text-slate-300 mb-2">
                Observed Symptoms (Optional)
              </span>
              <div className="flex flex-wrap gap-2 mb-2.5">
                {SYMPTOM_TAGS.map((tag) => {
                  const active = selectedSymptoms.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleSymptom(tag)}
                      aria-pressed={active}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                        active
                          ? 'border-cyan-500/60 bg-cyan-500/20 text-cyan-200'
                          : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                maxLength={120}
                value={symptomNotes}
                onChange={(e) => setSymptomNotes(e.target.value)}
                placeholder="Additional symptom notes (e.g. onset 30 min ago)"
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              Initial Vital Signs
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <label className="block text-xs">
                <span className="text-slate-300">HR (bpm)</span>
                <input
                  type="number"
                  required
                  min={20}
                  max={260}
                  value={hr}
                  onChange={(e) => setHr(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm font-mono text-white focus:border-cyan-500 focus:outline-none"
                />
              </label>

              <label className="block text-xs">
                <span className="text-slate-300">BP Systolic</span>
                <input
                  type="number"
                  required
                  min={40}
                  max={300}
                  value={bpSystolic}
                  onChange={(e) => setBpSystolic(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm font-mono text-white focus:border-cyan-500 focus:outline-none"
                />
              </label>

              <label className="block text-xs">
                <span className="text-slate-300">BP Diastolic</span>
                <input
                  type="number"
                  required
                  min={20}
                  max={200}
                  value={bpDiastolic}
                  onChange={(e) => setBpDiastolic(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm font-mono text-white focus:border-cyan-500 focus:outline-none"
                />
              </label>

              <label className="block text-xs">
                <span className="text-slate-300">SpO2 (%)</span>
                <input
                  type="number"
                  required
                  min={40}
                  max={100}
                  value={spo2}
                  onChange={(e) => setSpo2(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm font-mono text-white focus:border-cyan-500 focus:outline-none"
                />
              </label>

              <label className="block text-xs">
                <span className="text-slate-300">Resp Rate (/m)</span>
                <input
                  type="number"
                  required
                  min={4}
                  max={70}
                  value={respRate}
                  onChange={(e) => setRespRate(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm font-mono text-white focus:border-cyan-500 focus:outline-none"
                />
              </label>

              <label className="block text-xs">
                <span className="text-slate-300">Temp (C)</span>
                <input
                  type="number"
                  step="0.1"
                  required
                  min={30}
                  max={44}
                  value={tempC}
                  onChange={(e) => setTempC(e.target.value)}
                  className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-2 text-sm font-mono text-white focus:border-cyan-500 focus:outline-none"
                />
              </label>
            </div>
          </div>

          {submitError && (
            <div
              role="alert"
              className="rounded-md border border-red-500/40 bg-red-950/50 px-3 py-2 text-xs text-red-200"
            >
              {submitError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
            <p className="text-[11px] text-slate-400">
              Illustrative scoring is non-validated prototype logic; clinicians may override priority at any time.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md border border-cyan-500/50 bg-cyan-500/20 px-4 py-2 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/30 disabled:opacity-50"
            >
              {submitting ? 'Registering Case...' : 'Register Synthetic Patient'}
            </button>
          </div>
        </form>
      </section>

      {lastResult && (
        <section className="rounded-lg border border-emerald-500/35 bg-emerald-950/20 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>
                Registered {lastResult.patient.name} ({lastResult.patient.mrn})
              </span>
              <span
                className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${
                  ESI_META[lastResult.patient.esiLevel].badgeClass
                }`}
              >
                {ESI_META[lastResult.patient.esiLevel].shortLabel}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectPatient(lastResult.patient)}
                className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                Review / Assign Bay
              </button>
              <button
                type="button"
                onClick={onGoToQueue}
                className="rounded-md border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25"
              >
                Open Triage Queue
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-300">{lastResult.patient.priorityRationale}</p>

          {lastResult.createdAlert && (
            <p className="text-xs text-red-200 rounded border border-red-500/40 bg-red-950/40 px-3 py-2">
              Auto-Alert Triggered: <strong>{lastResult.createdAlert.title}</strong>
            </p>
          )}
        </section>
      )}
    </div>
  );
}
