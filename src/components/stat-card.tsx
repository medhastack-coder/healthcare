import type { LucideIcon } from 'lucide-react';
import { AnimatedNumber } from '@/components/motion/animated-number';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  icon?: LucideIcon;
  /** Numbers count up; strings are shown as-is */
  value: number | string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  hint?: string;
  /** Percent change against the previous period */
  delta?: number;
  /** What the change is measured against, e.g. "vs last week" */
  deltaLabel?: string;
  /** Set when a rise is bad news, e.g. no-shows */
  invertDelta?: boolean;
}

export function StatCard({ label, icon: Icon, value, prefix, suffix, decimals, hint, delta, deltaLabel, invertDelta }: StatCardProps) {
  const bad = delta !== undefined && delta !== 0 && delta > 0 === !!invertDelta;
  return (
    <div
      data-slot="card"
      className={cn(
        'flex h-full flex-col rounded-xl border bg-card bg-radial-[at_85%_0%] to-65% p-4 text-card-foreground',
        bad ? 'from-noshow/10 to-transparent' : 'from-info/10 to-transparent',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-semibold">{label}</p>
        {Icon && <Icon className="size-4 text-muted-foreground" />}
      </div>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-4">
        <p className="text-2xl font-semibold leading-none tabular-nums">
          {typeof value === 'number' ? <AnimatedNumber value={value} prefix={prefix} suffix={suffix} decimals={decimals} /> : value}
        </p>
        {delta !== undefined && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className={cn('rounded-full px-1.5 py-0.5 font-semibold tabular-nums', bad ? 'bg-noshow/15 text-noshow' : 'bg-info/15 text-primary')}>
              {delta > 0 ? '+' : ''}
              {delta}%
            </span>
            {deltaLabel}
          </p>
        )}
      </div>
    </div>
  );
}
