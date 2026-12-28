import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { labStage } from '@/lib/care-flow';
import type { LabOrder, LabResult } from '@/types/care';
import { useBranchId } from '@/stores/branch-store';
import { labApi, type LabOrderParams } from './api';

/** Orders move while the page is open (field staff, patients), so lists poll */
const LIVE = 10_000;

export function useLabOrders(params: LabOrderParams, enabled = true) {
  return useQuery({ queryKey: ['lab', 'orders', params], queryFn: () => labApi.orders(params), placeholderData: keepPreviousData, refetchInterval: LIVE, enabled });
}

export function useLabOrder(id: string | null) {
  return useQuery({ queryKey: ['lab', 'order', id], queryFn: () => labApi.order(id!), refetchInterval: LIVE, enabled: !!id });
}

/** Orders not finished yet (sidebar badge) */
export function useOpenLabCount(enabled = true) {
  const { data } = useLabOrders({ branchId: useBranchId() }, enabled);
  return data ? data.total - (data.counts.delivered ?? 0) - (data.counts.cancelled ?? 0) : 0;
}

function useLabMutation<V>(mutationFn: (v: V) => Promise<LabOrder>, message: (o: LabOrder) => string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (o) => {
      toast.success(message(o));
      return Promise.all(['lab', 'branches'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
    },
  });
}

export const useCreateLabOrder = () => useLabMutation(labApi.create, (o) => `${o.id} booked for ${o.patient.name}`);
export const useAssignPhlebotomist = () => useLabMutation(({ id, phlebotomistId }: { id: string; phlebotomistId: string }) => labApi.assign(id, phlebotomistId), (o) => `${o.phlebotomist?.name} will visit ${o.patient.name}`);
export const useAdvanceLabOrder = () => useLabMutation(({ id, results }: { id: string; results?: LabResult[] }) => labApi.advance(id, results), (o) => `${o.patient.name}: ${labStage(o.stage).label.toLowerCase()}`);
export const useCancelLabOrder = () => useLabMutation(labApi.cancel, (o) => `${o.id} cancelled`);

export function useAnalyserResults(id: string, enabled: boolean) {
  return useQuery({ queryKey: ['lab', 'analyser', id], queryFn: () => labApi.analyser(id), enabled, staleTime: Infinity });
}

export function useLabTests(enabled = true) {
  return useQuery({ queryKey: ['lab', 'tests'], queryFn: labApi.tests, enabled });
}

export function useCreateLabTest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: labApi.createTest,
    onSuccess: (t) => {
      toast.success(`${t.name} added`);
      return qc.invalidateQueries({ queryKey: ['lab', 'tests'] });
    },
  });
}

export function useToggleLabTest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => labApi.updateTest(id, { active }),
    onSuccess: (t) => {
      toast.info(`${t.name} is ${t.active ? 'bookable' : 'hidden from patients'}`);
      return qc.invalidateQueries({ queryKey: ['lab', 'tests'] });
    },
  });
}
