import * as React from 'react';
import { cn } from '@/lib/utils';

export const controlClass =
  'flex w-full rounded-md border border-input bg-transparent text-sm shadow-xs outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive/40';

export function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return <input type={type} data-slot="input" className={cn(controlClass, 'h-9 px-3 py-1 file:border-0 file:bg-transparent', className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return <textarea data-slot="textarea" className={cn(controlClass, 'min-h-18 resize-y px-3 py-2', className)} {...props} />;
}

/** Styled native <select>. Used for simple option lists where a custom popover adds nothing. */
export function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <select
      data-slot="native-select"
      className={cn(
        controlClass,
        'select-chevron h-9 cursor-pointer appearance-none pl-3 pr-8 [&>option]:bg-popover [&>option]:text-popover-foreground',
        className,
      )}
      {...props}
    />
  );
}
