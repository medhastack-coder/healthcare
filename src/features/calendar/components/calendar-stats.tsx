import { StatCard } from '@/components/stat-card';
import { useBookings } from '@/features/bookings/hooks';
import { addDays, startOfDay } from '@/lib/format';
import type { Booking } from '@/types/domain';
import { useBranchId } from '@/stores/branch-store';

function summarise(list: Booking[]) {
  const active = list.filter((b) => b.status !== 'cancelled' && b.status !== 'rejected');
  const share = (s: Booking['status']) => (active.length ? Math.round((active.filter((b) => b.status === s).length / active.length) * 100) : 0);
  return { total: active.length, completed: share('completed'), noShow: share('noshow'), revenue: active.filter((b) => b.paid === 'paid').reduce((n, b) => n + b.amount, 0) };
}
const change = (now: number, before: number) => (before ? Math.round(((now - before) / before) * 100) : 0);

/** The last 7 days against the 7 days before, from the same bookings the calendar shows. */
export function CalendarStats() {
  const branchId = useBranchId();
  const today = startOfDay(new Date());
  const query = useBookings({ tab: 'all', from: addDays(today, -14).toISOString(), to: today.toISOString(), branchId, perPage: 1000 });
  const split = addDays(today, -7).toISOString();
  const list = query.data?.data ?? [];
  const now = summarise(list.filter((b) => b.start >= split));
  const before = summarise(list.filter((b) => b.start < split));
  const common = { hint: 'Last 7 days', deltaLabel: 'vs week before' };

  return (
    <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
      <StatCard {...common} label="Appointments" value={now.total} delta={change(now.total, before.total)} />
      <StatCard {...common} label="Completed" value={now.completed} suffix="%" delta={change(now.completed, before.completed)} />
      <StatCard {...common} label="No-shows" value={now.noShow} suffix="%" delta={change(now.noShow, before.noShow)} invertDelta />
      <StatCard {...common} label="Collected" value={now.revenue} prefix="₹" delta={change(now.revenue, before.revenue)} />
    </div>
  );
}
