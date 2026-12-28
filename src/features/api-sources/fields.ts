import type { AppointmentField } from '@/types/care';

export const FIELDS: { key: AppointmentField; label: string; required: boolean; example: string }[] = [
  { key: 'externalId', label: 'Their booking ID', required: true, example: 'id' },
  { key: 'patientName', label: 'Patient name', required: true, example: 'patient.name' },
  { key: 'phone', label: 'Phone', required: false, example: 'patient.phone' },
  { key: 'service', label: 'Service', required: true, example: 'department' },
  { key: 'doctor', label: 'Doctor', required: false, example: 'doctor.name' },
  { key: 'start', label: 'Start time', required: true, example: 'scheduled_at' },
];
