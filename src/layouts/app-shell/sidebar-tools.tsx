import type { ReactNode } from 'react';
import { PanelLeft, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/misc';
import { NotificationsMenu } from '@/features/notifications/notifications-menu';
import { useUiStore } from '@/stores/ui-store';

/** Top of the sidebar: who/where you are, notifications, collapse, and optional search. */
export function SidebarTop({ children, onSearch }: { children: ReactNode; onSearch?: () => void }) {
  const setCollapsed = useUiStore((s) => s.setSidebarCollapsed);
  return (
    <>
      <div className="flex items-center gap-0.5">
        <div className="min-w-0 flex-1">{children}</div>
        <NotificationsMenu />
        <Button variant="ghost" size="icon-sm" className="hidden lg:inline-flex" onClick={() => setCollapsed(true)} aria-label="Hide sidebar">
          <PanelLeft />
        </Button>
      </div>
      {onSearch && (
        <button onClick={onSearch} className="mt-2 flex h-9 w-full items-center gap-2.5 rounded-lg bg-foreground/[0.06] px-2.5 text-[13px] text-muted-foreground outline-none transition-colors hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring/50">
          <Search className="size-4" />
          Search
          <Kbd className="ml-auto border-0 bg-foreground/10">Ctrl K</Kbd>
        </button>
      )}
    </>
  );
}
