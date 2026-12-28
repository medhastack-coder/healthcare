import { get, post } from '@/services/api/client';
import type { Medicine, MedicineInput, NewPharmacyOrder, PharmacyOrder } from '@/types/care';

export const pharmacyApi = {
  medicines: () => get<Medicine[]>('/pharmacy/medicines'),
  addMedicine: (body: MedicineInput) => post<Medicine>('/pharmacy/medicines', body),
  restock: (id: string, body: { branchId: string; quantity: number }) => post<Medicine>(`/pharmacy/medicines/${id}/restock`, body),
  orders: (branchId?: string) => get<PharmacyOrder[]>('/pharmacy/orders', { branchId }),
  sell: (body: NewPharmacyOrder) => post<PharmacyOrder>('/pharmacy/orders', body),
  advance: (id: string) => post<PharmacyOrder>(`/pharmacy/orders/${id}/advance`),
  cancel: (id: string) => post<PharmacyOrder>(`/pharmacy/orders/${id}/cancel`),
};
