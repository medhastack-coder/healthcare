import { Bike, FlaskConical, Pill, Stethoscope, type LucideIcon } from 'lucide-react';
import type { BranchFacility } from '@/types/care';

export const FACILITIES: Record<BranchFacility, { label: string; icon: LucideIcon }> = {
  clinic: { label: 'Clinic', icon: Stethoscope },
  lab: { label: 'Lab', icon: FlaskConical },
  pharmacy: { label: 'Pharmacy', icon: Pill },
  'home-collection': { label: 'Home collection', icon: Bike },
};
export const FACILITY_KEYS = Object.keys(FACILITIES) as BranchFacility[];
