import { NativeSelect } from '@/components/ui/input';
import { useTeam } from '@/features/team/hooks';
import type { LabOrder } from '@/types/care';
import { useAssignPhlebotomist } from '../hooks';

/** Assigns or reassigns a home visit. People at the order's own branch come first. */
export function PhlebotomistSelect({ order, className }: { order: LabOrder; className?: string }) {
  const team = useTeam();
  const assign = useAssignPhlebotomist();
  const people = (team.data ?? []).filter((t) => t.kind === 'phlebotomist').sort((a, b) => Number(b.branch.id === order.branch.id) - Number(a.branch.id === order.branch.id));
  return (
    <NativeSelect aria-label={`Phlebotomist for ${order.patient.name}`} className={className} value={order.phlebotomist?.id ?? ''} disabled={assign.isPending || !team.data} onChange={(e) => assign.mutate({ id: order.id, phlebotomistId: e.target.value })}>
      <option value="" disabled>
        Assign a phlebotomist
      </option>
      {people.map((t) => (
        <option key={t.id} value={t.id}>
          {t.name}, {t.branch.name}
        </option>
      ))}
    </NativeSelect>
  );
}
