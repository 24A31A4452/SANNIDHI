import { apiClient } from './client';
import { Department } from '../../types/department';
import { apiCache } from './cache';

export const departmentApi = {
  getAll: async (): Promise<Department[]> => {
    return apiCache.fetchWithCache(
      'departments:all',
      async () => {
        const response = await apiClient.get<Department[]>('/departments');
        return response.data;
      },
      300000 // 5 minutes TTL
    );
  },

  create: async (data: Omit<Department, 'id' | 'studentCount' | 'facultyCount' | 'totalClasses' | 'createdAt'>): Promise<Department> => {
    const response = await apiClient.post<Department>('/departments', data);
    apiCache.invalidate('departments');
    return response.data;
  },

  update: async (id: string, updates: Partial<Department>): Promise<Department> => {
    const response = await apiClient.put<Department>(`/departments/${id}`, updates);
    apiCache.invalidate('departments');
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/departments/${id}`);
    apiCache.invalidate('departments');
  },
};
