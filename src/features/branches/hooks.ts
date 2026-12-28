import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { BranchInput } from '@/types/care';
import { branchesApi } from './api';

const KEY = ['branches'] as const;

export function useBranches() {
  return useQuery({ queryKey: KEY, queryFn: branchesApi.list });
}

export function useSaveBranch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: BranchInput & { id?: string }) => (id ? branchesApi.update(id, body) : branchesApi.create(body)),
    onSuccess: (b, vars) => {
      toast.success(vars.id ? `${b.name} updated` : `${b.name} branch added`);
      return qc.invalidateQueries({ queryKey: KEY });
    },
  });
}

export function useSetBranchOpen() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, open }: { id: string; open: boolean }) => branchesApi.update(id, { open }),
    onSuccess: (b) => {
      toast.info(b.open ? `${b.name} is open for bookings` : `${b.name} is closed for new bookings`);
      return qc.invalidateQueries({ queryKey: KEY });
    },
  });
}
