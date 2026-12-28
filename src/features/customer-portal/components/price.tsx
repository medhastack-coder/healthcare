import { money } from '@/lib/format';
import { cn } from '@/lib/utils';

export function Price({ price, mrp, large }: { price: number; mrp: number; large?: boolean }) {
  const off = Math.round((1 - price / mrp) * 100);
  return (
    <p className="tabular-nums">
      <span className={cn('font-bold', large && 'text-xl')}>{money(price)}</span>
      {off > 0 && (
        <span className="block text-xs text-muted-foreground">
          <s>{money(mrp)}</s> <span className="font-semibold text-success">{off}% off</span>
        </span>
      )}
    </p>
  );
}
