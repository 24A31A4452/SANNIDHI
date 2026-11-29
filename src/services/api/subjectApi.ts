import { apiClient } from './client';
import { Subject } from '../../types/subject';

export const subjectApi = {
  getAll: async (departmentId?: string): Promise<Subject[]> => {
    const response = await apiClient.get<Subject[]>('/subjects', { params: { departmentId } });
    return response.data;
  },

  create: async (data: Omit<Subject, 'id'>): Promise<Subject> => {
    const response = await apiClient.post<Subject>('/subjects', data);
    return response.data;
  },

  update: async (id: string, updates: Partial<Subject>): Promise<Subject> => {
    const response = await apiClient.put<Subject>(`/subjects/${id}`, updates);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/subjects/${id}`);
  },
};
