import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { PanelLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AnimatedOutlet } from '@/components/motion/animated-outlet';
import { cn } from '@/lib/utils';
import { modulePath } from '@/modules/registry';
import type { ModuleDefinition } from '@/modules/types';
import { useUiStore } from '@/stores/ui-store';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

interface AppShellProps {
  modules: ModuleDefinition[];
  sidebarHeader: ReactNode;
  sidebarFooter: ReactNode;
  /** Shown in the bar at the top of small screens, where the sidebar is hidden */
  topbarActions?: ReactNode;
  badges?: Parameters<typeof Sidebar>[0]['badges'];
  /** Sheets, dialogs and palettes that any page in this portal may open */
  overlays?: ReactNode;
}

/** Grey sidebar with an inset white work surface, shared by the business and staff portals. */
export function AppShell({ modules, sidebarHeader, sidebarFooter, topbarActions, badges, overlays }: AppShellProps) {
  const { pathname } = useLocation();
  const current = modules.find((m) => pathname.startsWith(modulePath(m)));
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const setCollapsed = useUiStore((s) => s.setSidebarCollapsed);

  useEffect(() => {
    if (current) document.title = `${current.label} — Slotra`;
    window.scrollTo({ top: 0 });
  }, [current]);

  return (
    <div className="min-h-screen bg-sidebar">
      <Sidebar modules={modules} header={sidebarHeader} footer={sidebarFooter} badges={badges} />
      <div className={cn('flex min-h-screen flex-col transition-[padding] duration-300', !collapsed && 'lg:pl-60')}>
        <Topbar modules={modules} actions={topbarActions} />
        <main className={cn('w-full min-w-0 flex-1 bg-background p-4 lg:mt-2 lg:border-t lg:p-6', !collapsed && 'lg:rounded-tl-2xl lg:border-l')}>
          <div className="mx-auto max-w-[1600px]">
            {collapsed && (
              <Button variant="ghost" size="icon-sm" className="-ml-2 mb-2 hidden lg:inline-flex" onClick={() => setCollapsed(false)} aria-label="Show sidebar">
                <PanelLeft />
              </Button>
            )}
            <AnimatedOutlet />
          </div>
        </main>
      </div>
      {overlays}
    </div>
  );
}
