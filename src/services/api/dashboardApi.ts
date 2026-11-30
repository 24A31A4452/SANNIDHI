import { apiClient } from './client';
import { DashboardResponse } from '../../types/dashboard';

export interface DashboardFilterParams {
  departmentId?: string;
  timeframe?: 'today' | 'week' | 'month' | 'semester' | 'custom';
  startDate?: string;
  endDate?: string;
  date?: string;
  viewMode?: 'day' | 'semester';
}

export const dashboardApi = {
  getStats: async (params?: DashboardFilterParams): Promise<DashboardResponse> => {
    const res = await apiClient.get<DashboardResponse>('/dashboard/stats', { params });
    return res.data;
  },
};
