import { create } from 'zustand';

/**
 * Global client-only UI state: which overlay is open, and for which record.
 * Overlays live in the business shell so any page can open them.
 */
interface UiState {
  /** Mobile drawer */
  sidebarOpen: boolean;
  /** Desktop sidebar hidden to give the page more room */
  sidebarCollapsed: boolean;
  commandOpen: boolean;
  bookingId: string | null;
  customerId: string | null;
  labOrderId: string | null;
  newBookingOpen: boolean;
  newLabOrderOpen: boolean;
  /** null = closed, 'new' = create, otherwise the service id being edited */
  serviceEditor: string | null;
  setSidebarOpen: (open: boolean) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setCommandOpen: (open: boolean) => void;
  openBooking: (id: string | null) => void;
  openCustomer: (id: string | null) => void;
  openLabOrder: (id: string | null) => void;
  setNewBookingOpen: (open: boolean) => void;
  setNewLabOrderOpen: (open: boolean) => void;
  openServiceEditor: (id: string | null) => void;
}

/** Only one record sheet is ever on screen */
const closed = { bookingId: null, customerId: null, labOrderId: null };

export const useUiStore = create<UiState>()((set) => ({
  sidebarOpen: false,
  sidebarCollapsed: false,
  commandOpen: false,
  ...closed,
  newBookingOpen: false,
  newLabOrderOpen: false,
  serviceEditor: null,
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
  setCommandOpen: (commandOpen) => set({ commandOpen }),
  openBooking: (bookingId) => set({ ...closed, bookingId }),
  openCustomer: (customerId) => set({ ...closed, customerId }),
  openLabOrder: (labOrderId) => set({ ...closed, labOrderId }),
  setNewBookingOpen: (newBookingOpen) => set({ ...closed, newBookingOpen }),
  setNewLabOrderOpen: (newLabOrderOpen) => set({ ...closed, newLabOrderOpen }),
  openServiceEditor: (serviceEditor) => set({ serviceEditor }),
}));
