import { apiClient } from './client';
import { SystemSettings } from '../../types/settings';
import { apiCache } from './cache';

export const settingsApi = {
  getSettings: async (): Promise<SystemSettings> => {
    return apiCache.fetchWithCache(
      'settings:global',
      async () => {
        const response = await apiClient.get<SystemSettings>('/settings');
        return response.data;
      },
      300000 // 5 minutes TTL
    );
  },

  updateSettings: async (updates: Partial<SystemSettings>): Promise<SystemSettings> => {
    const response = await apiClient.put<SystemSettings>('/settings', updates);
    apiCache.invalidate('settings');
    return response.data;
  },
};
