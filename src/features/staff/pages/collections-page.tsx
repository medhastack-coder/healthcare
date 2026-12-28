import { useState } from 'react';
import { House } from 'lucide-react';
import { Tabs } from '@/components/ui/tabs';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { StatCard } from '@/components/stat-card';
import { useSession } from '@/features/auth/hooks';
import { VisitStop } from '@/features/lab/components/visit-stop';
import { useLabOrders } from '@/features/lab/hooks';
import { addDays, formatDate, toDateKey } from '@/lib/format';

/** The phlebotomist's round. The API only returns visits assigned to them. */
export default function CollectionsPage() {
  const { data: session } = useSession();
  const [when, setWhen] = useState<'today' | 'tomorrow'>('today');
  const day = when === 'today' ? new Date() : addDays(new Date(), 1);
  const query = useLabOrders({ visit: 'home', day: toDateKey(day) });
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={`Hi ${session?.user.name.split(' ')[0] ?? ''}`}
        description={formatDate(day, { weekday: 'long', day: 'numeric', month: 'long' })}
        actions={
          <Tabs
            aria-label="Day"
            value={when}
            onValueChange={setWhen}
            items={[
              { value: 'today', label: 'Today' },
              { value: 'tomorrow', label: 'Tomorrow' },
            ]}
          />
        }
      />
      <QueryState query={query}>
        {({ data }) => {
          const stops = data.filter((o) => !o.cancelled).sort((a, b) => a.slotStart.localeCompare(b.slotStart));
          const left = stops.filter((o) => o.stage === 'assigned' || o.stage === 'on_the_way').length;
          const carrying = stops.filter((o) => o.stage === 'collected').length;
          return (
            <>
              <div className="grid grid-cols-3 gap-3">
                <StatCard label="Visits" value={stops.length} />
                <StatCard label="Still to do" value={left} />
                <StatCard label="Samples with you" value={carrying} />
              </div>
              <div className="mt-5 rounded-xl border p-5">
                {stops.length === 0 ? (
                  <EmptyState icon={House}>No home visits {when}.</EmptyState>
                ) : (
                  <ol>
                    {stops.map((o, i) => (
                      <VisitStop key={o.id} order={o} last={i === stops.length - 1} />
                    ))}
                  </ol>
                )}
              </div>
            </>
          );
        }}
      </QueryState>
    </div>
  );
}
