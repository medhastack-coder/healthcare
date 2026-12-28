import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect } from '@/components/ui/input';
import { useCreateLabTest } from '../hooks';

const amount = z.coerce.number<string | number>().positive('Enter an amount');
const schema = z
  .object({
    name: z.string().trim().min(2, 'Enter the test name'),
    category: z.string().trim().min(2, 'Enter a category'),
    sample: z.enum(['Blood', 'Urine', 'Swab']),
    price: amount,
    mrp: amount,
    reportHours: z.coerce.number<string | number>().int().min(1, 'Enter hours'),
    fasting: z.boolean(),
    homeCollection: z.boolean(),
  })
  .refine((v) => v.mrp >= v.price, { path: ['mrp'], message: 'MRP is below the price' });

function TestForm({ onDone }: { onDone: () => void }) {
  const create = useCreateLabTest();
  const { register, handleSubmit, formState } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { name: '', category: '', sample: 'Blood', price: '', mrp: '', reportHours: 12, fasting: false, homeCollection: true } });
  const e = formState.errors;
  return (
    <form onSubmit={handleSubmit((v) => create.mutate(v, { onSuccess: onDone }))} className="mt-5 grid grid-cols-2 gap-4" noValidate>
      <Field label="Test name" htmlFor="lt-name" error={e.name?.message} className="col-span-2">
        <Input id="lt-name" {...register('name')} />
      </Field>
      <Field label="Category" htmlFor="lt-cat" error={e.category?.message}>
        <Input id="lt-cat" placeholder="Heart" {...register('category')} />
      </Field>
      <Field label="Sample" htmlFor="lt-sample">
        <NativeSelect id="lt-sample" {...register('sample')}>
          <option>Blood</option>
          <option>Urine</option>
          <option>Swab</option>
        </NativeSelect>
      </Field>
      <Field label="Price (₹)" htmlFor="lt-price" error={e.price?.message}>
        <Input id="lt-price" inputMode="decimal" {...register('price')} />
      </Field>
      <Field label="MRP (₹)" htmlFor="lt-mrp" error={e.mrp?.message}>
        <Input id="lt-mrp" inputMode="decimal" {...register('mrp')} />
      </Field>
      <Field label="Report ready in (hours)" htmlFor="lt-hours" error={e.reportHours?.message}>
        <Input id="lt-hours" inputMode="numeric" {...register('reportHours')} />
      </Field>
      <div className="space-y-2 self-end text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" className="accent-primary" {...register('fasting')} />
          Fasting needed
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" className="accent-primary" {...register('homeCollection')} />
          Can be collected at home
        </label>
      </div>
      <DialogFooter className="col-span-2 pt-2">
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={create.isPending}>
          Add test
        </Button>
      </DialogFooter>
    </form>
  );
}

export function TestDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a lab test</DialogTitle>
          <DialogDescription>It becomes bookable in the patient app right away.</DialogDescription>
        </DialogHeader>
        {open && <TestForm onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
