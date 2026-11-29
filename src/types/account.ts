import { UserRole } from './auth';

export interface UserAccount {
  id: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  departmentId?: string;
  departmentName?: string;
  status: 'active' | 'inactive';
  isFirstLogin: boolean;
  mustChangePassword?: boolean;
  createdAt: string;
  lastLogin?: string;
  associatedId?: string; // Roll number or Faculty ID
}

export interface CreateAccountPayload {
  username: string;
  name: string;
  email: string;
  role: UserRole;
  departmentId?: string;
  temporaryPassword?: string;
  associatedId?: string;
}
