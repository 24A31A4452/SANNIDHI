import { apiClient } from './client';
import { Faculty, FacultyFilter } from '../../types/faculty';
import { apiCache } from './cache';

export const facultyApi = {
  getAll: async (filter?: FacultyFilter): Promise<Faculty[]> => {
    const cacheKey = `faculty:${JSON.stringify(filter || {})}`;
    return apiCache.fetchWithCache(
      cacheKey,
      async () => {
        const response = await apiClient.get<Faculty[]>('/faculty', { params: filter });
        return response.data;
      },
      60000 // 1 minute TTL with background revalidation
    );
  },

  create: async (facultyData: Omit<Faculty, 'id' | 'assignedClasses'> & { assignedClasses?: any[] }): Promise<Faculty> => {
    const response = await apiClient.post<Faculty>('/faculty', facultyData);
    apiCache.invalidate('faculty');
    return response.data;
  },

  update: async (id: string, updates: Partial<Faculty>): Promise<Faculty> => {
    const response = await apiClient.put<Faculty>(`/faculty/${id}`, updates);
    apiCache.invalidate('faculty');
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/faculty/${id}`);
    apiCache.invalidate('faculty');
  },
};
