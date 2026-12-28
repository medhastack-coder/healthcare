import { ChevronLeft, ChevronRight, House, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/page-header';
import { EmptyState } from '@/components/empty-state';
import { QueryState } from '@/components/query-state';
import { StatCard } from '@/components/stat-card';
import { UserAvatar } from '@/components/user-avatar';
import { useTeam } from '@/features/team/hooks';
import { useUrlParams } from '@/hooks/use-url-params';
import { addDays, formatDate, formatTime, sameDay, startOfDay, toDateKey } from '@/lib/format';
import { useBranchId } from '@/stores/branch-store';
import { useUiStore } from '@/stores/ui-store';
import { PhlebotomistSelect } from '../components/phlebotomist-select';
import { VisitStop } from '../components/visit-stop';
import { useLabOrders } from '../hooks';

/** Dispatch desk: assign the day's home visits and follow each phlebotomist's round. */
export default function HomeCollectionPage() {
  const [params, set] = useUrlParams();
  const branchId = useBranchId();
  const dateParam = params.get('date');
  const day = dateParam ? new Date(`${dateParam}T00:00:00`) : startOfDay(new Date());
  const query = useLabOrders({ branchId, visit: 'home', day: toDateKey(day) });
  const team = useTeam();
  const setNewOpen = useUiStore((s) => s.setNewLabOrderOpen);
  const openOrder = useUiStore((s) => s.openLabOrder);
  const people = team.data?.filter((t) => t.kind === 'phlebotomist' && (!branchId || t.branch.id === branchId)) ?? [];

  return (
    <>
      <PageHeader
        title="Home collection"
        description="Send phlebotomists to patients' homes and follow each round."
        actions={
          <>
            <Button variant="outline" size="icon" onClick={() => set({ date: toDateKey(addDays(day, -1)) })} aria-label="Previous day">
              <ChevronLeft />
            </Button>
            <Button variant="outline" onClick={() => set({ date: null })} className="min-w-32">
              {sameDay(day, new Date()) ? 'Today' : formatDate(day, { weekday: 'short', day: 'numeric', month: 'short' })}
            </Button>
            <Button variant="outline" size="icon" onClick={() => set({ date: toDateKey(addDays(day, 1)) })} aria-label="Next day">
              <ChevronRight />
            </Button>
            <Button onClick={() => setNewOpen(true)}>
              <Plus />
              New home visit
            </Button>
          </>
        }
      />
      <QueryState query={query}>
        {({ data }) => {
          const visits = data.filter((o) => !o.cancelled).sort((a, b) => a.slotStart.localeCompare(b.slotStart));
          const waiting = visits.filter((o) => o.stage === 'booked');
          const collected = visits.filter((o) => !['booked', 'assigned', 'on_the_way'].includes(o.stage)).length;
          return (
            <>
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                <StatCard label="Home visits" value={visits.length} />
                <StatCard label="Need a phlebotomist" value={waiting.length} />
                <StatCard label="On the way" value={visits.filter((o) => o.stage === 'on_the_way').length} />
                <StatCard label="Samples collected" value={collected} />
              </div>
              {waiting.length > 0 && (
                <section className="mt-6">
                  <h2 className="mb-2 text-sm font-bold">Waiting to be assigned</h2>
                  <ul className="divide-y rounded-xl border">
                    {waiting.map((o) => (
                      <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                        <span className="w-20 text-sm font-semibold tabular-nums">{formatTime(o.slotStart)}</span>
                        <span className="min-w-52 flex-1">
                          <button onClick={() => openOrder(o.id)} className="text-sm font-semibold hover:underline">
                            {o.patient.name}
                          </button>
                          <span className="block text-xs text-muted-foreground">
                            {o.address}, {o.pincode}
                          </span>
                        </span>
                        <span className="hidden flex-1 truncate text-sm text-muted-foreground lg:block">{o.tests.map((t) => t.name).join(', ')}</span>
                        <PhlebotomistSelect order={o} className="h-8 w-full sm:w-56" />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <section className="mt-6">
                <h2 className="mb-2 text-sm font-bold">Rounds</h2>
                <div className="grid items-start gap-4 md:grid-cols-2 2xl:grid-cols-4">
                  {people.map((p) => {
                    const stops = visits.filter((o) => o.phlebotomist?.id === p.id);
                    return (
                      <div key={p.id} className="rounded-xl border p-4">
                        <div className="mb-4 flex items-center gap-3 border-b pb-3">
                          <UserAvatar name={p.name} />
                          <div className="min-w-0 flex-1 leading-tight">
                            <p className="truncate text-sm font-semibold">{p.name}</p>
                            <p className="text-xs text-muted-foreground">{p.branch.name}</p>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {stops.length} {stops.length === 1 ? 'visit' : 'visits'}
                          </p>
                        </div>
                        {stops.length === 0 ? (
                          <EmptyState icon={House} className="py-6">
                            Free all day
                          </EmptyState>
                        ) : (
                          <ol>
                            {stops.map((o, i) => (
                              <VisitStop key={o.id} order={o} last={i === stops.length - 1} />
                            ))}
                          </ol>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          );
        }}
      </QueryState>
    </>
  );
}
