import { apiClient } from './client';
import { Subject } from '../../types/subject';
import { apiCache } from './cache';

export const subjectApi = {
  getAll: async (departmentId?: string): Promise<Subject[]> => {
    const cacheKey = `subjects:${departmentId || 'all'}`;
    return apiCache.fetchWithCache(
      cacheKey,
      async () => {
        const response = await apiClient.get<Subject[]>('/subjects', { params: { departmentId } });
        return response.data;
      },
      180000 // 3 minutes TTL
    );
  },

  create: async (data: Omit<Subject, 'id'>): Promise<Subject> => {
    const response = await apiClient.post<Subject>('/subjects', data);
    apiCache.invalidate('subjects');
    return response.data;
  },

  update: async (id: string, updates: Partial<Subject>): Promise<Subject> => {
    const response = await apiClient.put<Subject>(`/subjects/${id}`, updates);
    apiCache.invalidate('subjects');
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/subjects/${id}`);
    apiCache.invalidate('subjects');
  },
};
