import { FileImage, LoaderCircle, Pill, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/empty-state';
import { StatusBadge } from '@/components/status-badge';
import { nextPharmacyStage, PHARMACY_STAGES } from '@/lib/care-flow';
import { formatDate, formatTime, money, sameDay } from '@/lib/format';
import type { PharmacyOrder } from '@/types/care';
import { useAdvancePharmacyOrder, useCancelPharmacyOrder } from '../hooks';

function Actions({ o }: { o: PharmacyOrder }) {
  const advance = useAdvancePharmacyOrder();
  const cancel = useCancelPharmacyOrder();
  const [confirm, dialog] = useConfirm();
  const next = nextPharmacyStage(o);
  if (!next) return null;
  const label = o.stage === 'rx_review' ? 'Approve and pack' : next === 'fulfilled' && o.fulfilment === 'pickup' ? 'Mark picked up' : PHARMACY_STAGES[next].action;
  return (
    <div className="flex justify-end gap-1">
      <Button size="sm" variant="outline" disabled={advance.isPending} onClick={() => advance.mutate(o.id)}>
        {advance.isPending && <LoaderCircle className="animate-spin" />}
        {label}
      </Button>
      <Button
        size="icon-sm"
        variant="ghost-destructive"
        disabled={cancel.isPending}
        aria-label={`Cancel ${o.id}`}
        onClick={async () => {
          if (await confirm({ title: `Cancel ${o.id}?`, description: 'The medicines go back into stock and the customer is notified.', confirmLabel: 'Cancel order', destructive: true })) cancel.mutate(o.id);
        }}
      >
        <X />
      </Button>
      {dialog}
    </div>
  );
}

export function OrdersTable({ orders }: { orders: PharmacyOrder[] }) {
  if (orders.length === 0) return <EmptyState icon={Pill}>No orders here.</EmptyState>;
  return (
    <div className="overflow-hidden rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Customer</TableHead>
            <TableHead>Medicines</TableHead>
            <TableHead className="hidden lg:table-cell">Delivery</TableHead>
            <TableHead className="hidden text-right sm:table-cell">Total</TableHead>
            <TableHead>Stage</TableHead>
            <TableHead className="text-right">Next step</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((o) => (
            <TableRow key={o.id}>
              <TableCell>
                <p className="font-medium">{o.customer.name}</p>
                <p className="text-xs text-muted-foreground">
                  {o.id}, {sameDay(o.createdAt, new Date()) ? formatTime(o.createdAt) : formatDate(o.createdAt)}
                </p>
              </TableCell>
              <TableCell>
                {o.items.map((i) => (
                  <p key={i.medicineId} className="whitespace-nowrap">
                    {i.name} <span className="text-muted-foreground">× {i.qty}</span>
                  </p>
                ))}
                {o.prescription && (
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <FileImage className="size-3.5" />
                    {o.prescription}
                  </p>
                )}
              </TableCell>
              <TableCell className="hidden max-w-60 lg:table-cell">
                <p>{o.channel === 'counter' ? 'Counter sale' : o.fulfilment === 'delivery' ? 'Home delivery' : 'Pick up'}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {o.branch.name}
                  {o.address && ` to ${o.address}`}
                </p>
              </TableCell>
              <TableCell className="hidden text-right tabular-nums sm:table-cell">
                <p className="font-semibold">{money(o.total)}</p>
                <p className="text-xs text-muted-foreground">{o.payment}</p>
              </TableCell>
              <TableCell>
                <StatusBadge status={o.stage} label={o.stage === 'fulfilled' && o.fulfilment === 'pickup' ? (o.channel === 'counter' ? 'Sold' : 'Picked up') : undefined} />
              </TableCell>
              <TableCell>
                <Actions o={o} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
