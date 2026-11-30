/**
 * SANNIDHI Standard College Attendance Calculation Utility
 *
 * Standard College Formula:
 * Attendance Percentage = (Total Present Periods / Total Conducted Periods) * 100
 *
 * Configurable Minimum Attendance Requirement (Default: 75%)
 * - 75% or above: Eligible
 * - Below 75%: Shortage
 */

export interface AttendanceMetrics {
  totalClasses: number;
  presentClasses: number;
  absentClasses: number;
  percentage: number;
  status: 'Eligible' | 'Shortage';
}

export const ATTENDANCE_CONFIG = {
  minThreshold: 75.0,
  defaultCalculationMode: 'standard_period_percentage',
};

/**
 * Computes standard college attendance percentage:
 * (Total Present Periods / Total Conducted Periods) * 100
 * Clamped between 0.0% and 100.0%. Safely returns 0.0% when 0 periods conducted.
 */
export function calculateAttendancePercentage(presentPeriods: number, totalPeriods: number): number {
  if (totalPeriods <= 0) return 0.0;
  const pct = (presentPeriods / totalPeriods) * 100;
  return Number(Math.min(100.0, Math.max(0.0, pct)).toFixed(2));
}

/**
 * Standard Ratio Percentage alias (backward compatible)
 */
export function calculateRatioPercentage(presentCount: number, totalClasses: number): number {
  return calculateAttendancePercentage(presentCount, totalClasses);
}

/**
 * Standard Calculation replaces legacy weighted formula
 */
export function calculateWeightedPercentage(presentCount: number, totalClasses: number): number {
  return calculateAttendancePercentage(presentCount, totalClasses);
}

/**
 * Calculates complete standard attendance metrics
 */
export function getAttendanceMetrics(
  presentCount: number,
  absentCount: number,
  minThreshold: number = ATTENDANCE_CONFIG.minThreshold
): AttendanceMetrics {
  const totalClasses = presentCount + absentCount;
  const percentage = calculateAttendancePercentage(presentCount, totalClasses);
  const status = percentage >= minThreshold ? 'Eligible' : 'Shortage';

  return {
    totalClasses,
    presentClasses: presentCount,
    absentClasses: absentCount,
    percentage,
    status,
  };
}

/**
 * Returns badge class and label based on standard attendance threshold:
 * - >= minThreshold (default 75%): Eligible
 * - < minThreshold: Shortage
 */
export function getAttendanceStatusBadge(
  percentage: number,
  minThreshold: number = ATTENDANCE_CONFIG.minThreshold
): {
  label: 'Eligible' | 'Shortage';
  className: string;
  dotColor: string;
} {
  if (percentage >= minThreshold) {
    return {
      label: 'Eligible',
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dotColor: 'bg-emerald-500',
    };
  } else {
    return {
      label: 'Shortage',
      className: 'bg-rose-50 text-rose-700 border-rose-200',
      dotColor: 'bg-rose-500',
    };
  }
}
