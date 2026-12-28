import { useState } from 'react';
import { ArrowRight, Cable, Copy, LoaderCircle, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { StatusBadge } from '@/components/status-badge';
import { formatDate, formatTime, sameDay } from '@/lib/format';
import { copyText } from '@/lib/utils';
import type { ApiSource } from '@/types/care';
import { useUiStore } from '@/stores/ui-store';
import { ConnectDialog } from '../components/connect-dialog';
import { FIELDS } from '../fields';
import { useApiEvents, useApiSources, useRemoveApiSource, useSetApiSourceActive, useSyncApiSource } from '../hooks';

const when = (iso: string) => (sameDay(iso, new Date()) ? formatTime(iso) : `${formatDate(iso)}, ${formatTime(iso)}`);

function SourceCard({ s }: { s: ApiSource }) {
  const sync = useSyncApiSource();
  const setActive = useSetApiSourceActive();
  const remove = useRemoveApiSource();
  const [confirm, dialog] = useConfirm();
  const facts = [
    ['Goes to', s.branch.name],
    ['Arrives', s.mode === 'pull' ? `Every ${s.syncMinutes} minutes` : 'As they book'],
    ['Last one', s.lastSync ? when(s.lastSync) : 'Nothing yet'],
    ['Imported', s.failed ? `${s.imported}, ${s.failed} failed` : String(s.imported)],
  ];
  return (
    <section className="rounded-xl border p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-bold">{s.name}</h2>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
            <span className="truncate font-mono">{s.endpoint}</span>
            <Button variant="ghost" size="icon-sm" className="size-6" aria-label="Copy address" onClick={async () => ((await copyText(s.endpoint)) ? toast.success('Address copied') : toast.error('Could not copy'))}>
              <Copy className="size-3" />
            </Button>
          </p>
        </div>
        <Switch checked={s.active} onCheckedChange={(active) => setActive.mutate({ id: s.id, active })} aria-label={`${s.name} on`} />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <ul className="mt-4 grid gap-x-6 gap-y-1 border-t pt-4 text-xs sm:grid-cols-2">
        {FIELDS.map((f) => (
          <li key={f.key} className="flex items-center gap-2">
            <span className="truncate font-mono text-muted-foreground">{s.mapping[f.key] || 'not sent'}</span>
            <ArrowRight className="size-3 shrink-0 text-muted-foreground" />
            {f.label}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center gap-2">
        <Button size="sm" variant="outline" disabled={!s.active || sync.isPending} onClick={() => sync.mutate(s.id)}>
          {sync.isPending ? <LoaderCircle className="animate-spin" /> : <RefreshCw />}
          {s.mode === 'pull' ? 'Fetch now' : 'Send a test booking'}
        </Button>
        <Button
          size="sm"
          variant="ghost-destructive"
          disabled={remove.isPending}
          onClick={async () => {
            if (await confirm({ title: `Remove ${s.name}?`, description: 'New bookings from this system stop arriving. Appointments already imported stay in your calendar.', confirmLabel: 'Remove', destructive: true })) remove.mutate(s.id);
          }}
        >
          <Trash2 />
          Remove
        </Button>
        {s.maskedKey && <span className="ml-auto font-mono text-xs text-muted-foreground">Key {s.maskedKey}</span>}
      </div>
      {dialog}
    </section>
  );
}

function ActivityLog() {
  const query = useApiEvents();
  const openBooking = useUiStore((s) => s.openBooking);
  return (
    <section className="mt-6">
      <h2 className="mb-2 text-sm font-bold">Recent activity</h2>
      <QueryState query={query}>
        {(events) => (
          <div className="overflow-hidden rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead className="hidden sm:table-cell">Their ID</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">{when(e.at)}</TableCell>
                    <TableCell>{e.sourceName}</TableCell>
                    <TableCell className="hidden font-mono text-xs sm:table-cell">{e.externalId}</TableCell>
                    <TableCell>
                      <StatusBadge status={e.status} />
                    </TableCell>
                    <TableCell>
                      {e.bookingId ? (
                        <button className="text-left font-medium text-primary hover:underline" onClick={() => openBooking(e.bookingId!)}>
                          {e.message}
                        </button>
                      ) : (
                        e.message
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </QueryState>
    </section>
  );
}

export default function ApiSourcesPage() {
  const query = useApiSources();
  const [connecting, setConnecting] = useState(false);
  return (
    <>
      <PageHeader
        title="Appointment APIs"
        description="Bring in bookings made in hospital, corporate or partner systems."
        actions={
          <Button onClick={() => setConnecting(true)}>
            <Plus />
            Connect an API
          </Button>
        }
      />
      <QueryState query={query}>
        {(sources) =>
          sources.length === 0 ? (
            <EmptyState icon={Cable}>No systems connected yet.</EmptyState>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {sources.map((s) => (
                <SourceCard key={s.id} s={s} />
              ))}
            </div>
          )
        }
      </QueryState>
      <ActivityLog />
      <ConnectDialog open={connecting} onOpenChange={setConnecting} />
    </>
  );
}
