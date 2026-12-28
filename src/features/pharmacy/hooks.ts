import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { PHARMACY_STAGES } from '@/lib/care-flow';
import { useBranchId } from '@/stores/branch-store';
import { pharmacyApi } from './api';

export function useMedicines() {
  return useQuery({ queryKey: ['pharmacy', 'medicines'], queryFn: pharmacyApi.medicines });
}

/** Orders at the selected branch. Polls so new online orders appear on their own. */
export function usePharmacyOrders(enabled = true) {
  const branchId = useBranchId();
  return useQuery({ queryKey: ['pharmacy', 'orders', branchId], queryFn: () => pharmacyApi.orders(branchId), refetchInterval: 10_000, enabled });
}

/** Orders not finished yet (sidebar badge) */
export function useOpenPharmacyCount(enabled = true) {
  const { data } = usePharmacyOrders(enabled);
  return data?.filter((o) => o.stage !== 'fulfilled' && o.stage !== 'cancelled').length ?? 0;
}

function usePharmacyMutation<V, R>(mutationFn: (v: V) => Promise<R>, message: (r: R) => string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (r) => {
      toast.success(message(r));
      return Promise.all(['pharmacy', 'branches'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
    },
  });
}

export const useAddMedicine = () => usePharmacyMutation(pharmacyApi.addMedicine, (m) => `${m.name} added`);
export const useRestock = () => usePharmacyMutation(({ id, ...body }: { id: string; branchId: string; quantity: number }) => pharmacyApi.restock(id, body), (m) => `${m.name} restocked`);
export const useSell = () => usePharmacyMutation(pharmacyApi.sell, (o) => `Sale ${o.id} complete`);
export const useAdvancePharmacyOrder = () => usePharmacyMutation(pharmacyApi.advance, (o) => `${o.id}: ${PHARMACY_STAGES[o.stage].label.toLowerCase()}`);
export const useCancelPharmacyOrder = () => usePharmacyMutation(pharmacyApi.cancel, (o) => `${o.id} cancelled and stock returned`);
