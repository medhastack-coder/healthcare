import { get, post, put } from '@/services/api/client';
import type { Branch, BranchInput } from '@/types/care';
import type { TeamMember } from '@/types/domain';

export interface BranchDetail extends Branch {
  staff: TeamMember[];
  today: { appointments: number; collections: number; pharmacyOrders: number };
}

export const branchesApi = {
  list: () => get<BranchDetail[]>('/branches'),
  create: (body: BranchInput) => post<BranchDetail>('/branches', body),
  update: (id: string, body: Partial<BranchInput & { open: boolean }>) => put<BranchDetail>(`/branches/${id}`, body),
};
