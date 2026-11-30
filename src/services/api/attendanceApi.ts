import { apiClient } from './client';
import { AttendanceRecord, MarkAttendancePayload, AttendanceFilter } from '../../types/attendance';
import { apiCache } from './cache';

export const attendanceApi = {
  getRecords: async (filter?: AttendanceFilter): Promise<AttendanceRecord[]> => {
    const cacheKey = `attendance:${JSON.stringify(filter || {})}`;
    return apiCache.fetchWithCache(
      cacheKey,
      async () => {
        const response = await apiClient.get<AttendanceRecord[]>('/attendance', { params: filter });
        return response.data;
      },
      30000 // 30s TTL
    );
  },

  checkDuplicate: async (params: {
    departmentId: string;
    year: number;
    section: string;
    subjectId: string;
    date: string;
    period: number;
  }): Promise<AttendanceRecord | null> => {
    const response = await apiClient.get<AttendanceRecord | null>('/attendance/check-duplicate', { params });
    return response.data;
  },

  saveAttendance: async (
    payload: MarkAttendancePayload,
    markedBy: { userId: string; name: string; role: 'admin' | 'faculty' | 'cr' | 'gr' | string }
  ): Promise<AttendanceRecord> => {
    const response = await apiClient.post<AttendanceRecord>('/attendance', { ...payload, markedBy });
    apiCache.invalidate('attendance');
    apiCache.invalidate('student');
    apiCache.invalidate('dashboard');
    return response.data;
  },

  resetAllAttendance: async (): Promise<{ message: string }> => {
    const response = await apiClient.post<{ message: string }>('/attendance/reset');
    apiCache.invalidate();
    return response.data;
  },
};
