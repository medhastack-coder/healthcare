import { useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { motion } from 'motion/react';
import { CalendarDays, ClipboardList, CreditCard, FileText, FlaskConical, House, LogOut, Package, Pill, ShoppingCart, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { LogoMark, ThemeToggle } from '@/components/brand';
import { UserAvatar } from '@/components/user-avatar';
import { AnimatedOutlet } from '@/components/motion/animated-outlet';
import { useCartCount } from '@/stores/cart-store';
import { useSessionStore } from '@/stores/session-store';
import { cn } from '@/lib/utils';
import { spring } from '@/design-system/motion';
import { usePortalProfile, usePortalSignOut } from '../hooks';
import { SignInCard } from './sign-in-card';

const NAV = [
  { to: '/portal', label: 'Home', icon: House, end: true },
  { to: '/portal/appointments', label: 'Appointments', icon: CalendarDays },
  { to: '/portal/tests', label: 'Lab tests', icon: FlaskConical },
  { to: '/portal/medicines', label: 'Medicines', icon: Pill },
  { to: '/portal/orders', label: 'Orders & reports', icon: ClipboardList },
];

/** Kept in the account menu so the main navigation stays short */
const ACCOUNT = [
  { to: '/portal/profile', label: 'Profile', icon: User },
  { to: '/portal/packages', label: 'Packages', icon: Package },
  { to: '/portal/payments', label: 'Payments', icon: CreditCard },
  { to: '/portal/files', label: 'Files', icon: FileText },
];

function PortalNav({ id }: { id: string }) {
  return (
    <nav className="inline-flex h-9 items-center gap-0.5 rounded-lg bg-muted p-1 text-muted-foreground">
      {NAV.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cn('relative inline-flex h-full items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors hover:text-foreground', isActive && 'text-primary')}>
          {({ isActive }) => (
            <>
              {isActive && <motion.span layoutId={`portal-nav-${id}`} transition={spring.snappy} className="absolute inset-0 rounded-md bg-background shadow-[0_1px_3px_0_rgb(0_0_0/0.1)]" />}
              <n.icon className="relative size-4" />
              <span className="relative">{n.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

/** Customer portal shell. Signed-out visitors see the passwordless sign-in. */
export default function PortalLayout() {
  const signedIn = !!useSessionStore((s) => s.customerToken);
  const profile = usePortalProfile();
  const signOut = usePortalSignOut();
  const { pathname } = useLocation();
  const cartCount = useCartCount();

  useEffect(() => {
    const label = [...NAV, ...ACCOUNT].find((n) => ('end' in n && n.end ? pathname === n.to : pathname.startsWith(n.to)))?.label ?? 'My bookings';
    document.title = `${label} · Samaya Clinic`;
  }, [pathname]);

  if (!signedIn) return <SignInCard />;

  return (
    <div className="min-h-svh bg-muted/30">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link to="/portal" className="flex items-center gap-2 font-semibold">
            <LogoMark />
            <span className="hidden sm:inline">Samaya Clinic</span>
          </Link>
          <div className="ml-2 hidden lg:block">
            <PortalNav id="desktop" />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/portal/cart" aria-label={`Cart, ${cartCount} items`}>
                <ShoppingCart />
                <span className="hidden sm:inline">Cart</span>
                {cartCount > 0 && <span className="rounded-full bg-primary px-1.5 text-xs font-semibold tabular-nums text-primary-foreground">{cartCount}</span>}
              </Link>
            </Button>
            <ThemeToggle size="icon-sm" />
            {profile.data && (
              <DropdownMenu>
                <DropdownMenuTrigger className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Account menu">
                  <UserAvatar name={profile.data.name} />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  {ACCOUNT.map((n) => (
                    <DropdownMenuItem key={n.to} asChild>
                      <Link to={n.to}>
                        <n.icon />
                        {n.label}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={signOut}>
                    <LogOut />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
        <div className="overflow-x-auto border-t px-4 py-2 lg:hidden">
          <PortalNav id="mobile" />
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        <AnimatedOutlet />
      </main>
    </div>
  );
}
