import { Check, ChevronDown, Hospital, MapPin, Settings2 } from 'lucide-react';
import { Link } from 'react-router';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { WORKSPACE_ICONS } from '@/components/icons';
import { useSession, useSwitchWorkspace } from '@/features/auth/hooks';
import { useBranches } from '@/features/branches/hooks';
import { cn } from '@/lib/utils';
import { P } from '@/modules/permissions';
import { useBranchStore } from '@/stores/branch-store';
import { sidebarItemClass } from './sidebar';

/** Chooses the branch every list and calendar is filtered to, or another workspace. */
export function WorkspaceSwitcher() {
  const { data: session } = useSession();
  const switchWs = useSwitchWorkspace();
  const branches = useBranches();
  const branchId = useBranchStore((s) => s.branchId);
  const setBranchId = useBranchStore((s) => s.setBranchId);
  if (!session) return null;
  const branch = branches.data?.find((b) => b.id === branchId);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(sidebarItemClass, 'h-10')}>
        <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-foreground text-background">
          <Hospital className="!size-3.5" />
        </span>
        <span className="min-w-0 truncate text-left text-sm font-bold text-foreground">{branch?.name ?? 'All branches'}</span>
        <ChevronDown className="!size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>{session.workspace.name}</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => setBranchId(null)}>
          <Hospital />
          All branches
          {!branch && <Check className="ml-auto" />}
        </DropdownMenuItem>
        {branches.data?.map((b) => (
          <DropdownMenuItem key={b.id} onSelect={() => setBranchId(b.id)}>
            <MapPin />
            <span className="min-w-0 flex-1 truncate">{b.name}</span>
            {b.id === branch?.id && <Check className="ml-auto" />}
          </DropdownMenuItem>
        ))}
        {session.permissions.includes(P.branchesManage) && (
          <DropdownMenuItem asChild>
            <Link to="/app/branches">
              <Settings2 />
              Manage branches
            </Link>
          </DropdownMenuItem>
        )}
        {session.workspaces.length > 1 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
            {session.workspaces.map((w) => {
              const Icon = WORKSPACE_ICONS[w.icon];
              return (
                <DropdownMenuItem key={w.id} onSelect={() => w.id !== session.workspace.id && switchWs.mutate(w.id)}>
                  <Icon />
                  <span className="min-w-0 flex-1 truncate">{w.name}</span>
                  {w.id === session.workspace.id && <Check className="ml-auto" />}
                </DropdownMenuItem>
              );
            })}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
