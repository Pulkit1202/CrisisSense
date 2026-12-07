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
  const inTreatmentCount = patients.filter((p) => p.status === 'In Treatment').length;

  const bedResources = resources.filter(
    (r) => r.category === 'ed_beds' || r.category === 'icu_beds' || r.category === 'trauma_bays'
  );
  const availableBeds = bedResources.reduce((sum, item) => sum + item.available, 0);
  const totalBeds = bedResources.reduce((sum, item) => sum + item.total, 0);

  const cards = [
    {
      label: 'Total Patients',
      value: totalPatients,
      sublabel: `${inTreatmentCount} in treatment`,
      icon: Users,
      iconColor: 'text-cyan-400'
    },
    {
      label: 'Critical Cases',
      value: criticalCases,
      sublabel: 'ESI 1 & 2 priority',
      icon: ShieldAlert,
      iconColor: 'text-rose-400'
    },
    {
      label: 'Waiting Patients',
      value: waitingPatients,
      sublabel: 'Awaiting bay or review',
      icon: Clock,
      iconColor: 'text-amber-400'
    },
    {
      label: 'Available Beds',
      value: availableBeds,
      sublabel: `Of ${totalBeds} ED, ICU & Trauma`,
      icon: BedDouble,
      iconColor: 'text-emerald-400'
    }
  ];

  return (
    <section
      aria-label="Key Performance Indicators"
      className="grid grid-cols-2 xl:grid-cols-4 gap-3.5"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article
            key={card.label}
            className="rounded-xl border border-slate-800/80 bg-[#0f1623] px-4 py-3.5 flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-medium text-slate-400">{card.label}</p>
              <p className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-white tabular-nums font-mono">
                {card.value}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">{card.sublabel}</p>
            </div>
            <Icon className={`h-5 w-5 shrink-0 ${card.iconColor}`} />
          </article>
        );
      })}
    </section>
  );
}
