import { Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  value: number;
  max: number;
  /** Names the item for screen readers */
  label: string;
  onChange: (value: number) => void;
}

/** − 2 + control. Goes down to 0, which callers treat as "remove". */
export function QuantityStepper({ value, max, label, onChange }: Props) {
  return (
    <span className="inline-flex items-center rounded-md border">
      <Button variant="ghost" size="icon-sm" className="size-7 rounded-r-none" onClick={() => onChange(value - 1)} aria-label={`One less ${label}`}>
        <Minus className="size-3.5" />
      </Button>
      <span className="min-w-6 text-center text-sm font-semibold tabular-nums">{value}</span>
      <Button variant="ghost" size="icon-sm" className="size-7 rounded-l-none" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`One more ${label}`}>
        <Plus className="size-3.5" />
      </Button>
    </span>
  );
}
