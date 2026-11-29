export type AttendanceStatus = 'present' | 'absent';

export interface StudentAttendanceStatus {
  studentId: string;
  rollNumber: string;
  studentName: string;
  status: AttendanceStatus;
  remarks?: string;
}

export interface AttendanceRecord {
  id: string;
  departmentId: string;
  departmentName: string;
  academicYear: string;
  year: number;
  section: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  date: string; // YYYY-MM-DD
  period: number; // 1 to 7
  markedByUserId: string;
  markedByName: string;
  markedByRole: 'admin' | 'faculty' | 'cr';
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  attendancePercentage: number;
  entries: StudentAttendanceStatus[];
  timestamp: string;
}

export interface MarkAttendancePayload {
  departmentId: string;
  academicYear: string;
  year: number;
  section: string;
  subjectId: string;
  date: string;
  period: number;
  records: {
    studentId: string;
    status: AttendanceStatus;
    remarks?: string;
  }[];
}

export interface AttendanceFilter {
  departmentId?: string;
  academicYear?: string;
  year?: number;
  section?: string;
  subjectId?: string;
  date?: string;
  period?: number;
  startDate?: string;
  endDate?: string;
  rollNumber?: string;
}
