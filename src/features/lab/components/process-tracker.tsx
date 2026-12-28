import { Check, X } from 'lucide-react';
import { formatDate, formatTime } from '@/lib/format';
import { stagesFor } from '@/lib/care-flow';
import { cn } from '@/lib/utils';
import type { LabOrder } from '@/types/care';
import { STAGE_ICONS } from '../stage-icons';

/** Vertical list of every stage for one order: what's done, by whom and when, and what's left. */
export function ProcessTracker({ order, forPatient }: { order: LabOrder; forPatient?: boolean }) {
  const stages = stagesFor(order.visit);
  const current = stages.findIndex((s) => s.key === order.stage);
  const cancelled = order.history.find((h) => h.stage === 'cancelled');
  const shown = cancelled ? stages.slice(0, current + 1) : stages;

  return (
    <ol>
      {shown.map((s, i) => {
        const Icon = STAGE_ICONS[s.key];
        const done = i <= current;
        const entry = order.history.find((h) => h.stage === s.key);
        const last = i === shown.length - 1 && !cancelled;
        return (
          <li key={s.key} className="relative flex gap-3 pb-4 last:pb-0" aria-current={i === current ? 'step' : undefined}>
            {!last && <span className={cn('absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-0.5', i < current || cancelled ? 'bg-primary' : 'bg-border')} />}
            <span className={cn('grid size-7 shrink-0 place-items-center rounded-full border-2', done ? 'border-primary bg-primary text-primary-foreground' : 'text-muted-foreground')}>{i < current ? <Check className="size-3.5" /> : <Icon className="size-3.5" />}</span>
            <div className="min-w-0 pt-0.5">
              <p className={cn('text-sm', done ? 'font-semibold' : 'text-muted-foreground')}>{forPatient ? (done ? s.patientText : s.label) : s.label}</p>
              {entry && (
                <p className="text-xs text-muted-foreground">
                  {formatDate(entry.at)}, {formatTime(entry.at)}
                  {!forPatient && `, ${entry.by}`}
                </p>
              )}
            </div>
          </li>
        );
      })}
      {cancelled && (
        <li className="flex gap-3">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-destructive text-destructive-foreground">
            <X className="size-3.5" />
          </span>
          <div className="pt-0.5">
            <p className="text-sm font-semibold">Cancelled</p>
            <p className="text-xs text-muted-foreground">
              {formatDate(cancelled.at)}, {formatTime(cancelled.at)}
            </p>
          </div>
        </li>
      )}
    </ol>
  );
}
