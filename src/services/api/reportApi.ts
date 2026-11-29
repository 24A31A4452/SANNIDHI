import { apiClient } from './client';
import {
  AttendanceReportFilter,
  AnalyticsResponse,
  DailyReportRow,
  StudentReportRow,
  SubjectReportRow,
} from '../../types/report';

export const reportApi = {
  getAnalytics: async (filter: AttendanceReportFilter): Promise<AnalyticsResponse> => {
    const response = await apiClient.get<AnalyticsResponse>('/reports/analytics', { params: filter });
    return response.data;
  },

  getDailyReport: async (filter: AttendanceReportFilter): Promise<DailyReportRow[]> => {
    const response = await apiClient.get<DailyReportRow[]>('/reports/daily', { params: filter });
    return response.data;
  },

  getStudentReport: async (filter: AttendanceReportFilter): Promise<StudentReportRow[]> => {
    const response = await apiClient.get<StudentReportRow[]>('/reports/students', { params: filter });
    return response.data;
  },

  getSubjectReport: async (filter: AttendanceReportFilter): Promise<SubjectReportRow[]> => {
    const response = await apiClient.get<SubjectReportRow[]>('/reports/subjects', { params: filter });
    return response.data;
  },
};
