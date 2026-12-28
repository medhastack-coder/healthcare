import { Tabs } from '@/components/ui/tabs';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { useUrlParams } from '@/hooks/use-url-params';
import type { PharmacyOrder } from '@/types/care';
import { CounterSale } from '../components/counter-sale';
import { OrdersTable } from '../components/orders-table';
import { usePharmacyOrders } from '../hooks';

const isOpen = (o: PharmacyOrder) => o.stage !== 'fulfilled' && o.stage !== 'cancelled';

export default function PharmacyPage() {
  const [params, set] = useUrlParams();
  const tab = (params.get('tab') as 'open' | 'done' | 'sale' | null) ?? 'open';
  const query = usePharmacyOrders();
  const open = query.data?.filter(isOpen).length;
  return (
    <>
      <PageHeader
        title="Pharmacy"
        description="Online medicine orders and sales at the counter."
        actions={
          <Tabs
            aria-label="Pharmacy view"
            value={tab}
            onValueChange={(t) => set({ tab: t === 'open' ? null : t })}
            items={[
              { value: 'open', label: 'Open orders', count: open },
              { value: 'done', label: 'Finished' },
              { value: 'sale', label: 'Counter sale' },
            ]}
          />
        }
      />
      {tab === 'sale' ? <CounterSale onSold={() => set({ tab: 'done' })} /> : <QueryState query={query}>{(orders) => <OrdersTable orders={orders.filter((o) => isOpen(o) === (tab === 'open'))} />}</QueryState>}
    </>
  );
}
