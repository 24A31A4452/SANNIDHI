import { apiClient } from './client';
import { Student, StudentFilter } from '../../types/student';

export const studentApi = {
  getAll: async (filter?: StudentFilter): Promise<Student[]> => {
    const response = await apiClient.get<Student[]>('/students', { params: filter });
    return response.data;
  },

  getById: async (id: string): Promise<Student> => {
    const response = await apiClient.get<Student>(`/students/${id}`);
    return response.data;
  },

  create: async (studentData: Omit<Student, 'id'>): Promise<Student> => {
    const response = await apiClient.post<Student>('/students', studentData);
    return response.data;
  },

  bulkCreate: async (students: Omit<Student, 'id'>[]): Promise<Student[]> => {
    const response = await apiClient.post<Student[]>('/students/bulk', { students });
    return response.data;
  },

  update: async (id: string, updates: Partial<Student>): Promise<Student> => {
    const response = await apiClient.put<Student>(`/students/${id}`, updates);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/students/${id}`);
  },
};
