import { useState, type ReactNode } from 'react';
import { Barcode, CalendarClock, FileText, MapPin, Phone, UtensilsCrossed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/misc';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { ErrorState } from '@/components/query-state';
import { StatusBadge } from '@/components/status-badge';
import { useSession } from '@/features/auth/hooks';
import { formatDate, formatRange, money } from '@/lib/format';
import { useUiStore } from '@/stores/ui-store';
import type { LabOrder } from '@/types/care';
import { useCancelLabOrder, useLabOrder } from '../hooks';
import { AdvanceButton } from './advance-button';
import { PhlebotomistSelect } from './phlebotomist-select';
import { ProcessTracker } from './process-tracker';
import { ReportDialog } from './report-dialog';
import { LabStageBadge } from './stage-badge';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h4 className="mb-2.5 text-[13px] font-semibold">{title}</h4>
      {children}
    </section>
  );
}

function Details({ o, fieldOnly }: { o: LabOrder; fieldOnly: boolean }) {
  const canAssign = !fieldOnly && o.visit === 'home' && !o.cancelled && (o.stage === 'booked' || o.stage === 'assigned');
  return (
    <>
      <div className="flex items-center gap-2">
        <LabStageBadge order={o} />
        <StatusBadge status={o.paid ? 'paid' : 'unpaid'} label={`${money(o.amount)} ${o.paid ? 'paid' : 'due'}`} />
      </div>
      <p className="mt-4 text-lg font-bold">{o.patient.name}</p>
      <p className="text-sm text-muted-foreground">
        {o.patient.age} years, {o.patient.gender}
      </p>
      <div className="mt-3 space-y-1.5 text-sm [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground">
        <p className="flex gap-2">
          <Phone />
          {o.patient.phone}
        </p>
        <p className="flex gap-2">
          <CalendarClock />
          {formatDate(o.slotStart, { weekday: 'short', day: 'numeric', month: 'short' })}, {formatRange(o.slotStart, o.slotEnd)}
        </p>
        <p className="flex gap-2">
          <MapPin />
          {o.visit === 'home' ? `${o.address}, ${o.pincode}` : `Walk-in at ${o.branch.name}`}
        </p>
        {o.fasting && (
          <p className="flex gap-2 font-medium">
            <UtensilsCrossed />
            Fasting needed, 8 to 10 hours
          </p>
        )}
        {o.barcode && (
          <p className="flex gap-2">
            <Barcode />
            Tube <span className="font-mono">{o.barcode}</span>
          </p>
        )}
      </div>
      {o.visit === 'home' && (
        <Section title="Phlebotomist">{canAssign ? <PhlebotomistSelect order={o} /> : <p className="text-sm">{o.phlebotomist ? `${o.phlebotomist.name}, ${o.phlebotomist.phone}` : 'Not assigned'}</p>}</Section>
      )}
      <Section title="Tests">
        <ul className="divide-y rounded-lg border px-3 text-sm">
          {o.tests.map((t) => (
            <li key={t.id} className="flex justify-between gap-4 py-2">
              {t.name}
              <span className="tabular-nums text-muted-foreground">{money(t.price)}</span>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Process">
        <ProcessTracker order={o} />
      </Section>
    </>
  );
}

/** Side sheet for one lab order, opened from any list. Phlebotomists see only their own steps. */
export function LabOrderSheet() {
  const id = useUiStore((s) => s.labOrderId);
  const open = useUiStore((s) => s.openLabOrder);
  const { data: session } = useSession();
  const fieldOnly = session?.role === 'staff';
  const query = useLabOrder(id);
  const cancel = useCancelLabOrder();
  const [confirm, confirmDialog] = useConfirm();
  const [report, setReport] = useState<LabOrder | null>(null);
  const o = query.data;
  const canCancel = !!o && !fieldOnly && !o.cancelled && ['booked', 'assigned', 'on_the_way'].includes(o.stage);

  const onCancel = async () => {
    if (o && (await confirm({ title: `Cancel ${o.patient.name}'s order?`, description: 'The patient is notified and the visit slot opens up again.', confirmLabel: 'Cancel order', destructive: true }))) cancel.mutate(o.id);
  };

  return (
    <>
      <Sheet open={!!id} onOpenChange={(v) => !v && open(null)}>
        <SheetContent>
          <div className="p-6 pb-4">
            <SheetTitle>Lab order</SheetTitle>
            <SheetDescription className="mt-1">
              {id}
              {o && `, ${o.branch.name}, via ${o.source}`}
            </SheetDescription>
          </div>
          <div className="flex-1 overflow-y-auto px-6 pb-6">
            {query.isError ? <ErrorState message={query.error.message} onRetry={() => query.refetch()} /> : o ? <Details o={o} fieldOnly={fieldOnly} /> : <Skeleton className="h-96" />}
          </div>
          {o && (o.results || canCancel || !o.cancelled) && (
            <div className="flex flex-wrap gap-2 border-t p-4 empty:hidden [&>button]:flex-1">
              {o.results && (
                <Button variant="outline" onClick={() => setReport(o)}>
                  <FileText />
                  View report
                </Button>
              )}
              {canCancel && (
                <Button variant="ghost-destructive" disabled={cancel.isPending} onClick={onCancel}>
                  Cancel order
                </Button>
              )}
              <AdvanceButton order={o} fieldOnly={fieldOnly} />
            </div>
          )}
        </SheetContent>
      </Sheet>
      <ReportDialog order={report} onClose={() => setReport(null)} />
      {confirmDialog}
    </>
  );
}
