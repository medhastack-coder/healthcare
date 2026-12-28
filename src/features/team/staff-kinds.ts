import type { StaffKind } from '@/types/domain';

export const STAFF_KINDS: Record<StaffKind, { label: string; plural: string }> = {
  doctor: { label: 'Doctor', plural: 'Doctors' },
  phlebotomist: { label: 'Home collection', plural: 'Phlebotomists' },
  lab: { label: 'Lab', plural: 'Lab' },
  pharmacy: { label: 'Pharmacy', plural: 'Pharmacy' },
  'front-desk': { label: 'Front desk', plural: 'Front desk' },
};
