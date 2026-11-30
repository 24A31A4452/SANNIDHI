export interface CollegeInfo {
  collegeName: string;
  collegeCode: string;
  affiliation: string;
  address: string;
  email: string;
  phone: string;
  website: string;
  logoUrl?: string;
  principalName: string;
}

export interface AcademicYearSetting {
  id: string;
  yearLabel: string; // "2024-2025"
  isCurrent: boolean;
  term: 'Odd Semester' | 'Even Semester' | 'Annual';
  startDate: string;
  endDate: string;
}

export interface AttendanceRuleSettings {
  minimumThresholdPercentage: number; // e.g. 75%
  shortageWarningThresholdPercentage: number; // e.g. 65%
  presentDeltaPercentage?: number;
  absentDeltaPercentage?: number;
  calculationMode?: 'standard_period_percentage' | 'percentage_weighted' | 'strict_ratio';
  allowLateMarkingDays: number;
  crMarkingAllowed: boolean;
}

export interface PeriodSetting {
  periodNumber: number;
  name: string; // "Period 1", "Morning Break", etc.
  startTime: string; // "09:00 AM"
  endTime: string; // "09:50 AM"
  isBreak: boolean;
}

export interface SystemSettings {
  college: CollegeInfo;
  academicYears: AcademicYearSetting[];
  attendanceRules: AttendanceRuleSettings;
  periods: PeriodSetting[];
}
