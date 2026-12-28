import { Check, ChevronDown, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

interface FilterMenuProps {
  icon: LucideIcon;
  /** Label when nothing is selected, e.g. "All status" */
  allLabel: string;
  value: string | null;
  options: { value: string; label: string }[];
  onChange: (value: string | null) => void;
}

/** Toolbar dropdown that filters a view by one value. */
export function FilterMenu({ icon: Icon, allLabel, value, options, onChange }: FilterMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="shadow-none">
          <Icon />
          {options.find((o) => o.value === value)?.label ?? allLabel}
          <ChevronDown className="!size-3.5 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-80 min-w-44 overflow-y-auto">
        {[{ value: '', label: allLabel }, ...options].map((o) => (
          <DropdownMenuItem key={o.value} onSelect={() => onChange(o.value || null)}>
            {o.label}
            {(value ?? '') === o.value && <Check className="ml-auto" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
