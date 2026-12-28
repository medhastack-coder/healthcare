import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { CircleCheck, UserX, Video, Wallet } from 'lucide-react';
import { pad2, sameDay } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Booking } from '@/types/domain';
import { placeBookings } from '../lanes';

const START_HOUR = 7;
const END_HOUR = 21;
const HOUR_PX = 64;
const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);

const minutesOf = (iso: string) => {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
};
const clock = (iso: string) => {
  const d = new Date(iso);
  return `${pad2(d.getHours() % 12 || 12)}:${pad2(d.getMinutes())}`;
};

export interface GridColumn {
  id: string;
  date: Date;
  header: ReactNode;
  bookings: Booking[];
}

interface Props {
  columns: GridColumn[];
  onOpen: (id: string) => void;
}

function Event({ b, lane, lanes, index, onOpen }: { b: Booking; lane: number; lanes: number; index: number; onOpen: (id: string) => void }) {
  const top = ((minutesOf(b.start) - START_HOUR * 60) / 60) * HOUR_PX;
  const height = Math.max(26, ((minutesOf(b.end) - minutesOf(b.start)) / 60) * HOUR_PX - 2);
  const muted = b.status === 'cancelled' || b.status === 'rejected';
  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: muted ? 0.45 : 1, scale: 1 }}
      transition={{ delay: Math.min(index * 0.015, 0.25), duration: 0.2 }}
      onClick={() => onOpen(b.id)}
      title={`${clock(b.start)}–${clock(b.end)} ${b.customer.name}, ${b.service.name} with ${b.provider.name}`}
      className={cn('absolute z-[1] overflow-hidden rounded-[5px] border-l-[3px] px-1.5 py-1 text-left text-[11px] leading-[1.35] text-foreground outline-none transition-shadow hover:z-10 hover:shadow-md focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring', b.status === 'pending' && 'border-dashed', muted && 'line-through')}
      style={{
        top,
        height,
        left: `calc(${(lane / lanes) * 100}% + 2px)`,
        width: `calc(${100 / lanes}% - 4px)`,
        borderLeftColor: b.service.color,
        background: `color-mix(in oklab, ${b.service.color} 24%, var(--card))`,
      }}
    >
      <p className={cn('font-medium', height > 40 && lanes > 1 ? 'line-clamp-2' : 'truncate')}>
        {lanes < 3 && (
          <span className="tabular-nums">
            {clock(b.start)}
            {lanes === 1 && `-${clock(b.end)}`}{' '}
          </span>
        )}
        <span className="font-bold">{b.customer.name.split(' ')[0]}</span>
      </p>
      {height > 40 && lanes < 3 && <p className="truncate text-[10.5px] opacity-80">{b.service.name}</p>}
      {height > 44 && lanes === 1 && (
        <span className="absolute bottom-1 right-1.5 flex gap-1 opacity-70 [&_svg]:size-3">
          {b.service.icon === 'video' && <Video aria-label="Video call" />}
          {b.paid === 'unpaid' && <Wallet aria-label="Payment due" />}
          {b.status === 'completed' && <CircleCheck aria-label="Completed" />}
          {b.status === 'noshow' && <UserX aria-label="No-show" />}
        </span>
      )}
    </motion.button>
  );
}

/** Hour grid with one column per day, or one per doctor in the staff view. */
export function TimeGrid({ columns, onOpen }: Props) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  const nowTop = ((now.getHours() * 60 + now.getMinutes() - START_HOUR * 60) / 60) * HOUR_PX;
  const showNow = nowTop > 0 && nowTop < HOURS.length * HOUR_PX && columns.some((c) => sameDay(c.date, now));
  const template = { gridTemplateColumns: `56px repeat(${columns.length}, minmax(0, 1fr))` };

  return (
    <div className="overflow-x-auto">
      <div style={{ minWidth: columns.length > 1 ? 56 + columns.length * 132 : undefined }}>
        <div className="grid border-b" style={template}>
          <div className="self-center px-1 text-center text-[10px] text-muted-foreground">
            {now.toLocaleTimeString('en', { timeZoneName: 'shortOffset' }).split(' ').at(-1)}
          </div>
          {columns.map((c) => (
            <div key={c.id} className="min-w-0 px-2 py-2.5">
              {c.header}
            </div>
          ))}
        </div>
        <div className="relative grid pt-2" style={template}>
          <div className="relative">
            {HOURS.map((h) => (
              <div key={h} className="pr-2 text-right text-[10px] leading-[1.15] text-muted-foreground" style={{ height: HOUR_PX }}>
                <span className="relative -top-1.5 block">
                  {h % 12 || 12} {h < 12 ? 'AM' : 'PM'}
                </span>
              </div>
            ))}
            {showNow && (
              <span className="absolute right-1.5 -translate-y-1/2 bg-background px-0.5 text-[10px] font-bold tabular-nums text-destructive" style={{ top: nowTop }}>
                {clock(now.toISOString())}
              </span>
            )}
          </div>
          {columns.map((c) => (
            <div key={c.id} className="relative border-l">
              {HOURS.map((h) => (
                <Fragment key={h}>
                  <div className="border-t" style={{ height: HOUR_PX / 2 }} />
                  <div className="border-t border-dashed border-border/70" style={{ height: HOUR_PX / 2 }} />
                </Fragment>
              ))}
              {showNow && (
                <div className={cn('pointer-events-none absolute inset-x-0 z-20 h-px', sameDay(c.date, now) ? 'bg-destructive' : 'bg-destructive/20')} style={{ top: nowTop }}>
                  {sameDay(c.date, now) && <span className="absolute -left-px -top-1 h-2 w-0.5 rounded bg-destructive" />}
                </div>
              )}
              {placeBookings(c.bookings).map(({ booking, lane, lanes }, i) => (
                <Event key={booking.id} b={booking} lane={lane} lanes={lanes} index={i} onOpen={onOpen} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
