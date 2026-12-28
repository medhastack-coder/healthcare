import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/page-header';
import { useUiStore } from '@/stores/ui-store';
import { BookingCalendar } from '../components/booking-calendar';

export default function CalendarPage() {
  const setNewBookingOpen = useUiStore((s) => s.setNewBookingOpen);
  return (
    <>
      <PageHeader
        title="Appointments"
        actions={
          <Button onClick={() => setNewBookingOpen(true)}>
            <Plus />
            New appointment
          </Button>
        }
      />
      <BookingCalendar />
    </>
  );
}
