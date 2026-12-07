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
    badgeClass: 'bg-red-500/15 text-red-300 border-red-500/40',
    barClass: 'bg-red-500'
  },
  2: {
    label: 'ESI 2 — Emergent',
    shortLabel: 'ESI 2',
    description: 'High risk / severe distress',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
    barClass: 'bg-orange-500'
  },
  3: {
    label: 'ESI 3 — Urgent',
    shortLabel: 'ESI 3',
    description: 'Multiple diagnostics expected',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    barClass: 'bg-amber-400'
  },
  4: {
    label: 'ESI 4 — Less Urgent',
    shortLabel: 'ESI 4',
    description: 'Single resource evaluation',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
    barClass: 'bg-sky-400'
  },
  5: {
    label: 'ESI 5 — Non-Urgent',
    shortLabel: 'ESI 5',
    description: 'Routine / fast-track care',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    barClass: 'bg-emerald-400'
  }
};
