import { get, post, put } from '@/services/api/client';
import type { Branch, LabOrder, LabTest, Medicine, NewLabOrder, PharmacyOrder } from '@/types/care';
import type { IconKey } from '@/types/domain';

export type AppointmentStatus = 'confirmed' | 'pending' | 'completed' | 'cancelled';

export interface PortalAppointment {
  id: string;
  service: string;
  provider: string;
  start: string;
  duration: number;
  price: number;
  usesPackage: boolean;
  status: AppointmentStatus;
  location: string;
  icon: IconKey;
  online: boolean;
}

export interface PortalProfile {
  name: string;
  email: string;
  phone: string;
  timeZone: string;
  reminders: { email: boolean; sms: boolean; whatsapp: boolean; marketing: boolean };
}

export interface PortalSummary {
  pack: { name: string; left: number; total: number; bought: string; expires: string };
  membership: { name: string; perks: string; price: number; renews: string; credits: number; active: boolean };
  visitsThisYear: number;
  visitsToReward: number;
}

export interface Invoice {
  id: string;
  description: string;
  date: string;
  amount: number;
  status: 'paid' | 'refunded';
}

export interface PortalFiles {
  files: { id: string; name: string; sharedBy: string; size: string }[];
  note: { from: string; text: string };
}

/** Patients see whether something can be ordered, not each branch's stock */
export type CatalogMedicine = Omit<Medicine, 'stock' | 'reorderLevel'> & { available: number };

export interface PortalCatalog {
  tests: LabTest[];
  medicines: CatalogMedicine[];
  branches: Pick<Branch, 'id' | 'name' | 'address' | 'facilities'>[];
}

export interface PortalOrders {
  lab: LabOrder[];
  pharmacy: PharmacyOrder[];
}

export const portalApi = {
  catalog: () => get<PortalCatalog>('/portal/catalog'),
  orders: () => get<PortalOrders>('/portal/orders'),
  bookTests: (body: Omit<NewLabOrder, 'patientName' | 'phone'>) => post<LabOrder>('/portal/lab-orders', body),
  orderMedicines: (body: { items: { medicineId: string; qty: number }[]; address: string; prescription?: string }) => post<PharmacyOrder>('/portal/medicine-orders', body),
  requestMagicLink: (email: string) => post<{ ok: true }>('/portal/magic-link', { email }),
  /** Exchanges the one-time code from the emailed link for a session token */
  createSession: (code: string) => post<{ token: string }>('/portal/session', { code }),
  me: () => get<PortalProfile>('/portal/me'),
  updateMe: (body: Partial<PortalProfile>) => put<PortalProfile>('/portal/me', body),
  appointments: () => get<PortalAppointment[]>('/portal/appointments'),
  cancel: (id: string) => post<{ appointment: PortalAppointment; refund: boolean }>(`/portal/appointments/${id}/cancel`),
  slots: (id: string, date: string) => get<{ start: string; taken: boolean }[]>(`/portal/appointments/${id}/slots`, { date }),
  reschedule: (id: string, start: string) => post<PortalAppointment>(`/portal/appointments/${id}/reschedule`, { start }),
  summary: () => get<PortalSummary>('/portal/summary'),
  cancelSubscription: () => post<{ endsOn: string }>('/portal/subscription/cancel'),
  invoices: () => get<Invoice[]>('/portal/invoices'),
  files: () => get<PortalFiles>('/portal/files'),
  requestDataDeletion: () => post<{ ok: true }>('/portal/data-deletion'),
};
