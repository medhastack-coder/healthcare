import type { LabOrder, LabStage, PharmacyOrder, PharmacyStage, VisitType } from '@/types/care';

/** The lab process, in order. `action` is the button that moves an order into that stage. */
export const LAB_STAGES: { key: LabStage; label: string; short: string; action: string; patientText: string }[] = [
  { key: 'booked', label: 'Order booked', short: 'Booked', action: 'Book', patientText: 'We have your booking' },
  { key: 'assigned', label: 'Phlebotomist assigned', short: 'Assigned', action: 'Assign', patientText: 'Your phlebotomist is confirmed' },
  { key: 'on_the_way', label: 'On the way to patient', short: 'On the way', action: 'Start trip', patientText: 'Your phlebotomist is on the way' },
  { key: 'collected', label: 'Sample collected', short: 'Collected', action: 'Mark sample collected', patientText: 'Your sample has been taken' },
  { key: 'at_lab', label: 'Received at lab', short: 'At lab', action: 'Receive at lab', patientText: 'Your sample reached the lab' },
  { key: 'processing', label: 'Testing in progress', short: 'Testing', action: 'Start testing', patientText: 'Your sample is being tested' },
  { key: 'report_ready', label: 'Report verified', short: 'Report ready', action: 'Enter results', patientText: 'Your report is ready to view' },
  { key: 'delivered', label: 'Report sent to patient', short: 'Sent', action: 'Send to patient', patientText: 'Report sent on WhatsApp and email' },
];

export const labStage = (key: LabStage) => LAB_STAGES.find((s) => s.key === key)!;

/** One line telling the patient where their order is */
export const stageSummary = (o: Pick<LabOrder, 'stage' | 'cancelled'>) => (o.cancelled ? 'This order was cancelled' : labStage(o.stage).patientText);

/** Patients who walk in to a branch skip the home-visit stages. */
export const stagesFor = (visit: VisitType) => (visit === 'home' ? LAB_STAGES : LAB_STAGES.filter((s) => s.key !== 'assigned' && s.key !== 'on_the_way'));

export function nextLabStage(o: Pick<LabOrder, 'visit' | 'stage' | 'cancelled'>) {
  if (o.cancelled) return null;
  const stages = stagesFor(o.visit);
  return stages[stages.findIndex((s) => s.key === o.stage) + 1] ?? null;
}

/** Stages a phlebotomist may move their own visits into */
export const FIELD_STAGES: LabStage[] = ['on_the_way', 'collected', 'at_lab'];

export const PHARMACY_STAGES: Record<PharmacyStage, { label: string; action: string }> = {
  placed: { label: 'Order placed', action: 'Place' },
  rx_review: { label: 'Checking prescription', action: 'Check prescription' },
  packed: { label: 'Packed', action: 'Pack order' },
  out_for_delivery: { label: 'Out for delivery', action: 'Send out' },
  fulfilled: { label: 'Delivered', action: 'Mark delivered' },
  cancelled: { label: 'Cancelled', action: 'Cancel' },
};

export function pharmacyFlow(o: Pick<PharmacyOrder, 'needsRx' | 'fulfilment'>): PharmacyStage[] {
  return ['placed', ...(o.needsRx ? (['rx_review'] as const) : []), 'packed', ...(o.fulfilment === 'delivery' ? (['out_for_delivery'] as const) : []), 'fulfilled'];
}

export function nextPharmacyStage(o: Pick<PharmacyOrder, 'needsRx' | 'fulfilment' | 'stage'>): PharmacyStage | null {
  if (o.stage === 'cancelled') return null;
  const flow = pharmacyFlow(o);
  return flow[flow.indexOf(o.stage) + 1] ?? null;
}
