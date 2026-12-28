import { useCallback } from 'react';
import { Link } from 'react-router';
import { Contact, Globe, Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { BookingSheet } from '@/features/bookings/components/booking-sheet';
import { NewBookingDialog } from '@/features/bookings/components/new-booking-dialog';
import { usePendingCount } from '@/features/bookings/hooks';
import { CustomerSheet } from '@/features/customers/components/customer-sheet';
import { LabOrderSheet } from '@/features/lab/components/lab-order-sheet';
import { NewLabOrderDialog } from '@/features/lab/components/new-lab-order-dialog';
import { useOpenLabCount } from '@/features/lab/hooks';
import { useOpenPharmacyCount } from '@/features/pharmacy/hooks';
import { ServiceDialog } from '@/features/services/components/service-dialog';
import { useSession } from '@/features/auth/hooks';
import { useModHotkey } from '@/hooks/use-hotkey';
import { P } from '@/modules/permissions';
import { useModules } from '@/modules/use-modules';
import { useUiStore } from '@/stores/ui-store';
import { AppShell } from './app-shell/app-shell';
import { CommandPalette } from './app-shell/command-palette';
import { SidebarTop } from './app-shell/sidebar-tools';
import { UserMenu } from './app-shell/user-menu';
import { WorkspaceSwitcher } from './app-shell/workspace-switcher';

export default function BusinessLayout() {
  const modules = useModules('business');
  const { data: session } = useSession();
  const can = (p: string) => !!session?.permissions.includes(p);
  const pendingBookings = usePendingCount(can(P.bookingsView));
  const openLabOrders = useOpenLabCount(can(P.labView));
  const openPharmacyOrders = useOpenPharmacyCount(can(P.pharmacyManage));
  const setCommandOpen = useUiStore((s) => s.setCommandOpen);
  const setNewBookingOpen = useUiStore((s) => s.setNewBookingOpen);
  const openPalette = useCallback(() => setCommandOpen(true), [setCommandOpen]);
  useModHotkey('k', openPalette);

  return (
    <AppShell
      modules={modules}
      badges={{ pendingBookings, openLabOrders, openPharmacyOrders }}
      sidebarHeader={
        <SidebarTop onSearch={openPalette}>
          <WorkspaceSwitcher />
        </SidebarTop>
      }
      sidebarFooter={
        <UserMenu>
          <DropdownMenuItem asChild>
            <Link to="/portal">
              <Contact />
              Patient app
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/book">
              <Globe />
              Public booking page
            </Link>
          </DropdownMenuItem>
        </UserMenu>
      }
      topbarActions={
        <>
          <Button variant="ghost" size="icon-sm" onClick={openPalette} aria-label="Search">
            <Search />
          </Button>
          {can(P.bookingsManage) && (
            <Button size="icon-sm" onClick={() => setNewBookingOpen(true)} aria-label="New appointment">
              <Plus />
            </Button>
          )}
        </>
      }
      overlays={
        <>
          <BookingSheet />
          <CustomerSheet />
          {can(P.bookingsManage) && <NewBookingDialog />}
          {can(P.servicesManage) && <ServiceDialog />}
          {can(P.labView) && <LabOrderSheet />}
          {can(P.labManage) && <NewLabOrderDialog />}
          <CommandPalette modules={modules} />
        </>
      }
    />
  );
}
