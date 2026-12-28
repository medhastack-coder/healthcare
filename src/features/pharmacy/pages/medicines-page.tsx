import { useState } from 'react';
import { PackagePlus, Plus, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs } from '@/components/ui/tabs';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { SearchInput } from '@/components/search-input';
import { useBranches } from '@/features/branches/hooks';
import { useUrlParams } from '@/hooks/use-url-params';
import { addDays, formatDate, money } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useBranchId } from '@/stores/branch-store';
import type { Medicine } from '@/types/care';
import { MedicineDialog, RestockDialog } from '../components/stock-dialogs';
import { useMedicines } from '../hooks';

const EXPIRY_WARNING_DAYS = 90;

export default function MedicinesPage() {
  const query = useMedicines();
  const branches = useBranches();
  const branchId = useBranchId();
  const [params, set] = useUrlParams();
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [restocking, setRestocking] = useState<Medicine | null>(null);
  const filter = (params.get('show') as 'low' | 'expiring' | null) ?? 'all';
  const all = branches.data?.filter((b) => b.facilities.includes('pharmacy')) ?? [];
  // A branch without a pharmacy holds no stock, so show every pharmacy instead
  const pharmacies = all.some((b) => b.id === branchId) ? all.filter((b) => b.id === branchId) : all;

  const isLow = (m: Medicine) => pharmacies.some((b) => (m.stock[b.id] ?? 0) <= m.reorderLevel);
  const isExpiring = (m: Medicine) => new Date(m.expiry) < addDays(new Date(), EXPIRY_WARNING_DAYS);

  return (
    <>
      <PageHeader
        title="Medicines"
        description="Stock, price and expiry at each pharmacy."
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus />
            Add medicine
          </Button>
        }
      />
      <QueryState query={query}>
        {(medicines) => {
          const shown = medicines.filter((m) => (filter === 'all' || (filter === 'low' ? isLow(m) : isExpiring(m))) && `${m.name} ${m.composition} ${m.category}`.toLowerCase().includes(q.toLowerCase()));
          return (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <Tabs
                  aria-label="Show"
                  value={filter}
                  onValueChange={(v) => set({ show: v === 'all' ? null : v })}
                  items={[
                    { value: 'all', label: 'All', count: medicines.length },
                    { value: 'low', label: 'Running low', count: medicines.filter(isLow).length },
                    { value: 'expiring', label: 'Expiring soon', count: medicines.filter(isExpiring).length },
                  ]}
                />
                <SearchInput className="w-full sm:w-64" placeholder="Search medicines" aria-label="Search medicines" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <div className="overflow-hidden rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Medicine</TableHead>
                      <TableHead className="hidden md:table-cell">Used for</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      {pharmacies.map((b) => (
                        <TableHead key={b.id} className="text-right">
                          {b.name}
                        </TableHead>
                      ))}
                      <TableHead className="hidden sm:table-cell">Expiry</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {shown.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell>
                          <p className="font-medium">
                            {m.name} {m.rx && <span className="ml-1 text-xs font-semibold text-noshow">Rx</span>}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {m.composition}, {m.pack}
                          </p>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">{m.category}</TableCell>
                        <TableCell className="text-right tabular-nums">{money(m.price)}</TableCell>
                        {pharmacies.map((b) => {
                          const n = m.stock[b.id] ?? 0;
                          return (
                            <TableCell key={b.id} className={cn('text-right tabular-nums', n <= m.reorderLevel && 'font-semibold text-destructive')}>
                              {n === 0 ? 'Out' : n}
                              {n > 0 && n <= m.reorderLevel && <span className="block text-xs font-normal">Low</span>}
                            </TableCell>
                          );
                        })}
                        <TableCell className={cn('hidden sm:table-cell', isExpiring(m) && 'font-semibold text-destructive')}>{formatDate(m.expiry, { month: 'short', year: 'numeric' })}</TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="ghost" onClick={() => setRestocking(m)} aria-label={`Restock ${m.name}`}>
                            <PackagePlus />
                            Restock
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {shown.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6 + pharmacies.length}>
                          <EmptyState icon={SearchX}>No medicines here.</EmptyState>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </>
          );
        }}
      </QueryState>
      <MedicineDialog open={adding} onOpenChange={setAdding} branches={pharmacies} />
      <RestockDialog medicine={restocking} branches={pharmacies} onClose={() => setRestocking(null)} />
    </>
  );
}
