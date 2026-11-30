export type ReportType = 
  | 'daily'
  | 'period'
  | 'student'
  | 'subject'
  | 'class'
  | 'monthly';

export interface AttendanceReportFilter {
  reportType?: ReportType;
  academicYear?: string;
  departmentId?: string;
  year?: number;
  section?: string;
  subjectId?: string;
  startDate?: string;
  endDate?: string;
  specificDate?: string;
  period?: number | string;
  rollNumber?: string;
  searchQuery?: string;
  search?: string;
}

export interface AnalyticsSummary {
  totalStudents: number;
  totalPeriodsConducted: number;
  totalPresent: number;
  totalAbsent: number;
  overallAttendancePct: number;
  minThreshold?: number;
}

export interface DayStudentEntry {
  studentId: string;
  rollNumber: string;
  studentName: string;
  status: 'present' | 'absent';
  presentPeriods?: number;
  totalPeriods?: number;
  isFullDay?: boolean;
  statusLabel?: string;
  remarks?: string;
}

export interface DayWiseRow {
  date: string;
  day: string;
  totalStudents: number;
  presentStudents: number;
  absentStudents: number;
  totalPeriods: number;
  isFullDayOnly?: boolean;
  attendancePct: number;
  department: string;
  academicYear: string;
  year: number;
  section: string;
  entries?: DayStudentEntry[];
}

export interface PeriodStudentEntry {
  studentId: string;
  rollNumber: string;
  studentName: string;
  status: 'present' | 'absent';
  remarks?: string;
}

export interface PeriodWiseRow {
  id: string;
  date: string;
  day: string;
  period: number;
  periodLabel: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  facultyId: string;
  facultyName: string;
  departmentName: string;
  academicYear: string;
  year: number;
  section: string;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  attendancePct: number;
  entries: PeriodStudentEntry[];
}

export interface PeriodComparisonItem {
  period: number;
  periodLabel: string;
  sessionsCount: number;
  presentCount: number;
  absentCount: number;
  attendancePct: number;
}

export interface SubjectComparisonItem {
  subjectCode: string;
  subjectName: string;
  facultyName: string;
  totalSessions: number;
  attendancePct: number;
}

export interface StudentDailyScoreBreakdown {
  date: string;
  day: string;
  totalPeriods: number;
  presentPeriods: number;
  absentPeriods: number;
  dailyAdjustment?: number;
  dailyAdjustmentFormatted?: string;
  dailyAttendancePct?: number;
  dailyAttendanceFormatted?: string;
  cumulativeScore: number;
}

export interface StudentSubjectBreakdown {
  subjectId?: string;
  subjectCode: string;
  subjectName: string;
  totalConducted: number;
  presentPeriods: number;
  absentPeriods: number;
  attendancePct: number;
  status: 'Eligible' | 'Shortage';
}

export interface StudentAttendanceHistoryEntry {
  recordId: string;
  date: string;
  day: string;
  period: number;
  subjectCode: string;
  subjectName: string;
  facultyName: string;
  status: 'present' | 'absent';
  remarks: string;
  dailyAdjustment?: number;
  dailyAdjustmentFormatted?: string;
  cumulativeScore?: number;
}

export interface StudentWiseRow {
  studentId: string;
  rollNumber: string;
  studentName: string;
  department: string;
  academicYear: string;
  year: number;
  section: string;
  totalConducted: number;
  presentPeriods: number;
  absentPeriods: number;
  attendancePct: number;
  status?: 'Eligible' | 'Shortage';
  minThreshold?: number;
  latestDailyAdjustment?: number | null;
  latestDailyAdjustmentFormatted?: string;
  dailyBreakdown?: StudentDailyScoreBreakdown[];
  subjectBreakdown?: StudentSubjectBreakdown[];
  history: StudentAttendanceHistoryEntry[];
}

export interface AnalyticsResponse {
  summary: AnalyticsSummary;
  dayWise: DayWiseRow[];
  periodWise: PeriodWiseRow[];
  periodComparison: PeriodComparisonItem[];
  subjectComparison: SubjectComparisonItem[];
  studentWise: StudentWiseRow[];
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
