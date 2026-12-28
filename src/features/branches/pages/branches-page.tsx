import { useState } from 'react';
import { useNavigate } from 'react-router';
import { CalendarDays, Clock, MapPin, Pencil, Phone, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { UserAvatar } from '@/components/user-avatar';
import { StaggerGroup, StaggerItem } from '@/components/motion/reveal';
import { STAFF_KINDS } from '@/features/team/staff-kinds';
import { useBranchStore } from '@/stores/branch-store';
import type { BranchDetail } from '../api';
import { FACILITIES } from '../facilities';
import { useBranches, useSetBranchOpen } from '../hooks';
import { BranchDialog } from '../components/branch-dialog';

function BranchSection({ b, onEdit }: { b: BranchDetail; onEdit: () => void }) {
  const navigate = useNavigate();
  const setBranchId = useBranchStore((s) => s.setBranchId);
  const setOpen = useSetBranchOpen();
  const today = [
    [b.today.appointments, 'Appointments today'],
    [b.today.collections, 'Home visits today'],
    [b.today.pharmacyOrders, 'Medicine orders open'],
  ] as const;

  return (
    <section className="grid overflow-hidden rounded-xl border bg-card xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="flex flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">
              {b.name} <span className="ml-1 text-xs font-medium text-muted-foreground">{b.code}</span>
            </h2>
            <p className="text-sm text-muted-foreground">Managed by {b.manager}</p>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium">
            {b.open ? 'Open' : 'Closed'}
            <Switch checked={b.open} onCheckedChange={(open) => setOpen.mutate({ id: b.id, open })} aria-label={`${b.name} open for bookings`} />
          </label>
        </div>
        <div className="mt-4 space-y-1.5 text-sm text-muted-foreground [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0">
          <p className="flex gap-2">
            <MapPin />
            {b.address}, {b.city}
          </p>
          <p className="flex gap-2">
            <Clock />
            {b.hours}
          </p>
          <p className="flex gap-2">
            <Phone />
            {b.phone}
          </p>
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[13px] font-medium">
          {b.facilities.map((f) => {
            const { icon: Icon, label } = FACILITIES[f];
            return (
              <li key={f} className="flex items-center gap-1.5">
                <Icon className="size-4 text-primary" />
                {label}
              </li>
            );
          })}
        </ul>
        {b.pincodes.length > 0 && <p className="mt-3 text-xs text-muted-foreground">Home visits to {b.pincodes.join(', ')}</p>}
        <div className="mt-auto flex gap-2 pt-5">
          <Button
            size="sm"
            onClick={() => {
              setBranchId(b.id);
              navigate('/app/calendar');
            }}
          >
            <CalendarDays />
            Open calendar
          </Button>
          <Button size="sm" variant="outline" onClick={onEdit}>
            <Pencil />
            Edit
          </Button>
        </div>
      </div>
      <div className="border-t bg-muted/40 p-5 xl:border-l xl:border-t-0">
        <dl className="grid grid-cols-3 gap-3 border-b pb-4">
          {today.map(([n, label]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-xl font-semibold tabular-nums">{n}</dd>
            </div>
          ))}
        </dl>
        <h3 className="mt-4 text-[13px] font-semibold">Employees ({b.staff.length})</h3>
        {b.staff.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No one works here yet. Invite people from the Staff page.</p>
        ) : (
          <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">
            {b.staff.map((t) => (
              <li key={t.id} className="flex items-center gap-2.5 py-1.5">
                <UserAvatar name={t.name} className="border bg-background" />
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-sm font-medium">{t.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {STAFF_KINDS[t.kind].label}, {t.role}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export default function BranchesPage() {
  const query = useBranches();
  const [editing, setEditing] = useState<BranchDetail | null | undefined>(undefined);
  return (
    <>
      <PageHeader
        title="Branches"
        description="Every location, what it offers and who works there."
        actions={
          <Button onClick={() => setEditing(null)}>
            <Plus />
            Add branch
          </Button>
        }
      />
      <QueryState query={query}>
        {(branches) => (
          <StaggerGroup className="space-y-4">
            {branches.map((b) => (
              <StaggerItem key={b.id}>
                <BranchSection b={b} onEdit={() => setEditing(b)} />
              </StaggerItem>
            ))}
          </StaggerGroup>
        )}
      </QueryState>
      <BranchDialog branch={editing} onClose={() => setEditing(undefined)} />
    </>
  );
}
