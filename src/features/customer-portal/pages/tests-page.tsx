import { useState } from 'react';
import { Check, Clock, Plus, SearchX, UtensilsCrossed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { SearchInput } from '@/components/search-input';
import { useCartStore } from '@/stores/cart-store';
import type { LabTest } from '@/types/care';
import { ChipFilter } from '../components/chip-filter';
import { Price } from '../components/price';
import { usePortalCatalog } from '../hooks';

function AddTest({ t }: { t: LabTest }) {
  const inCart = useCartStore((s) => s.tests.includes(t.id));
  const toggle = useCartStore((s) => s.toggleTest);
  return (
    <Button size="sm" variant={inCart ? 'default' : 'outline'} aria-pressed={inCart} onClick={() => toggle(t.id)}>
      {inCart ? <Check /> : <Plus />}
      {inCart ? 'Added' : 'Add'}
    </Button>
  );
}

function Facts({ t }: { t: LabTest }) {
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground [&_svg]:size-3.5">
      <span className="flex items-center gap-1">
        <Clock />
        Report in {t.reportHours} hours
      </span>
      {t.fasting && (
        <span className="flex items-center gap-1">
          <UtensilsCrossed />
          Fasting needed
        </span>
      )}
    </p>
  );
}

export default function PortalTestsPage() {
  const query = usePortalCatalog();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('All');
  return (
    <>
      <PageHeader title="Lab tests" description="We collect the sample at your home, or you can visit a branch." />
      <QueryState query={query}>
        {({ tests }) => {
          const packages = tests.filter((t) => t.kind === 'package');
          const single = tests.filter((t) => t.kind === 'test');
          const shown = single.filter((t) => (category === 'All' || t.category === category) && t.name.toLowerCase().includes(q.toLowerCase()));
          const name = (id: string) => tests.find((t) => t.id === id)?.name;
          return (
            <>
              <h2 className="mb-3 font-bold">Health packages</h2>
              <div className="grid gap-4 md:grid-cols-3">
                {packages.map((p) => (
                  <article key={p.id} className="flex flex-col rounded-xl border bg-card p-5">
                    <h3 className="font-bold">{p.name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{p.includes?.map(name).filter(Boolean).join(', ')}</p>
                    <div className="mt-3">
                      <Facts t={p} />
                    </div>
                    <div className="mt-auto flex items-end justify-between pt-5">
                      <Price price={p.price} mrp={p.mrp} large />
                      <AddTest t={p} />
                    </div>
                  </article>
                ))}
              </div>
              <div className="mb-3 mt-8 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold">Single tests</h2>
                <SearchInput className="w-full bg-card sm:w-72" placeholder="Search for a test" aria-label="Search tests" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <ChipFilter label="Health concern" value={category} onChange={setCategory} options={['All', ...new Set(single.map((t) => t.category))]} />
              <ul className="mt-4 divide-y rounded-xl border bg-card">
                {shown.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4">
                    <div className="min-w-48 flex-1">
                      <p className="font-semibold">{t.name}</p>
                      <Facts t={t} />
                    </div>
                    <Price price={t.price} mrp={t.mrp} />
                    <AddTest t={t} />
                  </li>
                ))}
                {shown.length === 0 && <EmptyState icon={SearchX}>No tests match.</EmptyState>}
              </ul>
            </>
          );
        }}
      </QueryState>
    </>
  );
}
