import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { teamApi, type AssignmentMode } from './api';

export function useTeam(enabled = true) {
  return useQuery({ queryKey: ['team'], queryFn: teamApi.list, staleTime: 5 * 60_000, enabled });
}

/** Doctors who take appointments, optionally at one branch */
export function useDoctors(branchId?: string, enabled = true) {
  const query = useTeam(enabled);
  return { ...query, data: (query.data ?? []).filter((t) => t.kind === 'doctor' && (!branchId || t.branch.id === branchId)) };
}

export function useSetAccepting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, accepting }: { id: string; accepting: boolean }) => teamApi.setAccepting(id, accepting),
    onSuccess: (t) => {
      toast.info(t.accepting ? `${t.name} is accepting new bookings again` : `${t.name} won't receive new bookings. Existing bookings are kept.`);
      return qc.invalidateQueries({ queryKey: ['team'] });
    },
  });
}

export function useInvite() {
  return useMutation({
    mutationFn: teamApi.invite,
    onSuccess: (_r, vars) => {
      toast.success(`Invitation sent to ${vars.email}`);
    },
  });
}

export function useAssignmentMode() {
  return useQuery({ queryKey: ['team', 'assignment-mode'], queryFn: teamApi.assignmentMode });
}

export function useSetAssignmentMode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (mode: AssignmentMode) => teamApi.setAssignmentMode(mode),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['team', 'assignment-mode'] }),
  });
}
