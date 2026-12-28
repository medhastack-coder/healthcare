import type { ReactNode } from 'react';
import { ChevronsUpDown, LogOut, Moon, Sun } from 'lucide-react';
import { UserAvatar } from '@/components/user-avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useLogout, useSession } from '@/features/auth/hooks';
import { cn } from '@/lib/utils';
import { isDarkTheme, useThemeStore } from '@/stores/theme-store';
import { sidebarItemClass } from './sidebar';

/** Signed-in user button at the bottom of the sidebar */
export function UserMenu({ children }: { children?: ReactNode }) {
  const { data: session } = useSession();
  const logout = useLogout();
  const dark = isDarkTheme(useThemeStore((s) => s.theme));
  const toggleTheme = useThemeStore((s) => s.toggle);
  if (!session) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(sidebarItemClass, 'h-12')}>
        <UserAvatar name={session.user.name} className="rounded-lg" />
        <span className="min-w-0 flex-1 text-left leading-tight">
          <span className="block truncate font-semibold text-foreground">{session.user.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{session.user.email}</span>
        </span>
        <ChevronsUpDown className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-56">
        {children}
        <DropdownMenuItem onSelect={toggleTheme}>
          {dark ? <Sun /> : <Moon />}
          {dark ? 'Light theme' : 'Dark theme'}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => logout.mutate()}>
          <LogOut />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
