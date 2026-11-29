import { apiClient } from './client';
import { SystemSettings } from '../../types/settings';

export const settingsApi = {
  getSettings: async (): Promise<SystemSettings> => {
    const response = await apiClient.get<SystemSettings>('/settings');
    return response.data;
  },

  updateSettings: async (updates: Partial<SystemSettings>): Promise<SystemSettings> => {
    const response = await apiClient.put<SystemSettings>('/settings', updates);
    return response.data;
  },
};
