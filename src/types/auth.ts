export type UserRole = 'admin' | 'faculty' | 'student';

export interface User {
  id: string;
  username: string; // Roll number, Faculty ID, or Admin username
  name: string;
  email: string;
  maskedEmail?: string;
  role: UserRole;
  avatarUrl?: string;
  departmentId?: string;
  departmentName?: string;
  isFirstLogin?: boolean;
  mustChangePassword?: boolean;
  isActive: boolean;
  phone?: string;
  assignedClassesCount?: number;
  rollNumber?: string;
  facultyId?: string;
  isClassRepresentative?: boolean;
  authorizedForCR?: boolean;
  representativeRole?: 'CR' | 'GR' | string;
  attendancePercentage?: number;
  year?: number;
  section?: string;
  academicYear?: string;
  createdAt: string;
}

export interface AuthSession {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface LoginCredentials {
  username: string;
  password: string;
  rememberMe?: boolean;
}

export interface PasswordResetPayload {
  userId: string;
  newPassword?: string;
  forceNextReset?: boolean;
}

export interface SendOtpPayload {
  userId?: string;
  username?: string;
  rollNumber?: string;
  email?: string;
}

export interface SendOtpResponse {
  message: string;
  maskedEmail: string;
  cooldownSeconds: number;
  expiresInSeconds: number;
  devOtp?: string;
}

export interface VerifyOtpChangePasswordPayload {
  userId?: string;
  username?: string;
  rollNumber?: string;
  email?: string;
  otp: string;
  newPassword: string;
  confirmPassword: string;
}

export interface VerifyOtpChangePasswordResponse {
  message: string;
  user: User;
  token: string;
}
