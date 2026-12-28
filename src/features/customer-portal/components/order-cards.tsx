import { useState } from 'react';
import { ChevronDown, FileText, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/misc';
import { ProcessTracker } from '@/features/lab/components/process-tracker';
import { PHARMACY_STAGES, pharmacyFlow, stagesFor, stageSummary } from '@/lib/care-flow';
import { formatDate, formatRange, formatTime, money } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { LabOrder, PharmacyOrder } from '@/types/care';

export function LabOrderCard({ o, onReport }: { o: LabOrder; onReport: () => void }) {
  const active = !o.cancelled && !o.results;
  const [open, setOpen] = useState(active);
  const stages = stagesFor(o.visit);
  const step = stages.findIndex((s) => s.key === o.stage) + 1;
  return (
    <article className="rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={cn('text-sm font-semibold', active ? 'text-primary' : 'text-muted-foreground')}>{stageSummary(o)}</p>
          <h3 className="mt-0.5 font-bold">{o.tests.map((t) => t.name).join(', ')}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatDate(o.slotStart, { weekday: 'short', day: 'numeric', month: 'short' })}, {formatRange(o.slotStart, o.slotEnd)}, {o.visit === 'home' ? 'at home' : o.branch.name}
          </p>
        </div>
        <p className="text-right text-sm">
          <b className="tabular-nums">{money(o.amount)}</b>
          <span className="block text-xs text-muted-foreground">{o.id}</span>
        </p>
      </div>
      {active && <Progress value={(step / stages.length) * 100} className="mt-4" />}
      {active && o.phlebotomist && o.stage !== 'at_lab' && o.stage !== 'processing' && (
        <p className="mt-4 flex items-center gap-2 text-sm">
          <Phone className="size-4 text-muted-foreground" />
          {o.phlebotomist.name}, {o.phlebotomist.phone}
        </p>
      )}
      {open && (
        <div className="mt-5 border-t pt-5">
          <ProcessTracker order={o} forPatient />
        </div>
      )}
      <div className="mt-4 flex gap-2">
        {o.results && (
          <Button size="sm" onClick={onReport}>
            <FileText />
            View report
          </Button>
        )}
        <Button size="sm" variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Hide steps' : 'Show steps'}
          <ChevronDown className={cn('transition-transform', open && 'rotate-180')} />
        </Button>
      </div>
    </article>
  );
}

export function MedicineOrderCard({ o }: { o: PharmacyOrder }) {
  const flow = pharmacyFlow(o);
  const at = flow.indexOf(o.stage);
  return (
    <article className="rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={cn('text-sm font-semibold', o.stage === 'fulfilled' || o.stage === 'cancelled' ? 'text-muted-foreground' : 'text-primary')}>{PHARMACY_STAGES[o.stage].label}</p>
          <h3 className="mt-0.5 font-bold">{o.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Ordered {formatDate(o.createdAt)}, {formatTime(o.createdAt)}, from {o.branch.name}
          </p>
        </div>
        <p className="text-right text-sm">
          <b className="tabular-nums">{money(o.total)}</b>
          <span className="block text-xs text-muted-foreground">{o.id}</span>
        </p>
      </div>
      {at >= 0 && o.stage !== 'fulfilled' && (
        <ol className="mt-5 flex gap-1.5">
          {flow.map((s, i) => (
            <li key={s} className="flex-1" aria-current={i === at ? 'step' : undefined}>
              <span className={cn('block h-1.5 rounded-full', i <= at ? 'bg-primary' : 'bg-muted')} />
              <span className={cn('mt-1.5 hidden text-xs sm:block', i <= at ? 'font-medium' : 'text-muted-foreground')}>{PHARMACY_STAGES[s].label}</span>
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}
