import { UtensilsCrossed } from 'lucide-react';
import { formatTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { LabOrder } from '@/types/care';
import { useUiStore } from '@/stores/ui-store';
import { AdvanceButton } from './advance-button';
import { LabStageBadge } from './stage-badge';

/** One stop on a phlebotomist's round. */
export function VisitStop({ order: o, last }: { order: LabOrder; last: boolean }) {
  const open = useUiStore((s) => s.openLabOrder);
  const visited = !['booked', 'assigned', 'on_the_way'].includes(o.stage);
  return (
    <li className="relative flex gap-3 pb-5 last:pb-0">
      {!last && <span className="absolute left-[5px] top-4 h-full w-px bg-border" />}
      <span className={cn('relative mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-primary', visited ? 'bg-primary' : o.stage === 'on_the_way' ? 'bg-warning' : 'bg-background')} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold tabular-nums">{formatTime(o.slotStart)}</p>
          <LabStageBadge order={o} />
        </div>
        <button onClick={() => open(o.id)} className="mt-0.5 text-left text-sm font-semibold hover:underline">
          {o.patient.name}
        </button>
        <p className="text-xs text-muted-foreground">
          {o.address}, {o.pincode}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs">
          {o.tests.map((t) => t.name).join(', ')}
          {o.fasting && (
            <span className="inline-flex items-center gap-1 font-medium">
              <UtensilsCrossed className="size-3" />
              Fasting
            </span>
          )}
        </p>
        <div className="mt-2 empty:hidden">
          <AdvanceButton order={o} fieldOnly size="sm" variant="outline" />
        </div>
      </div>
    </li>
  );
}
