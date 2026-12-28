import { get, patch, post } from '@/services/api/client';
import type { LabOrder, LabResult, LabStage, LabTest, LabTestInput, NewLabOrder, VisitType } from '@/types/care';

export interface LabOrderParams {
  branchId?: string;
  q?: string;
  visit?: VisitType;
  stage?: LabStage | 'cancelled';
  /** Local calendar day, YYYY-MM-DD */
  day?: string;
}
export interface LabOrderList {
  data: LabOrder[];
  /** Orders per stage before the stage filter is applied */
  counts: Partial<Record<LabStage | 'cancelled', number>>;
  total: number;
}

export const labApi = {
  orders: (params: LabOrderParams) => get<LabOrderList>('/lab/orders', params),
  order: (id: string) => get<LabOrder>(`/lab/orders/${id}`),
  create: (body: NewLabOrder) => post<LabOrder>('/lab/orders', body),
  assign: (id: string, phlebotomistId: string) => post<LabOrder>(`/lab/orders/${id}/assign`, { phlebotomistId }),
  advance: (id: string, results?: LabResult[]) => post<LabOrder>(`/lab/orders/${id}/advance`, { results }),
  cancel: (id: string) => post<LabOrder>(`/lab/orders/${id}/cancel`),
  analyser: (id: string) => get<LabResult[]>(`/lab/orders/${id}/analyser`),
  tests: () => get<LabTest[]>('/lab/tests'),
  createTest: (body: LabTestInput) => post<LabTest>('/lab/tests', body),
  updateTest: (id: string, body: Partial<Pick<LabTest, 'active' | 'price'>>) => patch<LabTest>(`/lab/tests/${id}`, body),
};
