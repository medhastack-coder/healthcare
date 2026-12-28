import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect } from '@/components/ui/input';
import type { Branch, Medicine } from '@/types/care';
import { useAddMedicine, useRestock } from '../hooks';

const amount = z.coerce.number<string | number>().positive('Enter an amount');
const count = z.coerce.number<string | number>().int('Whole numbers only').min(0, 'Enter a number');
const schema = z
  .object({
    name: z.string().trim().min(2, 'Enter the medicine name'),
    composition: z.string().trim().min(2, 'Enter the composition'),
    maker: z.string().trim().min(2, 'Enter the maker'),
    category: z.string().trim().min(2, 'Enter a category'),
    form: z.enum(['Tablet', 'Capsule', 'Syrup', 'Ointment', 'Device']),
    pack: z.string().trim().min(2, 'For example: Strip of 10'),
    price: amount,
    mrp: amount,
    rx: z.boolean(),
    reorderLevel: count,
    expiry: z.string().min(1, 'Pick a date'),
    branchId: z.string(),
    quantity: count,
  })
  .refine((v) => v.mrp >= v.price, { path: ['mrp'], message: 'MRP is below the price' });
type In = z.input<typeof schema>;

function MedicineForm({ branches, onDone }: { branches: Branch[]; onDone: () => void }) {
  const add = useAddMedicine();
  const { register, handleSubmit, formState } = useForm<In, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', composition: '', maker: '', category: '', form: 'Tablet', pack: '', price: '', mrp: '', rx: false, reorderLevel: 20, expiry: '', branchId: branches[0]?.id ?? '', quantity: '' },
  });
  const e = formState.errors;
  const text = (name: Exclude<keyof In, 'rx' | 'form' | 'branchId'>, label: string, props: { type?: string; inputMode?: 'numeric' | 'decimal'; placeholder?: string } = {}, className?: string) => (
    <Field label={label} htmlFor={`md-${name}`} error={e[name]?.message} className={className}>
      <Input id={`md-${name}`} {...props} {...register(name)} />
    </Field>
  );
  return (
    <form onSubmit={handleSubmit((v) => add.mutate({ ...v, expiry: new Date(v.expiry).toISOString() }, { onSuccess: onDone }))} className="mt-5 grid grid-cols-2 gap-4" noValidate>
      {text('name', 'Name')}
      {text('composition', 'Composition')}
      {text('maker', 'Maker')}
      {text('category', 'Used for', { placeholder: 'Fever & pain' })}
      <Field label="Form" htmlFor="md-form">
        <NativeSelect id="md-form" {...register('form')}>
          {['Tablet', 'Capsule', 'Syrup', 'Ointment', 'Device'].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </NativeSelect>
      </Field>
      {text('pack', 'Pack', { placeholder: 'Strip of 10' })}
      {text('price', 'Price (₹)', { inputMode: 'decimal' })}
      {text('mrp', 'MRP (₹)', { inputMode: 'decimal' })}
      <Field label="Branch" htmlFor="md-branch">
        <NativeSelect id="md-branch" {...register('branchId')}>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      {text('quantity', 'Opening stock', { inputMode: 'numeric' })}
      {text('reorderLevel', 'Warn when below', { inputMode: 'numeric' })}
      {text('expiry', 'Expiry date', { type: 'date' })}
      <label className="col-span-2 flex items-center gap-2 text-sm">
        <input type="checkbox" className="accent-primary" {...register('rx')} />
        Needs a prescription
      </label>
      <DialogFooter className="col-span-2 pt-2">
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={add.isPending}>
          Add medicine
        </Button>
      </DialogFooter>
    </form>
  );
}

export function MedicineDialog({ open, onOpenChange, branches }: { open: boolean; onOpenChange: (o: boolean) => void; branches: Branch[] }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a medicine</DialogTitle>
          <DialogDescription>It goes on sale at the counter and in the patient app.</DialogDescription>
        </DialogHeader>
        {open && <MedicineForm branches={branches} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function RestockForm({ medicine, branches, onDone }: { medicine: Medicine; branches: Branch[]; onDone: () => void }) {
  const restock = useRestock();
  const [branchId, setBranchId] = useState(branches[0]?.id ?? '');
  const [quantity, setQuantity] = useState('50');
  const n = Number(quantity);
  return (
    <form
      className="mt-5 grid grid-cols-2 gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        restock.mutate({ id: medicine.id, branchId, quantity: n }, { onSuccess: onDone });
      }}
    >
      <Field label="Branch" htmlFor="rs-branch" hint={`${medicine.stock[branchId] ?? 0} in stock now`}>
        <NativeSelect id="rs-branch" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label="Packs received" htmlFor="rs-qty">
        <Input id="rs-qty" inputMode="numeric" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
      </Field>
      <DialogFooter className="col-span-2">
        <Button type="submit" disabled={!Number.isInteger(n) || n <= 0 || restock.isPending}>
          Add to stock
        </Button>
      </DialogFooter>
    </form>
  );
}

export function RestockDialog({ medicine, branches, onClose }: { medicine: Medicine | null; branches: Branch[]; onClose: () => void }) {
  return (
    <Dialog open={!!medicine} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Restock {medicine?.name}</DialogTitle>
          <DialogDescription>{medicine?.pack}</DialogDescription>
        </DialogHeader>
        {medicine && <RestockForm medicine={medicine} branches={branches} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  );
}
