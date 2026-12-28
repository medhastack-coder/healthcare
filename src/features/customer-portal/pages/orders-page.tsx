import { useState } from 'react';
import { FlaskConical, Pill } from 'lucide-react';
import { Tabs } from '@/components/ui/tabs';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { ReportDialog } from '@/features/lab/components/report-dialog';
import { useUrlParams } from '@/hooks/use-url-params';
import type { LabOrder } from '@/types/care';
import { LabOrderCard, MedicineOrderCard } from '../components/order-cards';
import { usePortalOrders } from '../hooks';

export default function PortalOrdersPage() {
  const query = usePortalOrders();
  const [params, set] = useUrlParams();
  const [report, setReport] = useState<LabOrder | null>(null);
  const tab = params.get('tab') === 'medicines' ? 'medicines' : 'tests';
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Orders and reports"
        description="This page updates by itself as your order moves."
        actions={
          <Tabs
            aria-label="Order type"
            value={tab}
            onValueChange={(v) => set({ tab: v === 'tests' ? null : v })}
            items={[
              { value: 'tests', label: 'Lab tests', icon: FlaskConical, count: query.data?.lab.length },
              { value: 'medicines', label: 'Medicines', icon: Pill, count: query.data?.pharmacy.length },
            ]}
          />
        }
      />
      <QueryState query={query}>
        {({ lab, pharmacy }) => (
          <div className="space-y-4">
            {tab === 'tests' ? lab.map((o) => <LabOrderCard key={o.id} o={o} onReport={() => setReport(o)} />) : pharmacy.map((o) => <MedicineOrderCard key={o.id} o={o} />)}
            {(tab === 'tests' ? lab : pharmacy).length === 0 && <EmptyState icon={tab === 'tests' ? FlaskConical : Pill}>Nothing ordered yet.</EmptyState>}
          </div>
        )}
      </QueryState>
      <ReportDialog order={report} onClose={() => setReport(null)} />
    </div>
  );
}
