import { apiClient } from './client';
import { ClassSection } from '../../types/class';

export const classApi = {
  getAll: async (departmentId?: string): Promise<ClassSection[]> => {
    const response = await apiClient.get<ClassSection[]>('/classes', { params: { departmentId } });
    return response.data;
  },

  create: async (data: Omit<ClassSection, 'id' | 'studentCount'>): Promise<ClassSection> => {
    const response = await apiClient.post<ClassSection>('/classes', data);
    return response.data;
  },

  update: async (id: string, updates: Partial<ClassSection>): Promise<ClassSection> => {
    const response = await apiClient.put<ClassSection>(`/classes/${id}`, updates);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/classes/${id}`);
  },
};
