import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import type { BranchDetail } from '../api';
import { FACILITIES, FACILITY_KEYS } from '../facilities';
import { useSaveBranch } from '../hooks';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter a branch name'),
  code: z.string().trim().regex(/^[A-Z]{2,4}$/, '2 to 4 capital letters'),
  address: z.string().trim().min(5, 'Enter the address'),
  city: z.string().trim().min(2, 'Enter the city'),
  phone: z.string().trim().min(7, 'Enter a phone number'),
  hours: z.string().trim().min(3, 'Enter opening hours'),
  manager: z.string().trim().min(2, 'Enter the manager'),
  pincodes: z.string().regex(/^\s*(\d{6}\s*(,\s*\d{6}\s*)*)?$/, 'Six-digit pincodes separated by commas'),
  facilities: z.array(z.enum(['clinic', 'lab', 'pharmacy', 'home-collection'])).min(1, 'Choose at least one'),
});
type Values = z.infer<typeof schema>;

function BranchForm({ branch, onDone }: { branch: BranchDetail | null; onDone: () => void }) {
  const save = useSaveBranch();
  const { register, handleSubmit, setValue, control, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: branch ? { ...branch, pincodes: branch.pincodes.join(', ') } : { name: '', code: '', address: '', city: 'Hyderabad', phone: '', hours: '7:00 AM – 9:00 PM', manager: '', pincodes: '', facilities: ['clinic'] },
  });
  const facilities = useWatch({ control, name: 'facilities' });
  const e = formState.errors;
  const submit = handleSubmit((v) => save.mutate({ ...v, id: branch?.id, pincodes: v.pincodes.split(',').map((p) => p.trim()).filter(Boolean) }, { onSuccess: onDone }));
  const text = (name: Exclude<keyof Values, 'facilities'>, label: string, className?: string, placeholder?: string) => (
    <Field label={label} htmlFor={`br-${name}`} error={e[name]?.message} className={className}>
      <Input id={`br-${name}`} placeholder={placeholder} aria-invalid={!!e[name]} {...register(name)} />
    </Field>
  );

  return (
    <form onSubmit={submit} className="mt-5 grid grid-cols-2 gap-4" noValidate>
      {text('name', 'Branch name')}
      {text('code', 'Short code', undefined, 'BNJ')}
      {text('address', 'Address', 'col-span-2')}
      {text('city', 'City')}
      {text('phone', 'Phone')}
      {text('hours', 'Opening hours')}
      {text('manager', 'Manager')}
      <Field label="What this branch offers" error={e.facilities?.message} className="col-span-2">
        <div className="grid grid-cols-2 gap-2">
          {FACILITY_KEYS.map((f) => (
            <label key={f} className="flex items-center gap-2 text-sm">
              <Checkbox checked={facilities.includes(f)} onCheckedChange={(on) => setValue('facilities', on ? [...facilities, f] : facilities.filter((x) => x !== f), { shouldValidate: true })} />
              {FACILITIES[f].label}
            </label>
          ))}
        </div>
      </Field>
      {text('pincodes', 'Pincodes for home visits and delivery', 'col-span-2', '500034, 500082')}
      <DialogFooter className="col-span-2 pt-2">
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <LoaderCircle className="animate-spin" />}
          {branch ? 'Save changes' : 'Add branch'}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** `branch` is undefined when closed, null to add one, or the branch being edited. */
export function BranchDialog({ branch, onClose }: { branch: BranchDetail | null | undefined; onClose: () => void }) {
  return (
    <Dialog open={branch !== undefined} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{branch ? 'Edit branch' : 'Add a branch'}</DialogTitle>
          <DialogDescription>Patients book at a branch, and home visits go to the branch that covers their pincode.</DialogDescription>
        </DialogHeader>
        {branch !== undefined && <BranchForm branch={branch} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  );
}
