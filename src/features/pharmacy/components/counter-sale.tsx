import { useState } from 'react';
import { LoaderCircle, ShoppingBasket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect } from '@/components/ui/input';
import { Tabs } from '@/components/ui/tabs';
import { EmptyState } from '@/components/empty-state';
import { QuantityStepper } from '@/components/quantity-stepper';
import { QueryState } from '@/components/query-state';
import { SearchInput } from '@/components/search-input';
import { useBranches } from '@/features/branches/hooks';
import { money } from '@/lib/format';
import { useBranchId } from '@/stores/branch-store';
import type { NewPharmacyOrder } from '@/types/care';
import { useMedicines, useSell } from '../hooks';

const PAYMENTS = ['UPI', 'Cash', 'Card'] as const;

/** Point of sale: pick medicines on the left, take payment on the right. */
export function CounterSale({ onSold }: { onSold: () => void }) {
  const query = useMedicines();
  const branches = useBranches();
  const sell = useSell();
  const selected = useBranchId();
  const pharmacies = branches.data?.filter((b) => b.facilities.includes('pharmacy')) ?? [];
  const [picked, setPicked] = useState<string | null>(null);
  const branchId = picked ?? pharmacies.find((b) => b.id === selected)?.id ?? pharmacies[0]?.id ?? '';
  const [q, setQ] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [customer, setCustomer] = useState({ name: '', phone: '' });
  const [payment, setPayment] = useState<NewPharmacyOrder['payment']>('UPI');
  const [rxSeen, setRxSeen] = useState(false);

  const setQty = (id: string, qty: number) =>
    setCart((c) => {
      const next = { ...c, [id]: qty };
      if (qty <= 0) delete next[id];
      return next;
    });

  return (
    <QueryState query={query}>
      {(medicines) => {
        const shown = medicines.filter((m) => `${m.name} ${m.composition} ${m.category}`.toLowerCase().includes(q.toLowerCase()));
        const lines = medicines.filter((m) => cart[m.id]);
        const total = lines.reduce((s, m) => s + m.price * cart[m.id], 0);
        const saved = lines.reduce((s, m) => s + (m.mrp - m.price) * cart[m.id], 0);
        const needsRx = lines.some((m) => m.rx);
        const ready = lines.length > 0 && customer.name.trim().length > 1 && (!needsRx || rxSeen);
        return (
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div>
              <div className="mb-3 flex gap-2">
                <SearchInput className="flex-1" placeholder="Search by name, salt or use" aria-label="Search medicines" value={q} onChange={(e) => setQ(e.target.value)} />
                <NativeSelect
                  className="w-44"
                  aria-label="Selling branch"
                  value={branchId}
                  onChange={(e) => {
                    setPicked(e.target.value);
                    setCart({});
                  }}
                >
                  {pharmacies.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <ul className="divide-y rounded-xl border">
                {shown.map((m) => {
                  const stock = m.stock[branchId] ?? 0;
                  return (
                    <li key={m.id} className="flex items-center gap-4 px-4 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {m.name} {m.rx && <span className="ml-1 text-xs font-semibold text-noshow">Rx</span>}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {m.composition}, {m.pack}
                        </p>
                      </div>
                      <div className="text-right text-sm tabular-nums">
                        <p className="font-semibold">{money(m.price)}</p>
                        <p className="text-xs text-muted-foreground">{stock} in stock</p>
                      </div>
                      <div className="flex w-24 justify-end">
                        {cart[m.id] ? (
                          <QuantityStepper value={cart[m.id]} max={stock} label={m.name} onChange={(n) => setQty(m.id, n)} />
                        ) : (
                          <Button size="sm" variant="outline" disabled={stock === 0} onClick={() => setQty(m.id, 1)} aria-label={`Add ${m.name}`}>
                            {stock === 0 ? 'Sold out' : 'Add'}
                          </Button>
                        )}
                      </div>
                    </li>
                  );
                })}
                {shown.length === 0 && <EmptyState icon={ShoppingBasket}>No medicine matches "{q}".</EmptyState>}
              </ul>
            </div>
            <form
              className="rounded-xl border bg-muted/40 p-4 lg:sticky lg:top-6"
              onSubmit={(e) => {
                e.preventDefault();
                sell.mutate({ customerName: customer.name.trim(), phone: customer.phone, branchId, payment, items: Object.entries(cart).map(([medicineId, qty]) => ({ medicineId, qty })) }, { onSuccess: onSold });
              }}
            >
              <h2 className="text-sm font-bold">Bill</h2>
              {lines.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Add medicines to start a bill.</p>
              ) : (
                <ul className="mt-2 divide-y text-sm">
                  {lines.map((m) => (
                    <li key={m.id} className="flex justify-between gap-3 py-2">
                      <span className="min-w-0 truncate">
                        {m.name} <span className="text-muted-foreground">× {cart[m.id]}</span>
                      </span>
                      <span className="tabular-nums">{money(m.price * cart[m.id])}</span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-2 grid gap-3 border-t pt-4">
                <Field label="Customer" htmlFor="cs-name">
                  <Input id="cs-name" className="bg-background" value={customer.name} onChange={(e) => setCustomer((c) => ({ ...c, name: e.target.value }))} />
                </Field>
                <Field label="Phone (optional)" htmlFor="cs-phone">
                  <Input id="cs-phone" type="tel" className="bg-background" value={customer.phone} onChange={(e) => setCustomer((c) => ({ ...c, phone: e.target.value }))} />
                </Field>
                <Tabs aria-label="Payment" className="w-full bg-foreground/[0.06]" value={payment as string} onValueChange={(v) => setPayment(v as NewPharmacyOrder['payment'])} items={PAYMENTS.map((p) => ({ value: p as string, label: p }))} />
                {needsRx && (
                  <label className="flex items-start gap-2 text-sm">
                    <Checkbox className="mt-0.5" checked={rxSeen} onCheckedChange={(c) => setRxSeen(c === true)} />
                    I have seen a valid prescription for the Rx medicines
                  </label>
                )}
              </div>
              <div className="mt-4 flex items-end justify-between border-t pt-4">
                <span className="text-sm">
                  Total
                  {saved > 0 && <span className="block text-xs text-success">Saves {money(saved)} on MRP</span>}
                </span>
                <span className="text-2xl font-semibold tabular-nums">{money(total)}</span>
              </div>
              <Button type="submit" className="mt-4 w-full" disabled={!ready || sell.isPending}>
                {sell.isPending && <LoaderCircle className="animate-spin" />}
                Take payment
              </Button>
            </form>
          </div>
        );
      }}
    </QueryState>
  );
}
