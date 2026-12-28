import { Link } from 'react-router';
import { Globe, Hospital } from 'lucide-react';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { BookingSheet } from '@/features/bookings/components/booking-sheet';
import { CustomerSheet } from '@/features/customers/components/customer-sheet';
import { LabOrderSheet } from '@/features/lab/components/lab-order-sheet';
import { useSession } from '@/features/auth/hooks';
import { useModules } from '@/modules/use-modules';
import { AppShell } from './app-shell/app-shell';
import { SidebarTop } from './app-shell/sidebar-tools';
import { UserMenu } from './app-shell/user-menu';

function StaffHeader() {
  const { data: session } = useSession();
  return (
    <div className="flex h-10 items-center gap-2.5 px-2">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-foreground text-background">
        <Hospital className="size-3.5" />
      </span>
      <span className="truncate text-sm font-bold text-foreground">{session?.workspace.name}</span>
    </div>
  );
}

/** Doctors and phlebotomists: their own schedule, availability, patients and home visits. */
export default function StaffLayout() {
  const modules = useModules('staff');
  return (
    <AppShell
      modules={modules}
      sidebarHeader={
        <SidebarTop>
          <StaffHeader />
        </SidebarTop>
      }
      sidebarFooter={
        <UserMenu>
          <DropdownMenuItem asChild>
            <Link to="/book">
              <Globe />
              Public booking page
            </Link>
          </DropdownMenuItem>
        </UserMenu>
      }
      overlays={
        <>
          <BookingSheet />
          <CustomerSheet />
          <LabOrderSheet />
        </>
      }
    />
  );
}
