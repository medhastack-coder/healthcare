import { useState } from 'react';
import { useNavigate } from 'react-router';
import { FileImage, LoaderCircle, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { QuantityStepper } from '@/components/quantity-stepper';
import { money } from '@/lib/format';
import { useCartStore } from '@/stores/cart-store';
import type { PortalCatalog } from '../api';
import { useOrderMedicines } from '../hooks';

export function MedicineCheckout({ catalog }: { catalog: PortalCatalog }) {
  const cart = useCartStore((s) => s.medicines);
  const setQty = useCartStore((s) => s.setMedicine);
  const clear = useCartStore((s) => s.clearMedicines);
  const navigate = useNavigate();
  const order = useOrderMedicines();
  const [address, setAddress] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [tried, setTried] = useState(false);
  const lines = catalog.medicines.filter((m) => cart[m.id]);
  const needsRx = lines.some((m) => m.rx);
  const total = lines.reduce((s, m) => s + m.price * cart[m.id], 0);
  const addressError = address.trim().length < 5 ? 'Enter your address' : undefined;
  const rxError = needsRx && !file ? 'Add a photo or PDF of your prescription' : undefined;

  return (
    <form
      noValidate
      className="rounded-xl border bg-card"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (addressError || rxError) return;
        order.mutate(
          { address: address.trim(), prescription: file?.name, items: lines.map((m) => ({ medicineId: m.id, qty: cart[m.id] })) },
          {
            onSuccess: () => {
              clear();
              navigate('/portal/orders?tab=medicines');
            },
          },
        );
      }}
    >
      <h2 className="border-b px-5 py-4 font-bold">Medicines</h2>
      <ul className="divide-y px-5">
        {lines.map((m) => (
          <li key={m.id} className="flex items-center gap-3 py-3 text-sm">
            <span className="min-w-0 flex-1 font-medium">
              {m.name}
              <span className="block text-xs font-normal text-muted-foreground">
                {m.pack}
                {m.rx && ', prescription needed'}
              </span>
            </span>
            <QuantityStepper value={cart[m.id]} max={Math.min(m.available, 10)} label={m.name} onChange={(n) => setQty(m.id, n)} />
            <span className="w-16 text-right font-semibold tabular-nums">{money(m.price * cart[m.id])}</span>
          </li>
        ))}
      </ul>
      <div className="grid gap-4 border-t p-5">
        {needsRx && (
          <Field label="Prescription" error={tried ? rxError : undefined} hint="Our pharmacist checks it before packing.">
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed px-4 py-3 text-sm focus-within:ring-2 focus-within:ring-ring hover:bg-accent">
              {file ? <FileImage className="size-5 text-primary" /> : <Upload className="size-5 text-muted-foreground" />}
              <span className="truncate font-medium">{file?.name ?? 'Choose a photo or PDF'}</span>
              <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
          </Field>
        )}
        <Field label="Deliver to" htmlFor="mc-address" error={tried ? addressError : undefined}>
          <Input id="mc-address" autoComplete="street-address" value={address} onChange={(e) => setAddress(e.target.value)} />
        </Field>
      </div>
      <div className="flex items-center justify-between gap-4 border-t px-5 py-4">
        <p className="text-sm">
          <b className="block text-xl tabular-nums">{money(total)}</b>
          <span className="text-muted-foreground">Cash on delivery</span>
        </p>
        <Button type="submit" disabled={order.isPending}>
          {order.isPending && <LoaderCircle className="animate-spin" />}
          Order medicines
        </Button>
      </div>
    </form>
  );
}
