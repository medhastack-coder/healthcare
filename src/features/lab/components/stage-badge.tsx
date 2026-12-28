import { StatusBadge } from '@/components/status-badge';
import { labStage } from '@/lib/care-flow';
import type { LabOrder } from '@/types/care';

export function LabStageBadge({ order }: { order: Pick<LabOrder, 'stage' | 'cancelled'> }) {
  return order.cancelled ? <StatusBadge status="cancelled" /> : <StatusBadge status={order.stage} label={labStage(order.stage).short} />;
}
