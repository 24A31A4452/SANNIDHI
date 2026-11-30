import { apiClient } from './client';
import { AttendanceRecord, MarkAttendancePayload, AttendanceFilter } from '../../types/attendance';

export const attendanceApi = {
  getRecords: async (filter?: AttendanceFilter): Promise<AttendanceRecord[]> => {
    const response = await apiClient.get<AttendanceRecord[]>('/attendance', { params: filter });
    return response.data;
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
    markedBy: { userId: string; name: string; role: 'admin' | 'faculty' | 'cr' }
  ): Promise<AttendanceRecord> => {
    const response = await apiClient.post<AttendanceRecord>('/attendance', { ...payload, markedBy });
    return response.data;
  },

  resetAllAttendance: async (): Promise<{ message: string }> => {
    const response = await apiClient.post<{ message: string }>('/attendance/reset');
    return response.data;
  },
};
