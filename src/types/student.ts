export type AccountStatus = 'active' | 'inactive' | 'suspended';

export interface Student {
  id: string;
  fullName: string;
  rollNumber: string;
  email: string;
  phoneNumber?: string;
  parentName?: string;
  parentContactNumber?: string;
  departmentId: string;
  departmentName: string;
  academicYear: string; // e.g. "2024-2025"
  year: number; // 1, 2, 3, 4
  section: string; // 'A', 'B', 'C'
  admissionYear: number;
  accountStatus: AccountStatus;
  isClassRepresentative?: boolean;
  authorizedForCR?: boolean;
  representativeRole?: 'CR' | 'GR' | string;
  attendancePercentage?: number;
  totalClasses?: number;
  attendedClasses?: number;
  avatar?: string;
}

export interface StudentFilter {
  search?: string;
  departmentId?: string;
  year?: number | string;
  section?: string;
  status?: AccountStatus | 'all';
}
