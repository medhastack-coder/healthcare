import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiSourcesApi } from './api';

const KEY = ['api-sources'] as const;

export const useApiSources = () => useQuery({ queryKey: [...KEY, 'list'], queryFn: apiSourcesApi.list });
export const useApiEvents = () => useQuery({ queryKey: [...KEY, 'events'], queryFn: apiSourcesApi.events });
/** Failures show inside the form, not as a toast */
export const useTestApiSource = () => useMutation({ mutationFn: apiSourcesApi.test, onError: () => {} });

export function useCreateApiSource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: apiSourcesApi.create,
    onSuccess: (s) => {
      toast.success(`${s.name} connected`);
      return qc.invalidateQueries({ queryKey: KEY });
    },
  });
}

export function useSetApiSourceActive() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ id, active }: { id: string; active: boolean }) => apiSourcesApi.setActive(id, active), onSuccess: () => qc.invalidateQueries({ queryKey: KEY }) });
}

export function useRemoveApiSource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: apiSourcesApi.remove,
    onSuccess: () => {
      toast.info('Connection removed. Imported appointments are kept.');
      return qc.invalidateQueries({ queryKey: KEY });
    },
  });
}

export function useSyncApiSource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: apiSourcesApi.sync,
    onSuccess: (e) => {
      if (e.status === 'imported') toast.success(`Appointment imported: ${e.message}`);
      else toast.error(e.message);
      return Promise.all(['api-sources', 'bookings', 'dashboard', 'customers', 'branches'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
    },
  });
}
