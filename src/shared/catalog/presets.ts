import { SeverityOption, TicketStatus } from '../types';

export type DefectIconKey =
  | 'pothole'
  | 'flooding'
  | 'bridge'
  | 'streetlight'
  | 'pole'
  | 'building'
  | 'obstruction'
  | 'signage'
  | 'other';

export interface DefectCategoryItem {
  value: string;
  shortLabel: string;
  icon: DefectIconKey;
}

export const DEFECT_CATEGORY_ITEMS: DefectCategoryItem[] = [
  {
    value: 'Pothole / Pavement Failure',
    shortLabel: 'Pothole / Road',
    icon: 'pothole'
  },
  {
    value: 'Clogged Drainage / Flooding',
    shortLabel: 'Drainage / Flood',
    icon: 'flooding'
  },
  {
    value: 'Bridge / Slope Damage',
    shortLabel: 'Bridge / Slope',
    icon: 'bridge'
  },
  {
    value: 'Broken Streetlight',
    shortLabel: 'Streetlight',
    icon: 'streetlight'
  },
  {
    value: 'Leaning / Damaged Utility Pole',
    shortLabel: 'Utility Pole',
    icon: 'pole'
  },
  {
    value: 'Public Building / Facility Damage',
    shortLabel: 'Building / Facility',
    icon: 'building'
  },
  {
    value: 'Fallen Tree / Road Obstruction',
    shortLabel: 'Road Obstruction',
    icon: 'obstruction'
  },
  {
    value: 'Damaged Signage / Guardrail',
    shortLabel: 'Signage / Guardrail',
    icon: 'signage'
  },
  {
    value: 'Other Infrastructure Defect',
    shortLabel: 'Other Defect',
    icon: 'other'
  }
];

export const DEFECT_CATEGORIES: string[] = DEFECT_CATEGORY_ITEMS.map((item) => item.value);

export const SEVERITY_OPTIONS: SeverityOption[] = [
  {
    id: 'low',
    label: 'Passable',
    badgeBg: 'bg-slate-100 text-slate-800 border-slate-300'
  },
  {
    id: 'medium',
    label: 'One-Lane',
    badgeBg: 'bg-amber-50 text-amber-800 border-amber-300'
  },
  {
    id: 'high',
    label: 'Impassable',
    badgeBg: 'bg-red-50 text-red-800 border-red-300'
  }
];

export const TICKET_STATUSES: TicketStatus[] = [
  'Submitted',
  'Verified',
  'Crew Dispatched',
  'Resolved'
];
