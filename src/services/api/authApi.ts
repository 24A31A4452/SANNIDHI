import { apiClient, IS_MOCK_FALLBACK_ENABLED } from './client';
import {
  User,
  LoginCredentials,
  SendOtpPayload,
  SendOtpResponse,
  VerifyOtpChangePasswordPayload,
  VerifyOtpChangePasswordResponse,
} from '../../types/auth';
import { mockStore } from '../../mock/mockService';

export const authApi = {
  login: async (credentials: LoginCredentials): Promise<{ user: User; token: string }> => {
    if (IS_MOCK_FALLBACK_ENABLED) {
      const input = credentials.username.trim();
      const accounts = mockStore.getAccounts();
      const matched = accounts.find((a) => a.username.toLowerCase() === input.toLowerCase());

      if (input.toLowerCase() === 'admin' || (matched && matched.role === 'admin')) {
        const user: User = {
          id: matched?.id || 'acc-admin',
          username: 'admin',
          name: 'Academic Administrator',
          email: matched?.email || 'admin@SANNIDHI .edu',
          role: 'admin',
          isActive: true,
          isFirstLogin: matched?.isFirstLogin || false,
          createdAt: matched?.createdAt || '2024-01-01',
        };
        return { user, token: 'demo-jwt-admin-token' };
      }

      // Check faculty
      const faculty = mockStore.getFaculty();
      const matchedFaculty = faculty.find(
        (f) => f.facultyId.toLowerCase() === input.toLowerCase() || f.email.toLowerCase() === input.toLowerCase()
      );
      if (matchedFaculty) {
        const user: User = {
          id: matchedFaculty.id,
          username: matchedFaculty.facultyId,
          name: matchedFaculty.fullName,
          email: matchedFaculty.email,
          role: 'faculty',
          departmentId: matchedFaculty.departmentId,
          departmentName: matchedFaculty.departmentName,
          facultyId: matchedFaculty.facultyId,
          phone: matchedFaculty.phoneNumber,
          isActive: matchedFaculty.accountStatus === 'active',
          isFirstLogin: false,
          createdAt: matchedFaculty.joiningDate,
        };
        return { user, token: 'demo-jwt-faculty-token' };
      }

      // Check student
      const students = mockStore.getStudents();
      const matchedStudent = students.find(
        (s) => s.rollNumber.toLowerCase() === input.toLowerCase() || s.email.toLowerCase() === input.toLowerCase()
      );
      if (matchedStudent) {
        const user: User = {
          id: matchedStudent.id,
          username: matchedStudent.rollNumber,
          name: matchedStudent.fullName,
          email: matchedStudent.email,
          role: 'student',
          departmentId: matchedStudent.departmentId,
          departmentName: matchedStudent.departmentName,
          rollNumber: matchedStudent.rollNumber,
          isClassRepresentative: matchedStudent.isClassRepresentative || false,
          authorizedForCR: matchedStudent.authorizedForCR || false,
          phone: matchedStudent.phoneNumber,
          isActive: matchedStudent.accountStatus === 'active',
          isFirstLogin: false,
          createdAt: matchedStudent.academicYear,
        };
        return { user, token: 'demo-jwt-student-token' };
      }

      throw new Error('Invalid credentials. Please enter a valid Roll Number, Faculty ID, or Admin username.');
    }

    const response = await apiClient.post<{ user: User; token: string }>('/auth/login', credentials);
    return response.data;
  },

  getCurrentUser: async (): Promise<User> => {
    if (IS_MOCK_FALLBACK_ENABLED) {
      const stored = localStorage.getItem('SANNIDHI _user');
      if (stored) return JSON.parse(stored);
      throw new Error('No session');
    }
    const response = await apiClient.get<User>('/auth/me');
    return response.data;
  },

  sendOtp: async (payload: SendOtpPayload): Promise<SendOtpResponse> => {
    const response = await apiClient.post<SendOtpResponse>('/auth/send-otp', payload);
    return response.data;
  },

  verifyOtpAndChangePassword: async (payload: VerifyOtpChangePasswordPayload): Promise<VerifyOtpChangePasswordResponse> => {
    const response = await apiClient.post<VerifyOtpChangePasswordResponse>('/auth/verify-otp-change-password', payload);
    return response.data;
  },

  getMaskedEmail: async (identifier: string): Promise<{ username: string; name: string; maskedEmail: string }> => {
    const response = await apiClient.get<{ username: string; name: string; maskedEmail: string }>(
      `/auth/masked-email?username=${encodeURIComponent(identifier)}`
    );
    return response.data;
  },

  logout: async (): Promise<void> => {
    if (!IS_MOCK_FALLBACK_ENABLED) {
      try {
        await apiClient.post('/auth/logout');
      } catch (e) {
        console.warn('Backend logout failed', e);
      }
    }
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<void> => {
    if (IS_MOCK_FALLBACK_ENABLED) {
      return;
    }
    await apiClient.post('/auth/change-password', { currentPassword, newPassword });
  },

  firstTimeChangePassword: async (payload: { currentPassword?: string; newPassword: string; confirmPassword?: string; userId?: string }): Promise<{ user: User; token: string; message: string }> => {
    const response = await apiClient.post<{ user: User; token: string; message: string }>('/auth/first-time-change-password', payload);
    return response.data;
  },
};
