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
      accentClass: 'bg-[#0D7377]/10 text-[#0D7377]'
    },
    {
      label: 'Critical Cases',
      value: criticalCases,
      sublabel: 'ESI 1 & 2 priority',
      icon: ShieldAlert,
      accentClass: 'bg-[#C2412D]/10 text-[#C2412D]'
    },
    {
      label: 'Waiting',
      value: waitingPatients,
      sublabel: 'Awaiting bay or review',
      icon: Clock,
      accentClass: 'bg-[#B45309]/10 text-[#B45309]'
    },
    {
      label: 'Available Beds',
      value: availableBeds,
      sublabel: `Of ${totalBeds} ED, ICU & Trauma`,
      icon: BedDouble,
      accentClass: 'bg-[#0D7377]/10 text-[#0D7377]'
    }
  ];

  return (
    <section
      aria-label="Key Performance Indicators"
      className="grid grid-cols-2 xl:grid-cols-4 gap-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <article
            key={card.label}
            className="rounded-2xl border border-[#E5E2DC] bg-[#FFFFFF] px-5 py-4 shadow-[0_1px_2px_rgba(15,41,46,0.03)] flex items-start justify-between gap-3"
          >
            <div>
              <p className="font-display text-xs font-medium text-[#5C6F75]">
                {card.label}
              </p>
              <p className="mt-2 text-3xl font-semibold tracking-tight text-[#0F292E] tabular-nums font-mono leading-none">
                {card.value}
              </p>
              <p className="mt-2 text-xs text-[#5C6F75]">{card.sublabel}</p>
            </div>
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.accentClass}`}
            >
              <Icon className="h-4 w-4" />
            </div>
          </article>
        );
      })}
    </section>
  );
}
