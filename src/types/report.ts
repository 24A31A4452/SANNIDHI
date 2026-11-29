export type ReportType = 
  | 'daily'
  | 'period'
  | 'student'
  | 'subject'
  | 'class'
  | 'monthly';

export interface AttendanceReportFilter {
  reportType: ReportType;
  departmentId?: string;
  year?: number;
  section?: string;
  subjectId?: string;
  startDate?: string;
  endDate?: string;
  rollNumber?: string;
  searchQuery?: string;
}

export interface DailyReportRow {
  date: string;
  department: string;
  year: number;
  section: string;
  totalPeriods: number;
  totalStudents: number;
  avgPresent: number;
  avgAbsent: number;
  attendanceRate: number;
}

export interface StudentReportRow {
  rollNumber: string;
  studentName: string;
  department: string;
  year: number;
  section: string;
  totalClasses: number;
  attendedClasses: number;
  absentClasses: number;
  attendancePercentage: number;
  statusCategory: 'Normal' | 'Shortage Warning' | 'Critical Shortage';
}

export interface SubjectReportRow {
  subjectCode: string;
  subjectName: string;
  department: string;
  facultyName: string;
  totalSessionsConducted: number;
  enrolledStudents: number;
  overallAttendancePercentage: number;
}
