import { ShieldAlert, Sparkles, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../api/client';
import type { ArrivalMode, TriagePatient } from '../types/dashboard';

interface IntakeModalProps {
  open: boolean;
  onClose: () => void;
  onRegistered: (patient: TriagePatient) => Promise<void>;
}

const SYMPTOM_TAGS = [
  'Shortness of breath',
  'Chest pain',
  'Diaphoresis',
  'Fever / rigors',
  'Altered mental status',
  'Active bleeding'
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

const PRESETS: SyntheticPreset[] = [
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
    symptoms: ['Altered mental status'],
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

export function IntakeModal({ open, onClose, onRegistered }: IntakeModalProps) {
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
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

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
    setError(null);
  }

  function toggleSymptom(tag: string) {
    setSelectedSymptoms((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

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

      setName('');
      setChiefComplaint('');
      setSelectedSymptoms([]);
      setSymptomNotes('');
      await onRegistered(result.patient);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to register synthetic patient.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Register Synthetic Patient"
    >
      <div
        className="fixed inset-0 bg-[#0F292E]/25 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-xl bg-[#FFFFFF] border-l border-[#E5E2DC] shadow-2xl h-full overflow-y-auto p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E2DC] pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F292E]">
              Register Synthetic Patient
            </h2>
            <p className="text-xs text-[#5C6F75] mt-0.5">
              Intake demographics, symptoms, and vitals. Illustrative rules assign an initial advisory ESI tier.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] p-1.5 text-[#5C6F75] hover:text-[#0F292E] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] focus-visible:ring-offset-2"
            aria-label="Close patient registration modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl border border-[#E5E2DC] bg-[#FBF6EC] px-3.5 py-2.5 text-xs text-[#B45309] flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>Simulated Triage Data — Not for Clinical Use. Enter synthetic cases only.</span>
        </div>

        <div>
          <p className="font-display text-[11px] font-semibold text-[#5C6F75] mb-2 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#0D7377]" />
            <span>Demo Presets</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className="rounded-full border border-[#E5E2DC] bg-[#F7F6F2] px-3 py-1 text-xs font-medium text-[#0F292E] hover:border-[#0D7377] hover:text-[#0D7377] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] focus-visible:ring-offset-2"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block text-xs">
              <span className="font-medium text-[#0F292E]">Synthetic Name *</span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Alex Mercer (Sim)"
                className="mt-1.5 w-full rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] px-3 py-2 text-sm text-[#0F292E] placeholder-[#5C6F75]/75 focus:bg-[#FFFFFF] focus:border-[#0D7377] focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs">
                <span className="font-medium text-[#0F292E]">Age *</span>
                <input
                  type="number"
                  required
                  min={0}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] px-3 py-2 text-sm font-mono text-[#0F292E] focus:bg-[#FFFFFF] focus:border-[#0D7377] focus:outline-none"
                />
              </label>

              <label className="block text-xs">
                <span className="font-medium text-[#0F292E]">Sex *</span>
                <select
                  value={sex}
                  onChange={(e) => setSex(e.target.value as 'F' | 'M' | 'X')}
                  className="mt-1.5 w-full rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] px-2.5 py-2 text-sm text-[#0F292E] focus:bg-[#FFFFFF] focus:border-[#0D7377] focus:outline-none"
                >
                  <option value="F">F</option>
                  <option value="M">M</option>
                  <option value="X">X</option>
                </select>
              </label>
            </div>
          </div>

          <label className="block text-xs">
            <span className="font-medium text-[#0F292E]">Arrival Mode *</span>
            <select
              value={arrivalMode}
              onChange={(e) => setArrivalMode(e.target.value as ArrivalMode)}
              className="mt-1.5 w-full rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] px-3 py-2 text-sm text-[#0F292E] focus:bg-[#FFFFFF] focus:border-[#0D7377] focus:outline-none"
            >
              <option value="Walk-in">Walk-in</option>
              <option value="Ambulance">Ambulance</option>
              <option value="Air Ambulance">Air Ambulance</option>
              <option value="Transfer">Transfer</option>
            </select>
          </label>

          <label className="block text-xs">
            <span className="font-medium text-[#0F292E]">Chief Complaint *</span>
            <input
              type="text"
              required
              minLength={3}
              maxLength={300}
              value={chiefComplaint}
              onChange={(e) => setChiefComplaint(e.target.value)}
              placeholder="Primary reason for emergency presentation"
              className="mt-1.5 w-full rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] px-3 py-2 text-sm text-[#0F292E] placeholder-[#5C6F75]/75 focus:bg-[#FFFFFF] focus:border-[#0D7377] focus:outline-none"
            />
          </label>

          <div>
            <span className="block text-xs font-medium text-[#0F292E] mb-2">
              Symptoms (Optional)
            </span>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {SYMPTOM_TAGS.map((tag) => {
                const active = selectedSymptoms.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleSymptom(tag)}
                    aria-pressed={active}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] focus-visible:ring-offset-2 ${
                      active
                        ? 'border-[#0D7377] bg-[#0D7377]/10 text-[#0D7377]'
                        : 'border-[#E5E2DC] bg-[#F7F6F2] text-[#5C6F75] hover:text-[#0F292E]'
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
              placeholder="Additional symptom notes"
              className="w-full rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] px-3 py-2 text-xs text-[#0F292E] placeholder-[#5C6F75]/75 focus:bg-[#FFFFFF] focus:border-[#0D7377] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#0F292E] mb-2">
              Vital Signs *
            </span>
            <div className="grid grid-cols-3 gap-2.5">
              <label className="block text-[11px] text-[#5C6F75]">
                HR (bpm)
                <input
                  type="number"
                  required
                  min={20}
                  max={260}
                  value={hr}
                  onChange={(e) => setHr(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] px-2.5 py-1.5 text-sm font-mono text-[#0F292E] focus:bg-[#FFFFFF] focus:border-[#0D7377] focus:outline-none"
                />
              </label>
              <label className="block text-[11px] text-[#5C6F75]">
                BP Sys
                <input
                  type="number"
                  required
                  min={40}
                  max={300}
                  value={bpSystolic}
                  onChange={(e) => setBpSystolic(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] px-2.5 py-1.5 text-sm font-mono text-[#0F292E] focus:bg-[#FFFFFF] focus:border-[#0D7377] focus:outline-none"
                />
              </label>
              <label className="block text-[11px] text-[#5C6F75]">
                BP Dia
                <input
                  type="number"
                  required
                  min={20}
                  max={200}
                  value={bpDiastolic}
                  onChange={(e) => setBpDiastolic(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] px-2.5 py-1.5 text-sm font-mono text-[#0F292E] focus:bg-[#FFFFFF] focus:border-[#0D7377] focus:outline-none"
                />
              </label>
              <label className="block text-[11px] text-[#5C6F75]">
                SpO2 (%)
                <input
                  type="number"
                  required
                  min={40}
                  max={100}
                  value={spo2}
                  onChange={(e) => setSpo2(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] px-2.5 py-1.5 text-sm font-mono text-[#0F292E] focus:bg-[#FFFFFF] focus:border-[#0D7377] focus:outline-none"
                />
              </label>
              <label className="block text-[11px] text-[#5C6F75]">
                RR (/min)
                <input
                  type="number"
                  required
                  min={4}
                  max={70}
                  value={respRate}
                  onChange={(e) => setRespRate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] px-2.5 py-1.5 text-sm font-mono text-[#0F292E] focus:bg-[#FFFFFF] focus:border-[#0D7377] focus:outline-none"
                />
              </label>
              <label className="block text-[11px] text-[#5C6F75]">
                Temp (C)
                <input
                  type="number"
                  step="0.1"
                  required
                  min={30}
                  max={44}
                  value={tempC}
                  onChange={(e) => setTempC(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] px-2.5 py-1.5 text-sm font-mono text-[#0F292E] focus:bg-[#FFFFFF] focus:border-[#0D7377] focus:outline-none"
                />
              </label>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#C2412D]/30 bg-[#FEF2F0] px-3.5 py-2.5 text-xs text-[#C2412D]"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#E5E2DC]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#5C6F75] hover:bg-[#F7F6F2] hover:text-[#0F292E] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] focus-visible:ring-offset-2"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#0D7377] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A5E61] disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D7377] focus-visible:ring-offset-2"
            >
              {submitting ? 'Registering...' : 'Register Patient'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
