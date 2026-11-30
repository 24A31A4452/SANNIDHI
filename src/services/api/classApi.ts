import { apiClient } from './client';
import { ClassSection } from '../../types/class';
import { apiCache } from './cache';

export const classApi = {
  getAll: async (departmentId?: string): Promise<ClassSection[]> => {
    const cacheKey = `classes:${departmentId || 'all'}`;
    return apiCache.fetchWithCache(
      cacheKey,
      async () => {
        const response = await apiClient.get<ClassSection[]>('/classes', { params: { departmentId } });
        return response.data;
      },
      180000 // 3 minutes TTL
    );
  },

  create: async (data: Omit<ClassSection, 'id' | 'studentCount'>): Promise<ClassSection> => {
    const response = await apiClient.post<ClassSection>('/classes', data);
    apiCache.invalidate('classes');
    return response.data;
  },

  update: async (id: string, updates: Partial<ClassSection>): Promise<ClassSection> => {
    const response = await apiClient.put<ClassSection>(`/classes/${id}`, updates);
    apiCache.invalidate('classes');
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/classes/${id}`);
    apiCache.invalidate('classes');
  },
};
