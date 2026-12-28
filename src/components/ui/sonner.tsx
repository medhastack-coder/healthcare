import type { CSSProperties } from 'react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { isDarkTheme, useThemeStore } from '@/stores/theme-store';

export function Toaster(props: ToasterProps) {
  const theme = useThemeStore((s) => s.theme);
  return (
    <Sonner
      theme={isDarkTheme(theme) ? 'dark' : 'light'}
      position="top-center"
      richColors={false}
      toastOptions={{ classNames: { toast: '!font-sans', success: '[&_[data-icon]]:text-emerald-400', error: '[&_[data-icon]]:text-rose-400' } }}
      style={
        {
          '--normal-bg': 'var(--toast)',
          '--normal-text': 'var(--toast-foreground)',
          '--normal-border': 'var(--toast)',
        } as CSSProperties
      }
      {...props}
    />
  );
}
