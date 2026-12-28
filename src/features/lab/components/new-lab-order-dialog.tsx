import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect } from '@/components/ui/input';
import { Tabs } from '@/components/ui/tabs';
import { useBranches } from '@/features/branches/hooks';
import { money, toDateKey } from '@/lib/format';
import { useBranchId } from '@/stores/branch-store';
import { useUiStore } from '@/stores/ui-store';
import { useCreateLabOrder, useLabTests } from '../hooks';

const schema = z
  .object({
    patientName: z.string().trim().min(2, 'Enter the patient name'),
    phone: z.string().trim().min(7, 'Enter a phone number'),
    age: z.coerce.number<string | number>().int().min(0, 'Enter the age').max(120, 'Enter the age'),
    gender: z.enum(['Male', 'Female']),
    testIds: z.array(z.string()).min(1, 'Choose at least one test'),
    visit: z.enum(['home', 'branch']),
    branchId: z.string(),
    address: z.string().trim(),
    pincode: z.string().trim(),
    date: z.string().min(1, 'Pick a date'),
    time: z.string().min(1, 'Pick a time'),
  })
  // `when` runs these even if other fields are invalid, so every error shows at once
  .refine((v) => v.visit !== 'home' || v.address.trim().length >= 5, { path: ['address'], message: 'Enter the address', when: () => true })
  .refine((v) => v.visit !== 'home' || /^\d{6}$/.test(v.pincode.trim()), { path: ['pincode'], message: 'Six digits', when: () => true });
type Input_ = z.input<typeof schema>;
type Output = z.output<typeof schema>;

function OrderForm({ onDone }: { onDone: () => void }) {
  const tests = useLabTests();
  const branches = useBranches();
  const current = useBranchId();
  const create = useCreateLabOrder();
  const { register, handleSubmit, setValue, control, formState } = useForm<Input_, unknown, Output>({
    resolver: zodResolver(schema),
    defaultValues: { patientName: '', phone: '', age: '', gender: 'Female', testIds: [], visit: 'home', branchId: current ?? 'b1', address: '', pincode: '', date: toDateKey(new Date()), time: '08:00' },
  });
  const [testIds, visit] = useWatch({ control, name: ['testIds', 'visit'] });
  const e = formState.errors;
  const total = tests.data?.filter((t) => testIds.includes(t.id)).reduce((s, t) => s + t.price, 0) ?? 0;
  const submit = handleSubmit(({ date, time, ...v }) => create.mutate({ ...v, slotStart: new Date(`${date}T${time}`).toISOString() }, { onSuccess: onDone }));

  return (
    <form onSubmit={submit} className="mt-5 grid grid-cols-4 gap-4" noValidate>
      <Field label="Patient" htmlFor="lo-name" error={e.patientName?.message} className="col-span-2">
        <Input id="lo-name" {...register('patientName')} />
      </Field>
      <Field label="Phone" htmlFor="lo-phone" error={e.phone?.message} className="col-span-2">
        <Input id="lo-phone" type="tel" {...register('phone')} />
      </Field>
      <Field label="Age" htmlFor="lo-age" error={e.age?.message}>
        <Input id="lo-age" inputMode="numeric" {...register('age')} />
      </Field>
      <Field label="Gender" htmlFor="lo-gender">
        <NativeSelect id="lo-gender" {...register('gender')}>
          <option>Female</option>
          <option>Male</option>
        </NativeSelect>
      </Field>
      <Field label="Where" className="col-span-2">
        <Tabs aria-label="Where the sample is taken" className="w-full" value={visit} onValueChange={(v) => setValue('visit', v)} items={[{ value: 'home', label: 'At home' }, { value: 'branch', label: 'At a branch' }]} />
      </Field>
      {visit === 'home' ? (
        <>
          <Field label="Address" htmlFor="lo-address" error={e.address?.message} className="col-span-3">
            <Input id="lo-address" {...register('address')} />
          </Field>
          <Field label="Pincode" htmlFor="lo-pin" error={e.pincode?.message}>
            <Input id="lo-pin" inputMode="numeric" placeholder="500034" {...register('pincode')} />
          </Field>
        </>
      ) : (
        <Field label="Branch" htmlFor="lo-branch" className="col-span-4">
          <NativeSelect id="lo-branch" {...register('branchId')}>
            {branches.data?.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}
      <Field label="Date" htmlFor="lo-date" error={e.date?.message} className="col-span-2">
        <Input id="lo-date" type="date" {...register('date')} />
      </Field>
      <Field label="Time" htmlFor="lo-time" error={e.time?.message} className="col-span-2">
        <Input id="lo-time" type="time" step={1800} {...register('time')} />
      </Field>
      <Field label="Tests" error={e.testIds?.message} className="col-span-4">
        <div className="max-h-44 divide-y overflow-y-auto rounded-lg border px-3">
          {tests.data
            ?.filter((t) => t.active && (visit === 'branch' || t.homeCollection))
            .map((t) => (
              <label key={t.id} className="flex cursor-pointer items-center gap-3 py-2 text-sm">
                <Checkbox checked={testIds.includes(t.id)} onCheckedChange={(on) => setValue('testIds', on ? [...testIds, t.id] : testIds.filter((x) => x !== t.id), { shouldValidate: formState.isSubmitted })} />
                <span className="flex-1">{t.name}</span>
                <span className="tabular-nums text-muted-foreground">{money(t.price)}</span>
              </label>
            ))}
        </div>
      </Field>
      <DialogFooter className="col-span-4 items-center pt-2 sm:justify-between">
        <p className="text-sm">
          Total <b className="tabular-nums">{money(total)}</b>
        </p>
        <Button type="submit" disabled={create.isPending}>
          {create.isPending && <LoaderCircle className="animate-spin" />}
          Book tests
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Books tests for a patient who calls or walks in. */
export function NewLabOrderDialog() {
  const open = useUiStore((s) => s.newLabOrderOpen);
  const setOpen = useUiStore((s) => s.setNewLabOrderOpen);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New lab order</DialogTitle>
          <DialogDescription>For home visits, the pincode decides which branch collects the sample.</DialogDescription>
        </DialogHeader>
        {open && <OrderForm onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}
