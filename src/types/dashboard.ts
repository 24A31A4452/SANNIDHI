export interface DashboardSummary {
  totalStudents: number;
  activeStudents: number;
  totalConductedPeriods: number;
  presentRecords: number;
  absentRecords: number;
  overallAttendancePct: number;
  eligibilityStatus: 'Eligible' | 'Shortage';
  minThreshold: number;
  totalDepartments: number;
  viewMode?: 'day' | 'semester';
  selectedDate?: string;
}

export interface DayWiseSummaryItem {
  date: string;
  conductedPeriods: number;
  presentRecords: number;
  absentRecords: number;
  attendancePct: number;
}

export interface AcademicContext {
  academicYear: string;
  semester: string;
  selectedDate?: string;
  currentDateFormatted: string;
  departments: Array<{ id: string; name: string; code: string }>;
}

export interface TrendItem {
  label: string;
  name: string;
  attendancePct: number;
  presentCount: number;
  absentCount: number;
  conductedCount: number;
}

export interface DepartmentAttendanceStat {
  id: string;
  name: string;
  fullName: string;
  code: string;
  totalStudents: number;
  conductedPeriods: number;
  presentRecords: number;
  absentRecords: number;
  attendancePct: number;
  status: 'Eligible' | 'Shortage';
  color: string;
}

export interface RecentAttendanceActivity {
  id: string;
  date: string;
  period: number;
  periodLabel: string;
  subjectCode: string;
  subjectName: string;
  facultyName: string;
  departmentName: string;
  year: number;
  section: string;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  attendancePct: number;
  status: string;
  timestamp: string;
}

export interface AttendanceAlertItem {
  id: string;
  studentName: string;
  rollNumber: string;
  department: string;
  year: number;
  section: string;
  attendancePct: number;
  shortagePct: number;
  conductedPeriods: number;
  attendedPeriods: number;
  status: 'Critical Shortage' | 'Shortage Warning';
}

export interface DashboardResponse {
  summary: DashboardSummary;
  academicContext: AcademicContext;
  trend: TrendItem[];
  departmentStats: DepartmentAttendanceStat[];
  recentActivities: RecentAttendanceActivity[];
  attendanceAlerts: AttendanceAlertItem[];
  totalShortageCount: number;
  dayStats?: {
    date: string;
    conductedPeriods: number;
    presentRecords: number;
    absentRecords: number;
    attendancePct: number;
  };
  semesterStats?: {
    totalConductedPeriods: number;
    presentRecords: number;
    absentRecords: number;
    overallAttendancePct: number;
  };
  dayWiseBreakdown?: DayWiseSummaryItem[];
}

export interface DashboardFilterParams {
  departmentId?: string;
  timeframe?: 'today' | 'week' | 'month' | 'semester' | 'custom';
  startDate?: string;
  endDate?: string;
  date?: string;
  viewMode?: 'day' | 'semester';
}
