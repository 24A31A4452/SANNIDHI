import { apiClient } from './client';
import { UserAccount, CreateAccountPayload } from '../../types/account';
import { apiCache } from './cache';

export const accountApi = {
  getAll: async (): Promise<UserAccount[]> => {
    return apiCache.fetchWithCache(
      'accounts:all',
      async () => {
        const response = await apiClient.get<UserAccount[]>('/accounts');
        return response.data;
      },
      60000 // 60s TTL with SWR
    );
  },

  create: async (payload: CreateAccountPayload): Promise<UserAccount> => {
    const response = await apiClient.post<UserAccount>('/accounts', payload);
    apiCache.invalidate('accounts');
    return response.data;
  },

  updateStatus: async (id: string, status: 'active' | 'inactive'): Promise<UserAccount> => {
    const response = await apiClient.patch<UserAccount>(`/accounts/${id}/status`, { status });
    apiCache.invalidate('accounts');
    return response.data;
  },

  resetPassword: async (id: string, forceNextReset: boolean = true): Promise<void> => {
    await apiClient.post(`/accounts/${id}/reset-password`, { forceNextReset });
    apiCache.invalidate('accounts');
  },
};
