import { useState } from 'react';
import { Droplets, Gauge, Pill, SearchX, SprayCan, Tablets, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { QuantityStepper } from '@/components/quantity-stepper';
import { QueryState } from '@/components/query-state';
import { SearchInput } from '@/components/search-input';
import { useCartStore } from '@/stores/cart-store';
import type { Medicine } from '@/types/care';
import type { CatalogMedicine } from '../api';
import { ChipFilter } from '../components/chip-filter';
import { Price } from '../components/price';
import { usePortalCatalog } from '../hooks';

const FORM_ICON: Record<Medicine['form'], LucideIcon> = { Tablet: Tablets, Capsule: Pill, Syrup: Droplets, Ointment: SprayCan, Device: Gauge };

function MedicineCard({ m }: { m: CatalogMedicine }) {
  const qty = useCartStore((s) => s.medicines[m.id] ?? 0);
  const setQty = useCartStore((s) => s.setMedicine);
  const Icon = FORM_ICON[m.form];
  return (
    <article className="flex flex-col rounded-xl border bg-card p-4">
      <div className="flex gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-5" />
        </span>
        <div className="min-w-0">
          <h3 className="font-semibold leading-snug">{m.name}</h3>
          <p className="text-xs text-muted-foreground">{m.composition}</p>
          <p className="text-xs text-muted-foreground">{m.pack}</p>
        </div>
      </div>
      <p className="mt-2 h-4 text-xs font-medium text-noshow">{m.rx && 'Prescription needed'}</p>
      <div className="mt-auto flex items-end justify-between pt-2">
        <Price price={m.price} mrp={m.mrp} />
        {qty ? (
          <QuantityStepper value={qty} max={Math.min(m.available, 10)} label={m.name} onChange={(n) => setQty(m.id, n)} />
        ) : (
          <Button size="sm" variant="outline" disabled={!m.available} onClick={() => setQty(m.id, 1)} aria-label={`Add ${m.name}`}>
            {m.available ? 'Add' : 'Out of stock'}
          </Button>
        )}
      </div>
    </article>
  );
}

export default function PortalMedicinesPage() {
  const query = usePortalCatalog();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('All');
  return (
    <>
      <PageHeader title="Medicines" description="Delivered from the nearest branch that has everything you need." actions={<SearchInput className="w-full bg-card sm:w-72" placeholder="Search by name or salt" aria-label="Search medicines" value={q} onChange={(e) => setQ(e.target.value)} />} />
      <QueryState query={query}>
        {({ medicines }) => {
          const shown = medicines.filter((m) => (category === 'All' || m.category === category) && `${m.name} ${m.composition}`.toLowerCase().includes(q.toLowerCase()));
          return (
            <>
              <ChipFilter label="Used for" value={category} onChange={setCategory} options={['All', ...new Set(medicines.map((m) => m.category))]} />
              {shown.length === 0 ? (
                <EmptyState icon={SearchX}>No medicines match.</EmptyState>
              ) : (
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {shown.map((m) => (
                    <MedicineCard key={m.id} m={m} />
                  ))}
                </div>
              )}
            </>
          );
        }}
      </QueryState>
    </>
  );
}
