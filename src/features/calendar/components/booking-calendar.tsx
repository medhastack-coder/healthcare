import { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, CircleCheck, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs } from '@/components/ui/tabs';
import { Separator, Skeleton } from '@/components/ui/misc';
import { ErrorState } from '@/components/query-state';
import { FilterMenu } from '@/components/filter-menu';
import { UserAvatar } from '@/components/user-avatar';
import { STATUS_STYLES } from '@/design-system/status';
import { useBookings } from '@/features/bookings/hooks';
import { useDoctors } from '@/features/team/hooks';
import { useUrlParams } from '@/hooks/use-url-params';
import { useBranchId } from '@/stores/branch-store';
import { useUiStore } from '@/stores/ui-store';
import { addDays, sameDay, startOfDay, startOfWeek, toDateKey } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { BookingStatus } from '@/types/domain';
import { CalendarStats } from './calendar-stats';
import { TimeGrid, type GridColumn } from './time-grid';
import { MonthGrid } from './month-grid';

type View = 'day' | 'week' | 'month' | 'staff';
const STATUSES: BookingStatus[] = ['confirmed', 'pending', 'completed', 'noshow', 'cancelled'];

function rangeFor(view: View, anchor: Date) {
  if (view === 'day' || view === 'staff') return { start: startOfDay(anchor), end: addDays(startOfDay(anchor), 1) };
  if (view === 'week') return { start: startOfWeek(anchor), end: addDays(startOfWeek(anchor), 7) };
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  return { start: startOfWeek(first), end: addDays(startOfWeek(first), 42) };
}

function titleFor(view: View, anchor: Date) {
  if (view === 'day' || view === 'staff') return anchor.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  return anchor.toLocaleDateString([], { month: 'short', year: 'numeric' });
}

function DayHeader({ date, count }: { date: Date; count: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className={cn('grid size-7 shrink-0 place-items-center rounded-md text-[15px] font-bold', sameDay(date, new Date()) && 'bg-primary text-primary-foreground')}>{date.getDate()}</span>
      <span className="min-w-0 leading-tight">
        <span className="block text-[11px] font-bold uppercase">{date.toLocaleDateString([], { weekday: 'short' })}</span>
        <span className="block truncate text-[11px] text-muted-foreground">
          {count} appointment{count === 1 ? '' : 's'}
        </span>
      </span>
    </div>
  );
}

/**
 * Appointments calendar with day, week, month and staff views. View, date and
 * filters live in the URL so a calendar view can be shared.
 * `showProviders` is off in the staff portal, where the server only returns the provider's own bookings.
 */
export function BookingCalendar({ showProviders = true }: { showProviders?: boolean }) {
  const [params, set] = useUrlParams();
  const view = (params.get('view') as View | null) ?? 'week';
  const dateParam = params.get('date');
  const anchor = useMemo(() => (dateParam ? new Date(`${dateParam}T00:00:00`) : startOfDay(new Date())), [dateParam]);
  const provider = params.get('providers');
  const status = params.get('status');
  const branchId = useBranchId();
  const branch = showProviders ? branchId : undefined;
  const doctors = useDoctors(branch, showProviders);
  const openBooking = useUiStore((s) => s.openBooking);

  const { start, end } = rangeFor(view, anchor);
  const query = useBookings({ tab: 'all', from: start.toISOString(), to: end.toISOString(), providerIds: provider ?? undefined, status: status ?? undefined, branchId: branch, perPage: 1000 });

  const step = (dir: 1 | -1) => {
    const d = view === 'month' ? new Date(anchor.getFullYear(), anchor.getMonth() + dir, 1) : addDays(anchor, view === 'week' ? 7 * dir : dir);
    set({ date: toDateKey(d) });
  };

  const bookings = query.data?.data ?? [];
  const columns: GridColumn[] =
    view === 'staff'
      ? doctors.data
          .filter((t) => !provider || t.id === provider)
          .map((t) => ({
            id: t.id,
            date: start,
            bookings: bookings.filter((b) => b.provider.id === t.id),
            header: (
              <div className="flex items-center gap-2">
                <UserAvatar name={t.name} className="size-7 text-[10px]" />
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-xs font-bold">{t.name}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">{t.branch.name}</span>
                </span>
              </div>
            ),
          }))
      : Array.from({ length: view === 'day' ? 1 : 7 }, (_, i) => {
          const date = addDays(start, i);
          const mine = bookings.filter((b) => sameDay(b.start, date));
          return { id: date.toISOString(), date, bookings: mine, header: <DayHeader date={date} count={mine.length} /> };
        });

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <Button variant="outline" size="sm" className="shadow-none" onClick={() => set({ date: null })}>
          Today
        </Button>
        <h2 className="ml-1 text-[15px] font-bold">{titleFor(view, anchor)}</h2>
        <div className="flex gap-1">
          <Button variant="outline" size="icon-sm" className="size-7 rounded-full shadow-none" onClick={() => step(-1)} aria-label="Previous">
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon-sm" className="size-7 rounded-full shadow-none" onClick={() => step(1)} aria-label="Next">
            <ChevronRight />
          </Button>
        </div>
        <Separator orientation="vertical" className="mx-1 hidden h-5 self-center sm:block" />
        <Tabs
          size="sm"
          aria-label="Calendar view"
          value={view}
          onValueChange={(v) => set({ view: v })}
          items={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }, ...(showProviders ? [{ value: 'staff' as const, label: 'Staff' }] : [])]}
        />
        <FilterMenu icon={CircleCheck} allLabel="All status" value={status} options={STATUSES.map((s) => ({ value: s, label: STATUS_STYLES[s].label }))} onChange={(v) => set({ status: v })} />
        {showProviders && <FilterMenu icon={UserRound} allLabel="All staff" value={provider} options={doctors.data.map((t) => ({ value: t.id, label: t.name }))} onChange={(v) => set({ providers: v })} />}
      </div>
      {showProviders && <CalendarStats />}
      {query.isPending ? (
        <Skeleton className="h-[520px]" />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
      ) : (
        <div className="-mx-4 border-t lg:-mx-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={`${view}-${start.toISOString()}`} initial={{ opacity: 0 }} animate={{ opacity: query.isPlaceholderData ? 0.6 : 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
              {view === 'month' ? (
                <MonthGrid month={anchor} bookings={bookings} onOpen={openBooking} onDay={(d) => set({ view: 'day', date: toDateKey(d) })} />
              ) : (
                <TimeGrid columns={columns} onOpen={openBooking} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
