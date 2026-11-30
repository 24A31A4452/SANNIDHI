import { apiClient } from './client';
import { Student, StudentFilter } from '../../types/student';
import { apiCache } from './cache';

export const studentApi = {
  getAll: async (filter?: StudentFilter): Promise<Student[]> => {
    const cacheKey = `students:${JSON.stringify(filter || {})}`;
    return apiCache.fetchWithCache(
      cacheKey,
      async () => {
        const response = await apiClient.get<Student[]>('/students', { params: filter });
        return response.data;
      },
      60000 // 1 minute TTL with background revalidation
    );
  },

  getById: async (id: string): Promise<Student> => {
    return apiCache.fetchWithCache(
      `student:${id}`,
      async () => {
        const response = await apiClient.get<Student>(`/students/${id}`);
        return response.data;
      },
      60000
    );
  },

  create: async (studentData: Omit<Student, 'id'>): Promise<Student> => {
    const response = await apiClient.post<Student>('/students', studentData);
    apiCache.invalidate('students');
    return response.data;
  },

  bulkCreate: async (students: Omit<Student, 'id'>[]): Promise<Student[]> => {
    const response = await apiClient.post<Student[]>('/students/bulk', { students });
    apiCache.invalidate('students');
    return response.data;
  },

  update: async (id: string, updates: Partial<Student>): Promise<Student> => {
    const response = await apiClient.put<Student>(`/students/${id}`, updates);
    apiCache.invalidate('student');
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/students/${id}`);
    apiCache.invalidate('student');
  },
};
