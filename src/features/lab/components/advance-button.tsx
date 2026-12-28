import { useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { FIELD_STAGES, nextLabStage } from '@/lib/care-flow';
import type { LabOrder } from '@/types/care';
import { useAdvanceLabOrder } from '../hooks';
import { STAGE_ICONS } from '../stage-icons';
import { ResultsDialog } from './results-dialog';

/**
 * The one button that moves an order to its next stage. Renders nothing when
 * there is no next step for this user, or when a phlebotomist must be chosen first.
 */
export function AdvanceButton({ order, fieldOnly, ...props }: { order: LabOrder; fieldOnly?: boolean } & Omit<ButtonProps, 'children' | 'onClick'>) {
  const advance = useAdvanceLabOrder();
  const [checking, setChecking] = useState(false);
  const next = nextLabStage(order);
  if (!next || next.key === 'assigned' || (fieldOnly && !FIELD_STAGES.includes(next.key))) return null;
  const Icon = STAGE_ICONS[next.key];
  return (
    <>
      <Button {...props} disabled={advance.isPending} onClick={() => (next.key === 'report_ready' ? setChecking(true) : advance.mutate({ id: order.id }))}>
        {advance.isPending ? <LoaderCircle className="animate-spin" /> : <Icon />}
        {fieldOnly && next.key === 'at_lab' ? 'Hand over at lab' : next.action}
      </Button>
      {next.key === 'report_ready' && <ResultsDialog order={order} open={checking} onClose={() => setChecking(false)} />}
    </>
  );
}
