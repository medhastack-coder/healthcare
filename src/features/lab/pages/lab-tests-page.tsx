import { useState } from 'react';
import { Plus, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs } from '@/components/ui/tabs';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { SearchInput } from '@/components/search-input';
import { useUrlParams } from '@/hooks/use-url-params';
import { money } from '@/lib/format';
import { TestDialog } from '../components/test-dialog';
import { useLabTests, useToggleLabTest } from '../hooks';

export default function LabTestsPage() {
  const query = useLabTests();
  const toggle = useToggleLabTest();
  const [params, set] = useUrlParams();
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const kind = params.get('kind') === 'package' ? 'package' : 'test';

  return (
    <>
      <PageHeader
        title="Lab tests"
        description="Tests and health packages patients can book."
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus />
            Add test
          </Button>
        }
      />
      <QueryState query={query}>
        {(tests) => {
          const name = (id: string) => tests.find((t) => t.id === id)?.name ?? id;
          const shown = tests.filter((t) => t.kind === kind && `${t.name} ${t.category}`.toLowerCase().includes(q.toLowerCase()));
          return (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <Tabs
                  aria-label="Catalogue"
                  value={kind}
                  onValueChange={(v) => set({ kind: v === 'test' ? null : v })}
                  items={[
                    { value: 'test', label: 'Single tests', count: tests.filter((t) => t.kind === 'test').length },
                    { value: 'package', label: 'Health packages', count: tests.filter((t) => t.kind === 'package').length },
                  ]}
                />
                <SearchInput className="w-full sm:w-64" placeholder="Search tests" aria-label="Search tests" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <div className="overflow-hidden rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{kind === 'test' ? 'Test' : 'Package'}</TableHead>
                      <TableHead className="hidden md:table-cell">Sample</TableHead>
                      <TableHead className="hidden sm:table-cell">Report in</TableHead>
                      <TableHead className="hidden lg:table-cell">Home visit</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead className="text-right">Bookable</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {shown.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell>
                          <p className="font-medium">{t.name}</p>
                          <p className="max-w-md text-xs text-muted-foreground">{t.includes ? t.includes.map(name).join(', ') : `${t.category}, ${t.parameters} ${t.parameters === 1 ? 'parameter' : 'parameters'}`}</p>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          {t.sample}
                          {t.fasting && <span className="block text-xs text-muted-foreground">Fasting</span>}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">{t.reportHours} hours</TableCell>
                        <TableCell className="hidden lg:table-cell">{t.homeCollection ? 'Yes' : 'Branch only'}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          <span className="font-semibold">{money(t.price)}</span>
                          <span className="block text-xs text-muted-foreground line-through">{money(t.mrp)}</span>
                        </TableCell>
                        <TableCell className="text-right">
                          <Switch checked={t.active} onCheckedChange={(active) => toggle.mutate({ id: t.id, active })} aria-label={`${t.name} bookable`} />
                        </TableCell>
                      </TableRow>
                    ))}
                    {shown.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6}>
                          <EmptyState icon={SearchX}>No tests match.</EmptyState>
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
      <TestDialog open={adding} onOpenChange={setAdding} />
    </>
  );
}
