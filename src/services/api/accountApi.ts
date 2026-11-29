import { apiClient } from './client';
import { UserAccount, CreateAccountPayload } from '../../types/account';

export const accountApi = {
  getAll: async (): Promise<UserAccount[]> => {
    const response = await apiClient.get<UserAccount[]>('/accounts');
    return response.data;
  },

  create: async (payload: CreateAccountPayload): Promise<UserAccount> => {
    const response = await apiClient.post<UserAccount>('/accounts', payload);
    return response.data;
  },

  updateStatus: async (id: string, status: 'active' | 'inactive'): Promise<UserAccount> => {
    const response = await apiClient.patch<UserAccount>(`/accounts/${id}/status`, { status });
    return response.data;
  },

  resetPassword: async (id: string, forceNextReset: boolean = true): Promise<void> => {
    await apiClient.post(`/accounts/${id}/reset-password`, { forceNextReset });
  },
};
