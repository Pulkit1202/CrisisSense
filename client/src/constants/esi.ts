import type { EsiLevel } from '../types/dashboard';

export const ESI_META: Record<
  EsiLevel,
  {
    label: string;
    shortLabel: string;
    description: string;
    badgeClass: string;
    barClass: string;
  }
> = {
  1: {
    label: 'ESI 1 — Resuscitation',
    shortLabel: 'ESI 1',
    description: 'Immediate life-saving intervention',
    badgeClass: 'bg-[#C2412D]/10 text-[#C2412D] border-[#C2412D]/25',
    barClass: 'bg-[#C2412D]'
  },
  2: {
    label: 'ESI 2 — Emergent',
    shortLabel: 'ESI 2',
    description: 'High risk / severe distress',
    badgeClass: 'bg-[#B45309]/10 text-[#B45309] border-[#B45309]/25',
    barClass: 'bg-[#B45309]'
  },
  3: {
    label: 'ESI 3 — Urgent',
    shortLabel: 'ESI 3',
    description: 'Multiple diagnostics expected',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    barClass: 'bg-amber-600'
  },
  4: {
    label: 'ESI 4 — Less Urgent',
    shortLabel: 'ESI 4',
    description: 'Single resource evaluation',
    badgeClass: 'bg-[#0D7377]/10 text-[#0D7377] border-[#0D7377]/25',
    barClass: 'bg-[#0D7377]'
  },
  5: {
    label: 'ESI 5 — Non-Urgent',
    shortLabel: 'ESI 5',
    description: 'Routine / fast-track care',
    badgeClass: 'bg-[#F7F6F2] text-[#5C6F75] border-[#E5E2DC]',
    barClass: 'bg-[#5C6F75]'
  }
};
