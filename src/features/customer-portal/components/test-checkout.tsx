import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LoaderCircle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect } from '@/components/ui/input';
import { Tabs } from '@/components/ui/tabs';
import { addDays, money, toDateKey } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useCartStore } from '@/stores/cart-store';
import type { PortalCatalog } from '../api';
import { useBookTests } from '../hooks';

const SLOTS = [6, 7, 8, 9, 10, 11];
const hour = (h: number) => `${h}:00 – ${h + 1}:00 ${h < 11 ? 'AM' : 'noon'}`;

const schema = z
  .object({
    visit: z.enum(['home', 'branch']),
    branchId: z.string(),
    address: z.string().trim(),
    pincode: z.string().trim(),
    date: z.string(),
    slot: z.number({ error: 'Pick a time' }),
    age: z.coerce.number<string | number>().int().min(1, 'Enter your age').max(120, 'Enter your age'),
    gender: z.enum(['Male', 'Female']),
  })
  // `when` runs these even if other fields are invalid, so every error shows at once
  .refine((v) => v.visit !== 'home' || v.address.trim().length >= 5, { path: ['address'], message: 'Enter your address', when: () => true })
  .refine((v) => v.visit !== 'home' || /^\d{6}$/.test(v.pincode.trim()), { path: ['pincode'], message: 'Six digits', when: () => true });

export function TestCheckout({ catalog }: { catalog: PortalCatalog }) {
  const ids = useCartStore((s) => s.tests);
  const toggle = useCartStore((s) => s.toggleTest);
  const clear = useCartStore((s) => s.clearTests);
  const navigate = useNavigate();
  const book = useBookTests();
  const { register, handleSubmit, setValue, control, formState } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { visit: 'home', branchId: 'b1', address: '', pincode: '', date: toDateKey(addDays(new Date(), 1)), age: '', gender: 'Male' },
  });
  const [visit, date, slot] = useWatch({ control, name: ['visit', 'date', 'slot'] });
  const e = formState.errors;
  const tests = catalog.tests.filter((t) => ids.includes(t.id));
  const total = tests.reduce((s, t) => s + t.price, 0);
  const days = Array.from({ length: 6 }, (_, i) => addDays(new Date(), i + 1));

  const submit = handleSubmit(({ date: d, slot: h, ...v }) => {
    const start = new Date(`${d}T00:00:00`);
    start.setHours(h);
    book.mutate(
      { ...v, testIds: tests.map((t) => t.id), slotStart: start.toISOString() },
      {
        onSuccess: () => {
          clear();
          navigate('/portal/orders');
        },
      },
    );
  });

  return (
    <form onSubmit={submit} className="rounded-xl border bg-card" noValidate>
      <h2 className="border-b px-5 py-4 font-bold">Lab tests</h2>
      <ul className="divide-y px-5">
        {tests.map((t) => (
          <li key={t.id} className="flex items-center gap-3 py-3 text-sm">
            <span className="flex-1 font-medium">
              {t.name}
              {t.fasting && <span className="block text-xs font-normal text-muted-foreground">Don't eat for 8 to 10 hours before</span>}
            </span>
            <span className="font-semibold tabular-nums">{money(t.price)}</span>
            <Button variant="ghost" size="icon-sm" onClick={() => toggle(t.id)} aria-label={`Remove ${t.name}`}>
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-4 gap-4 border-t p-5">
        <Field label="Where should we take the sample?" className="col-span-4">
          <Tabs aria-label="Where" value={visit} onValueChange={(v) => setValue('visit', v)} items={[{ value: 'home', label: 'At my home' }, { value: 'branch', label: 'At a branch' }]} />
        </Field>
        {visit === 'home' ? (
          <>
            <Field label="Address" htmlFor="tc-address" error={e.address?.message} className="col-span-4 sm:col-span-3">
              <Input id="tc-address" autoComplete="street-address" {...register('address')} />
            </Field>
            <Field label="Pincode" htmlFor="tc-pin" error={e.pincode?.message} className="col-span-4 sm:col-span-1">
              <Input id="tc-pin" inputMode="numeric" placeholder="500034" autoComplete="postal-code" {...register('pincode')} />
            </Field>
          </>
        ) : (
          <Field label="Branch" htmlFor="tc-branch" className="col-span-4">
            <NativeSelect id="tc-branch" {...register('branchId')}>
              {catalog.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}, {b.address}
                </option>
              ))}
            </NativeSelect>
          </Field>
        )}
        <Field label="Day" className="col-span-4">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {days.map((d) => (
              <Choice key={toDateKey(d)} on={date === toDateKey(d)} onClick={() => setValue('date', toDateKey(d))}>
                <span className="block text-xs">{d.toLocaleDateString([], { weekday: 'short' })}</span>
                {d.toLocaleDateString([], { day: 'numeric', month: 'short' })}
              </Choice>
            ))}
          </div>
        </Field>
        <Field label="Time" error={e.slot?.message} className="col-span-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {SLOTS.map((h) => (
              <Choice key={h} on={slot === h} onClick={() => setValue('slot', h, { shouldValidate: true })}>
                {hour(h)}
              </Choice>
            ))}
          </div>
        </Field>
        <Field label="Patient age" htmlFor="tc-age" error={e.age?.message} className="col-span-2">
          <Input id="tc-age" inputMode="numeric" {...register('age')} />
        </Field>
        <Field label="Gender" htmlFor="tc-gender" className="col-span-2">
          <NativeSelect id="tc-gender" {...register('gender')}>
            <option>Male</option>
            <option>Female</option>
          </NativeSelect>
        </Field>
      </div>
      <div className="flex items-center justify-between gap-4 border-t px-5 py-4">
        <p className="text-sm">
          <b className="block text-xl tabular-nums">{money(total)}</b>
          <span className="text-muted-foreground">Pay when we collect</span>
        </p>
        <Button type="submit" disabled={book.isPending}>
          {book.isPending && <LoaderCircle className="animate-spin" />}
          Book tests
        </Button>
      </div>
    </form>
  );
}

function Choice({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn('rounded-lg border px-2 py-2 text-sm font-medium outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring', on && 'border-primary bg-primary text-primary-foreground hover:bg-primary')}>
      {children}
    </button>
  );
}
