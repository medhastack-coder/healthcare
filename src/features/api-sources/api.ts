import { del, get, patch, post } from '@/services/api/client';
import type { ApiEvent, ApiSource, ApiSourceInput, ApiTestResult } from '@/types/care';

export const apiSourcesApi = {
  list: () => get<ApiSource[]>('/api-sources'),
  events: () => get<ApiEvent[]>('/api-sources/events'),
  /** Calls the outside API once and shows how its fields map, without saving anything */
  test: (body: ApiSourceInput) => post<ApiTestResult>('/api-sources/test', body),
  create: (body: ApiSourceInput) => post<ApiSource>('/api-sources', body),
  setActive: (id: string, active: boolean) => patch<ApiSource>(`/api-sources/${id}`, { active }),
  remove: (id: string) => del<{ ok: true }>(`/api-sources/${id}`),
  sync: (id: string) => post<ApiEvent>(`/api-sources/${id}/sync`),
};
