import { BedDouble, Clock, ShieldAlert, Users } from 'lucide-react';
import type { HospitalResource, TriagePatient } from '../types/dashboard';

interface KpiCardsProps {
  patients: TriagePatient[];
  resources: HospitalResource[];
}

export function KpiCards({ patients, resources }: KpiCardsProps) {
  const totalPatients = patients.length;
  const criticalCases = patients.filter((p) => p.esiLevel <= 2).length;
  const waitingPatients = patients.filter((p) => p.status !== 'In Treatment').length;

  const bedResources = resources.filter(
    (r) => r.category === 'ed_beds' || r.category === 'icu_beds' || r.category === 'trauma_bays'
  );
  const availableBeds = bedResources.reduce((sum, item) => sum + item.available, 0);
  const totalBeds = bedResources.reduce((sum, item) => sum + item.total, 0);

  const cards = [
    {
      label: 'Total Patients',
      value: totalPatients,
      sublabel: `${patients.filter((p) => p.status === 'In Treatment').length} currently in treatment`,
      icon: Users,
      accent: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10'
    },
    {
      label: 'Critical Cases',
      value: criticalCases,
      sublabel: 'ESI 1 & ESI 2 priority tier',
      icon: ShieldAlert,
      accent: 'text-red-300 border-red-500/35 bg-red-500/10'
    },
    {
      label: 'Waiting Patients',
      value: waitingPatients,
      sublabel: 'Awaiting bay or initial clinician',
      icon: Clock,
      accent: 'text-amber-300 border-amber-500/35 bg-amber-500/10'
    },
    {
      label: 'Available Beds',
      value: availableBeds,
      sublabel: `Of ${totalBeds} ED, ICU & Trauma beds`,
      icon: BedDouble,
      accent: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10'
    }
  ];

  return (
    <section aria-label="Key Performance Indicators" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article
            key={card.label}
            className="rounded-lg border border-slate-800 bg-slate-900 p-4 flex items-start justify-between gap-3"
          >
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                {card.label}
              </p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-white tabular-nums">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-400">{card.sublabel}</p>
            </div>
            <div className={`rounded-md border p-2 ${card.accent}`}>
              <Icon className="h-4 w-4" />
            </div>
          </article>
        );
      })}
    </section>
  );
}
