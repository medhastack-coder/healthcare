import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, CircleCheck, CircleX, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, NativeSelect } from '@/components/ui/input';
import { Tabs } from '@/components/ui/tabs';
import { useBranches } from '@/features/branches/hooks';
import { FIELDS } from '../fields';
import { useCreateApiSource, useTestApiSource } from '../hooks';

const path = z.string().trim().regex(/^[\w-]+(\.[\w-]+)*$/, 'Use a path like patient.name');
const optionalPath = z.union([path, z.literal('')]);
const schema = z
  .object({
    name: z.string().trim().min(2, 'Name this connection'),
    mode: z.enum(['pull', 'webhook']),
    endpoint: z.string().trim(),
    auth: z.enum(['API key', 'Bearer token', 'Basic auth', 'None']),
    secret: z.string(),
    branchId: z.string().min(1),
    syncMinutes: z.coerce.number<string | number>(),
    mapping: z.object({ externalId: path, patientName: path, phone: optionalPath, service: path, doctor: optionalPath, start: path }),
  })
  // `when` runs these even if other fields are invalid, so every error shows at once
  .refine((v) => v.mode !== 'pull' || /^https:\/\/\S+\.\S+/.test(v.endpoint.trim()), { path: ['endpoint'], message: 'Enter a full https:// address', when: () => true })
  .refine((v) => v.auth === 'None' || !!v.secret, { path: ['secret'], message: 'Enter the key', when: () => true });

function ConnectForm({ onDone }: { onDone: () => void }) {
  const branches = useBranches();
  const test = useTestApiSource();
  const create = useCreateApiSource();
  const { register, handleSubmit, setValue, control, formState } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', mode: 'pull', endpoint: '', auth: 'API key', secret: '', branchId: 'b1', syncMinutes: 15, mapping: Object.fromEntries(FIELDS.map((f) => [f.key, f.example])) as z.input<typeof schema>['mapping'] },
  });
  const [mode, auth] = useWatch({ control, name: ['mode', 'auth'] });
  const e = formState.errors;

  return (
    <form onSubmit={handleSubmit((v) => create.mutate(v, { onSuccess: onDone }))} className="mt-5 grid grid-cols-2 gap-4" noValidate>
      <Field label="Name" htmlFor="as-name" error={e.name?.message} className="col-span-2 sm:col-span-1">
        <Input id="as-name" placeholder="Hospital booking system" {...register('name')} />
      </Field>
      <Field label="Appointments go to" htmlFor="as-branch" className="col-span-2 sm:col-span-1">
        <NativeSelect id="as-branch" {...register('branchId')}>
          {branches.data?.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label="How they arrive" className="col-span-2">
        <Tabs aria-label="How appointments arrive" className="w-full" value={mode} onValueChange={(v) => setValue('mode', v)} items={[{ value: 'pull', label: 'We fetch from their API' }, { value: 'webhook', label: 'They send to us' }]} />
      </Field>
      {mode === 'pull' ? (
        <>
          <Field label="API address" htmlFor="as-url" error={e.endpoint?.message} className="col-span-2 sm:col-span-1">
            <Input id="as-url" type="url" placeholder="https://api.example.com/appointments" {...register('endpoint')} />
          </Field>
          <Field label="Check for new ones" htmlFor="as-sync" className="col-span-2 sm:col-span-1">
            <NativeSelect id="as-sync" {...register('syncMinutes')}>
              <option value={5}>Every 5 minutes</option>
              <option value={15}>Every 15 minutes</option>
              <option value={60}>Every hour</option>
            </NativeSelect>
          </Field>
        </>
      ) : (
        <p className="col-span-2 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">You get a web address to give them once you save. They post each new appointment to it.</p>
      )}
      <Field label="Sign-in method" htmlFor="as-auth" className="col-span-2 sm:col-span-1">
        <NativeSelect id="as-auth" {...register('auth')}>
          {['API key', 'Bearer token', 'Basic auth', 'None'].map((a) => (
            <option key={a}>{a}</option>
          ))}
        </NativeSelect>
      </Field>
      {auth !== 'None' && (
        <Field label={auth === 'Basic auth' ? 'user:password' : auth} htmlFor="as-secret" error={e.secret?.message} className="col-span-2 sm:col-span-1">
          <Input id="as-secret" type="password" autoComplete="off" {...register('secret')} />
        </Field>
      )}
      <fieldset className="col-span-2">
        <legend className="text-sm font-medium">Match their fields to yours</legend>
        <div className="mt-2 grid gap-2">
          {FIELDS.map((f) => (
            <div key={f.key} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div>
                <Input aria-label={`Their field for ${f.label}`} aria-invalid={!!e.mapping?.[f.key]} className="h-8 font-mono text-xs" {...register(`mapping.${f.key}`)} />
                {e.mapping?.[f.key] && <p className="mt-1 text-xs text-destructive">Use a path like patient.name</p>}
              </div>
              <ArrowRight className="size-4 text-muted-foreground" />
              <span className="text-sm">
                {f.label} {!f.required && <span className="text-xs text-muted-foreground">(optional)</span>}
              </span>
            </div>
          ))}
        </div>
      </fieldset>
      <div className="col-span-2 empty:hidden" aria-live="polite">
        {test.isError && (
          <p className="flex items-center gap-2 text-sm font-medium text-destructive">
            <CircleX className="size-4" />
            {test.error.message}
          </p>
        )}
        {test.data && (
          <div className="overflow-hidden rounded-lg border">
            <p className="flex items-center gap-2 border-b px-3 py-2 text-sm font-medium">
              <CircleCheck className="size-4 text-success" />
              Sample received in {test.data.latencyMs} ms
            </p>
            <div className="grid sm:grid-cols-2">
              <pre className="overflow-x-auto bg-muted/60 p-3 font-mono text-[11px] leading-relaxed">{JSON.stringify(test.data.sample, null, 2)}</pre>
              <dl className="space-y-1.5 p-3 text-xs">
                {FIELDS.map((f) => (
                  <div key={f.key} className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">{f.label}</dt>
                    <dd className="truncate text-right font-medium">{f.key === 'start' && test.data.mapped.start ? new Date(test.data.mapped.start).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : (test.data.mapped[f.key] ?? 'Not mapped')}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        )}
      </div>
      <DialogFooter className="col-span-2 pt-2">
        <Button variant="outline" disabled={test.isPending} onClick={handleSubmit((v) => test.mutate(v))}>
          {test.isPending && <LoaderCircle className="animate-spin" />}
          Test connection
        </Button>
        <Button type="submit" disabled={create.isPending}>
          {create.isPending && <LoaderCircle className="animate-spin" />}
          Save connection
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ConnectDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Connect an appointment API</DialogTitle>
          <DialogDescription>Bookings made in another system appear in your calendar.</DialogDescription>
        </DialogHeader>
        {open && <ConnectForm onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
