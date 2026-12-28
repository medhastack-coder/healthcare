import { LAB_STAGES } from '@/lib/care-flow';
import { cn } from '@/lib/utils';
import type { LabStage } from '@/types/care';
import type { LabOrderList } from '../api';
import { STAGE_ICONS } from '../stage-icons';

interface Props {
  counts: LabOrderList['counts'];
  value: string | null;
  onChange: (stage: LabStage | null) => void;
}

/** The whole lab process as one strip: how many orders sit at each stage. Click a stage to filter. */
export function LabPipeline({ counts, value, onChange }: Props) {
  return (
    <div className="mb-5 overflow-x-auto rounded-xl border">
      <ol className="grid min-w-[880px] grid-cols-8" aria-label="Orders by stage">
        {LAB_STAGES.map((s, i) => {
          const Icon = STAGE_ICONS[s.key];
          const active = value === s.key;
          const n = counts[s.key] ?? 0;
          return (
            <li key={s.key} className={cn('relative', i > 0 && 'border-l')}>
              <button aria-pressed={active} onClick={() => onChange(active ? null : s.key)} className={cn('flex h-full w-full flex-col items-start gap-3 p-3.5 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring', active && 'bg-primary text-primary-foreground hover:bg-primary')}>
                <span className="flex w-full items-center justify-between">
                  <Icon className={cn('size-[18px]', !active && 'text-primary')} />
                  <span className={cn('text-xl font-semibold leading-none tabular-nums', n === 0 && 'opacity-40')}>{n}</span>
                </span>
                <span className="text-xs font-medium">{s.short}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
