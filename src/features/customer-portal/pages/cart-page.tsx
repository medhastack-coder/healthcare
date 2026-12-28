import { Link } from 'react-router';
import { ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { useCartStore } from '@/stores/cart-store';
import { MedicineCheckout } from '../components/medicine-checkout';
import { TestCheckout } from '../components/test-checkout';
import { usePortalCatalog } from '../hooks';

export default function PortalCartPage() {
  const query = usePortalCatalog();
  const hasTests = useCartStore((s) => s.tests.length > 0);
  const hasMedicines = useCartStore((s) => Object.keys(s.medicines).length > 0);
  if (!hasTests && !hasMedicines)
    return (
      <EmptyState icon={ShoppingCart} className="py-24">
        Your cart is empty.
        <div className="mt-2 flex gap-2">
          <Button size="sm" asChild>
            <Link to="/portal/tests">Browse lab tests</Link>
          </Button>
          <Button size="sm" variant="outline" asChild>
            <Link to="/portal/medicines">Browse medicines</Link>
          </Button>
        </div>
      </EmptyState>
    );
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Your cart" description={hasTests && hasMedicines ? 'Tests and medicines arrive separately, so each has its own checkout.' : undefined} />
      <QueryState query={query}>
        {(catalog) => (
          <div className="space-y-6">
            {hasTests && <TestCheckout catalog={catalog} />}
            {hasMedicines && <MedicineCheckout catalog={catalog} />}
          </div>
        )}
      </QueryState>
    </div>
  );
}
