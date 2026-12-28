import { cn } from '@/lib/utils';

export function ChipFilter({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div role="group" aria-label={label} className="flex gap-2 overflow-x-auto pb-1">
      {options.map((o) => (
        <button key={o} aria-pressed={o === value} onClick={() => onChange(o)} className={cn('whitespace-nowrap rounded-full border bg-card px-3.5 py-1.5 text-sm font-medium outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring', o === value && 'border-primary bg-primary text-primary-foreground hover:bg-primary')}>
          {o}
        </button>
      ))}
    </div>
  );
}
