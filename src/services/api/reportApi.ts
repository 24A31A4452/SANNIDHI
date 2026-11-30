import { apiClient } from './client';
import {
  AttendanceReportFilter,
  AnalyticsResponse,
  DailyReportRow,
  StudentReportRow,
  SubjectReportRow,
} from '../../types/report';
import { apiCache } from './cache';

export const reportApi = {
  getAnalytics: async (filter: AttendanceReportFilter): Promise<AnalyticsResponse> => {
    const cacheKey = `reports:analytics:${JSON.stringify(filter || {})}`;
    return apiCache.fetchWithCache(
      cacheKey,
      async () => {
        const response = await apiClient.get<AnalyticsResponse>('/reports/analytics', { params: filter });
        return response.data;
      },
      20000 // 20s TTL with SWR
    );
  },

  getDailyReport: async (filter: AttendanceReportFilter): Promise<DailyReportRow[]> => {
    const cacheKey = `reports:daily:${JSON.stringify(filter || {})}`;
    return apiCache.fetchWithCache(
      cacheKey,
      async () => {
        const response = await apiClient.get<DailyReportRow[]>('/reports/daily', { params: filter });
        return response.data;
      },
      30000
    );
  },

  getStudentReport: async (filter: AttendanceReportFilter): Promise<StudentReportRow[]> => {
    const cacheKey = `reports:students:${JSON.stringify(filter || {})}`;
    return apiCache.fetchWithCache(
      cacheKey,
      async () => {
        const response = await apiClient.get<StudentReportRow[]>('/reports/students', { params: filter });
        return response.data;
      },
      30000
    );
  },

  getSubjectReport: async (filter: AttendanceReportFilter): Promise<SubjectReportRow[]> => {
    const cacheKey = `reports:subjects:${JSON.stringify(filter || {})}`;
    return apiCache.fetchWithCache(
      cacheKey,
      async () => {
        const response = await apiClient.get<SubjectReportRow[]>('/reports/subjects', { params: filter });
        return response.data;
      },
      30000
    );
  },
};
