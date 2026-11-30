import { apiClient } from './client';
import { DashboardResponse } from '../../types/dashboard';
import { apiCache } from './cache';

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
    const cacheKey = `dashboard:stats:${JSON.stringify(params || {})}`;
    return apiCache.fetchWithCache(
      cacheKey,
      async () => {
        const res = await apiClient.get<DashboardResponse>('/dashboard/stats', { params });
        return res.data;
      },
      15000 // 15 seconds TTL with immediate stale-while-revalidate
    );
  },
};
