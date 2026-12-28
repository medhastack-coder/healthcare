import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { formatDate, formatTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { LabOrder, LabResult } from '@/types/care';

const flagOf = (r: LabResult) => (r.value > r.high ? 'High' : r.value < r.low ? 'Low' : null);

/** Where the value sits against its reference range; the shaded middle is the normal band. */
function RangeBar({ r }: { r: LabResult }) {
  const pad = (r.high - r.low) * 0.5;
  const pct = Math.min(98, Math.max(2, ((r.value - (r.low - pad)) / (r.high - r.low + 2 * pad)) * 100));
  return (
    <span className="relative block h-1.5 w-24 rounded-full bg-muted" aria-hidden>
      <span className="absolute inset-y-0 left-1/4 right-1/4 rounded-full bg-success/35" />
      <span className={cn('absolute top-1/2 h-3 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full', flagOf(r) ? 'bg-destructive' : 'bg-foreground')} style={{ left: `${pct}%` }} />
    </span>
  );
}

function Report({ order }: { order: LabOrder }) {
  const groups = [...new Set(order.results?.map((r) => r.test))];
  const collected = order.history.find((h) => h.stage === 'collected')?.at;
  const reported = order.history.find((h) => h.stage === 'report_ready')?.at;
  const stamp = (iso?: string) => (iso ? `${formatDate(iso, { day: 'numeric', month: 'short', year: 'numeric' })}, ${formatTime(iso)}` : '—');
  const facts = [
    ['Patient', `${order.patient.name}, ${order.patient.age} ${order.patient.gender === 'Male' ? 'M' : 'F'}`],
    ['Sample ID', order.barcode ?? '—'],
    ['Collected', stamp(collected)],
    ['Reported', stamp(reported)],
  ];
  return (
    <div className="print-area p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-primary pb-4 pr-8">
        <div>
          <DialogTitle className="text-xl">Samaya Clinic & Labs</DialogTitle>
          <p className="mt-1 text-sm text-muted-foreground">{order.branch.name} branch</p>
        </div>
        <DialogDescription className="font-mono">{order.id}</DialogDescription>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-b py-4 text-sm sm:grid-cols-4">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      {groups.map((g) => (
        <section key={g} className="mt-5">
          <h3 className="mb-1 text-sm font-bold">{g}</h3>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr className="border-b">
                <th className="py-1.5 font-medium">Test</th>
                <th className="py-1.5 font-medium">Result</th>
                <th className="hidden py-1.5 font-medium sm:table-cell">Range</th>
                <th className="py-1.5 text-right font-medium">Reference</th>
              </tr>
            </thead>
            <tbody>
              {order.results
                ?.filter((r) => r.test === g)
                .map((r) => {
                  const flag = flagOf(r);
                  return (
                    <tr key={r.name} className="border-b last:border-0">
                      <td className="py-2 pr-2">{r.name}</td>
                      <td className={cn('py-2 pr-2 font-semibold tabular-nums', flag && 'text-destructive')}>
                        {r.value} <span className="text-xs font-normal text-muted-foreground">{r.unit}</span>
                        {flag && <span className="ml-2 text-xs">{flag}</span>}
                      </td>
                      <td className="hidden py-2 pr-2 sm:table-cell">
                        <RangeBar r={r} />
                      </td>
                      <td className="py-2 text-right text-xs tabular-nums text-muted-foreground">
                        {r.low} – {r.high}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </section>
      ))}
      <div className="mt-6 flex items-end justify-between gap-4 border-t pt-4 text-xs text-muted-foreground">
        <p className="max-w-xs">Demo report with sample values and ranges. Not for medical use.</p>
        <p className="text-right">
          Verified by
          <br />
          <span className="text-sm font-semibold text-foreground">{order.verifiedBy}</span>
        </p>
      </div>
    </div>
  );
}

/** The finished lab report, as the patient and the clinic both see it. */
export function ReportDialog({ order, onClose }: { order: LabOrder | null; onClose: () => void }) {
  return (
    <Dialog open={!!order} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl p-0">
        {order && <Report order={order} />}
        <div className="sticky bottom-0 flex justify-end border-t bg-background px-6 py-3">
          <Button size="sm" onClick={() => window.print()}>
            <Printer />
            Print or save as PDF
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
