/**
 * Centralized Attendance Calculation Utility (Phase 11)
 *
 * Configurable initial project rules:
 * - Present: +0.8 percentage points
 * - Absent: -2.5 percentage points
 * - Bound between 0.0% and 100.0%
 *
 * Prepared for authoritative backend calculations.
 */

export interface AttendanceMetrics {
  totalClasses: number;
  presentClasses: number;
  absentClasses: number;
  ratioPercentage: number;
  weightedScorePercentage: number;
  status: 'safe' | 'warning' | 'critical';
}

export const ATTENDANCE_CONFIG = {
  presentBonus: 0.8,
  absentPenalty: -2.5,
  minThreshold: 75.0,
  warningThreshold: 65.0,
  baseScore: 75.0, // baseline for incremental delta tracking
};

/**
 * Calculates weighted score using project rules:
 * Starting from baseline or calculated ratio, applies +0.8 per present and -2.5 per absent,
 * clamped between 0 and 100.
 */
export function calculateWeightedPercentage(
  presentCount: number,
  absentCount: number,
  baseScore: number = ATTENDANCE_CONFIG.baseScore
): number {
  if (presentCount === 0 && absentCount === 0) return 0;
  
  const score = baseScore + (presentCount * ATTENDANCE_CONFIG.presentBonus) + (absentCount * ATTENDANCE_CONFIG.absentPenalty);
  return Math.min(100, Math.max(0, Number(score.toFixed(1))));
}

/**
 * Computes standard ratio percentage (0 - 100)
 */
export function calculateRatioPercentage(presentCount: number, totalClasses: number): number {
  if (totalClasses <= 0) return 0;
  const pct = (presentCount / totalClasses) * 100;
  return Math.min(100, Math.max(0, Number(pct.toFixed(1))));
}

/**
 * Calculates complete attendance metrics
 */
export function getAttendanceMetrics(presentCount: number, absentCount: number): AttendanceMetrics {
  const totalClasses = presentCount + absentCount;
  const ratioPercentage = calculateRatioPercentage(presentCount, totalClasses);
  const weightedScorePercentage = calculateWeightedPercentage(presentCount, absentCount);

  let status: 'safe' | 'warning' | 'critical' = 'safe';
  if (ratioPercentage < ATTENDANCE_CONFIG.warningThreshold) {
    status = 'critical';
  } else if (ratioPercentage < ATTENDANCE_CONFIG.minThreshold) {
    status = 'warning';
  }

  return {
    totalClasses,
    presentClasses: presentCount,
    absentClasses: absentCount,
    ratioPercentage,
    weightedScorePercentage,
    status,
  };
}

/**
 * Returns badge class and label based on attendance rate
 */
export function getAttendanceStatusBadge(percentage: number): {
  label: string;
  className: string;
  dotColor: string;
} {
  if (percentage >= 75) {
    return {
      label: 'Good Standing',
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dotColor: 'bg-emerald-500',
    };
  } else if (percentage >= 65) {
    return {
      label: 'Shortage Warning',
      className: 'bg-amber-50 text-amber-700 border-amber-200',
      dotColor: 'bg-amber-500',
    };
  } else {
    return {
      label: 'Critical Shortage',
      className: 'bg-rose-50 text-rose-700 border-rose-200',
      dotColor: 'bg-rose-500',
    };
  }
}
