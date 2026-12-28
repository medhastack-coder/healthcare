import { House, Hospital, Plus, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/misc';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs } from '@/components/ui/tabs';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { ErrorState } from '@/components/query-state';
import { SearchInput } from '@/components/search-input';
import { UserAvatar } from '@/components/user-avatar';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlParams } from '@/hooks/use-url-params';
import { formatDate, formatTime, money } from '@/lib/format';
import { useBranchId } from '@/stores/branch-store';
import { useUiStore } from '@/stores/ui-store';
import type { LabOrder, LabStage, VisitType } from '@/types/care';
import { AdvanceButton } from '../components/advance-button';
import { LabPipeline } from '../components/lab-pipeline';
import { PhlebotomistSelect } from '../components/phlebotomist-select';
import { LabStageBadge } from '../components/stage-badge';
import { useLabOrders } from '../hooks';

function OrderRow({ o }: { o: LabOrder }) {
  const open = useUiStore((s) => s.openLabOrder);
  const VisitIcon = o.visit === 'home' ? House : Hospital;
  return (
    <TableRow className="cursor-pointer" onClick={() => open(o.id)}>
      <TableCell>
        <div className="flex items-center gap-3">
          <UserAvatar name={o.patient.name} />
          <div className="min-w-0">
            <button className="block truncate font-medium hover:underline">{o.patient.name}</button>
            <p className="truncate text-xs text-muted-foreground">
              {o.id}, {o.source}
            </p>
          </div>
        </div>
      </TableCell>
      <TableCell className="max-w-56">
        <p className="truncate">{o.tests.map((t) => t.name).join(', ')}</p>
        <p className="text-xs text-muted-foreground">
          {money(o.amount)} {o.paid ? 'paid' : 'due'}
        </p>
      </TableCell>
      <TableCell className="hidden lg:table-cell">
        <p className="flex items-center gap-1.5">
          <VisitIcon className="size-3.5 text-muted-foreground" />
          {o.visit === 'home' ? 'Home visit' : 'Walk-in'}
        </p>
        <p className="text-xs text-muted-foreground">{o.branch.name}</p>
      </TableCell>
      <TableCell className="whitespace-nowrap">
        <p>{formatDate(o.slotStart, { weekday: 'short', day: 'numeric', month: 'short' })}</p>
        <p className="text-xs text-muted-foreground">{formatTime(o.slotStart)}</p>
      </TableCell>
      <TableCell>
        <LabStageBadge order={o} />
      </TableCell>
      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
        {o.visit === 'home' && o.stage === 'booked' && !o.cancelled ? <PhlebotomistSelect order={o} className="ml-auto h-8 w-48" /> : <AdvanceButton order={o} size="sm" variant="outline" />}
      </TableCell>
    </TableRow>
  );
}

export default function LabOrdersPage() {
  const [params, set] = useUrlParams();
  const q = params.get('q') ?? '';
  const search = useDebouncedValue(q, 250);
  const setNewOpen = useUiStore((s) => s.setNewLabOrderOpen);
  const visit = (params.get('visit') as VisitType | null) ?? undefined;
  const stage = (params.get('stage') as LabStage | null) ?? undefined;
  const query = useLabOrders({ branchId: useBranchId(), q: search || undefined, visit, stage });

  return (
    <>
      <PageHeader
        title="Lab orders"
        description="Every blood test from booking to report."
        actions={
          <Button onClick={() => setNewOpen(true)}>
            <Plus />
            New lab order
          </Button>
        }
      />
      <LabPipeline counts={query.data?.counts ?? {}} value={stage ?? null} onChange={(s) => set({ stage: s })} />
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          aria-label="Where the sample is taken"
          value={visit ?? 'all'}
          onValueChange={(v) => set({ visit: v === 'all' ? null : v })}
          items={[
            { value: 'all', label: 'All orders' },
            { value: 'home', label: 'Home visits' },
            { value: 'branch', label: 'Walk-ins' },
          ]}
        />
        <SearchInput className="w-full sm:w-72" placeholder="Patient, test, order or tube number" aria-label="Search lab orders" value={q} onChange={(e) => set({ q: e.target.value })} />
      </div>
      {query.isError ? (
        <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
      ) : query.isPending ? (
        <Skeleton className="h-96" />
      ) : (
        <div className="overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>Tests</TableHead>
                <TableHead className="hidden lg:table-cell">Visit</TableHead>
                <TableHead>Slot</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead className="text-right">Next step</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data.data.map((o) => (
                <OrderRow key={o.id} o={o} />
              ))}
              {query.data.data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6}>
                    <EmptyState icon={SearchX}>No orders match these filters.</EmptyState>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
