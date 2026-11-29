import { apiClient } from './client';
import { Faculty, FacultyFilter } from '../../types/faculty';

export const facultyApi = {
  getAll: async (filter?: FacultyFilter): Promise<Faculty[]> => {
    const response = await apiClient.get<Faculty[]>('/faculty', { params: filter });
    return response.data;
  },

  create: async (facultyData: Omit<Faculty, 'id' | 'assignedClasses'> & { assignedClasses?: any[] }): Promise<Faculty> => {
    const response = await apiClient.post<Faculty>('/faculty', facultyData);
    return response.data;
  },

  update: async (id: string, updates: Partial<Faculty>): Promise<Faculty> => {
    const response = await apiClient.put<Faculty>(`/faculty/${id}`, updates);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/faculty/${id}`);
  },
};
