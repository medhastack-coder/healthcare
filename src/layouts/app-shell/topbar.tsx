import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import { PanelLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { modulePath } from '@/modules/registry';
import type { ModuleDefinition } from '@/modules/types';
import { useUiStore } from '@/stores/ui-store';

/** Small-screen bar with the menu button. On desktop its actions live in the sidebar. */
export function Topbar({ modules, actions }: { modules: ModuleDefinition[]; actions?: ReactNode }) {
  const { pathname } = useLocation();
  const setSidebarOpen = useUiStore((s) => s.setSidebarOpen);
  const current = modules.find((m) => pathname.startsWith(modulePath(m)));

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-sidebar px-3 lg:hidden">
      <Button variant="ghost" size="icon-sm" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
        <PanelLeft />
      </Button>
      <span className="truncate text-sm font-semibold">{current?.label}</span>
      <div className="ml-auto flex items-center gap-1.5">{actions}</div>
    </header>
  );
}
