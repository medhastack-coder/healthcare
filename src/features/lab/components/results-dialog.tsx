import { useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/misc';
import { ErrorState } from '@/components/query-state';
import { cn } from '@/lib/utils';
import type { LabOrder, LabResult } from '@/types/care';
import { useAdvanceLabOrder, useAnalyserResults } from '../hooks';

function ResultsForm({ order, initial, onClose }: { order: LabOrder; initial: LabResult[]; onClose: () => void }) {
  const [values, setValues] = useState(() => initial.map((r) => String(r.value)));
  const advance = useAdvanceLabOrder();
  const valid = values.every((v) => v.trim() !== '' && Number.isFinite(Number(v)));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        advance.mutate({ id: order.id, results: initial.map((r, i) => ({ ...r, value: Number(values[i]) })) }, { onSuccess: onClose });
      }}
    >
      <div className="mt-5 max-h-[50vh] divide-y overflow-y-auto pr-1">
        {initial.map((r, i) => {
          const n = Number(values[i]);
          const out = n < r.low || n > r.high;
          return (
            <label key={r.test + r.name} className="flex items-center gap-3 py-2 text-sm">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{r.name}</span>
                <span className="text-xs text-muted-foreground">
                  Normal {r.low} – {r.high} {r.unit}
                </span>
              </span>
              {out && <span className="text-xs font-semibold text-destructive">{n > r.high ? 'High' : 'Low'}</span>}
              <Input inputMode="decimal" className={cn('w-24 text-right tabular-nums', out && 'border-destructive text-destructive')} value={values[i]} onChange={(e) => setValues((all) => all.map((v, k) => (k === i ? e.target.value : v)))} />
            </label>
          );
        })}
      </div>
      <DialogFooter className="mt-5">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={!valid || advance.isPending}>
          {advance.isPending && <LoaderCircle className="animate-spin" />}
          Verify report
        </Button>
      </DialogFooter>
    </form>
  );
}

/** The pathologist checks the analyser's values, corrects any, and verifies the report. */
export function ResultsDialog({ order, open, onClose }: { order: LabOrder; open: boolean; onClose: () => void }) {
  const query = useAnalyserResults(order.id, open);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Check results</DialogTitle>
          <DialogDescription>
            {order.patient.name}, sample {order.barcode}. Values came from the analyser; correct any that look wrong.
          </DialogDescription>
        </DialogHeader>
        {query.isError ? <ErrorState className="mt-5" message={query.error.message} onRetry={() => query.refetch()} /> : query.data ? <ResultsForm order={order} initial={query.data} onClose={onClose} /> : <Skeleton className="mt-5 h-64" />}
      </DialogContent>
    </Dialog>
  );
}
