/**
 * SANNIDHI Standard College Attendance Calculation Service
 * 
 * Standard Engineering College Formulas:
 * 1. Attendance Percentage = (Total Present Periods / Total Conducted Periods) * 100
 * 2. Daily Attendance % = (Periods Attended Today / Total Periods Conducted Today) * 100
 * 3. Semester Attendance % = (Total Present Periods in Semester / Total Conducted Periods in Semester) * 100
 * 4. Subject Attendance % = (Present Periods in Subject / Total Conducted Periods for That Subject) * 100
 * 5. Period Attendance % = (Present Students / Total Applicable Students) * 100
 * 
 * Clamped between 0.0% and 100.0%. If 0 conducted periods, returns 0.0% safely.
 */

export interface DailyAttendanceRecord {
  date: string;
  day: string;
  totalPeriods: number;
  presentPeriods: number;
  absentPeriods: number;
  dailyAttendancePct: number;
  dailyAttendanceFormatted: string;
  cumulativeScore: number; // Running percentage up to this date
}

export interface SubjectAttendanceRecord {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  totalConducted: number;
  presentPeriods: number;
  absentPeriods: number;
  attendancePct: number;
  status: 'Eligible' | 'Shortage';
}

export interface StudentStandardAttendanceResult {
  studentId: string;
  rollNumber: string;
  studentName: string;
  totalConducted: number;
  presentPeriods: number;
  absentPeriods: number;
  semesterAttendancePct: number;
  status: 'Eligible' | 'Shortage';
  dailyBreakdown: DailyAttendanceRecord[];
  subjectBreakdown?: SubjectAttendanceRecord[];
}

/**
 * Pure calculation function: computes standard attendance percentages.
 */
export function calculateAttendancePercentage(present: number, total: number): number {
  if (total <= 0) return 0.0;
  const pct = (present / total) * 100;
  return Number(Math.min(100.0, Math.max(0.0, pct)).toFixed(2));
}

/**
 * Pure calculation function: computes day-wise attendance and progressive cumulative percentages.
 */
export function calculateStandardDailyBreakdown(
  dayPeriodMap: Map<string, Array<{ status: 'present' | 'absent'; period: number }>>
): {
  semesterAttendancePct: number;
  totalConducted: number;
  totalPresent: number;
  totalAbsent: number;
  dailyBreakdown: DailyAttendanceRecord[];
} {
  const sortedDates = Array.from(dayPeriodMap.keys()).sort();

  let runningConducted = 0;
  let runningPresent = 0;
  const dailyBreakdown: DailyAttendanceRecord[] = [];

  for (const dateStr of sortedDates) {
    const sessions = dayPeriodMap.get(dateStr) || [];
    const totalPeriods = sessions.length;
    if (totalPeriods === 0) continue;

    const presentPeriods = sessions.filter((s) => s.status === 'present').length;
    const absentPeriods = totalPeriods - presentPeriods;

    runningConducted += totalPeriods;
    runningPresent += presentPeriods;

    const dailyAttendancePct = calculateAttendancePercentage(presentPeriods, totalPeriods);
    const cumulativeScore = calculateAttendancePercentage(runningPresent, runningConducted);

    const dateObj = new Date(dateStr + 'T00:00:00');
    const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' });

    dailyBreakdown.push({
      date: dateStr,
      day: dayName,
      totalPeriods,
      presentPeriods,
      absentPeriods,
      dailyAttendancePct,
      dailyAttendanceFormatted: `${dailyAttendancePct.toFixed(2)}%`,
      cumulativeScore,
    });
  }

  const semesterAttendancePct = calculateAttendancePercentage(runningPresent, runningConducted);

  return {
    semesterAttendancePct,
    totalConducted: runningConducted,
    totalPresent: runningPresent,
    totalAbsent: runningConducted - runningPresent,
    dailyBreakdown,
  };
}

/**
 * Authoritative recalculation of a single student's attendance against the PostgreSQL database.
 * Updates students and student_daily_scores tables with standard period-wise percentages.
 */
export async function recalculateStudentAttendance(
  studentId: string,
  pool: any,
  minThreshold: number = 75.0
): Promise<StudentStandardAttendanceResult> {
  // 1. Get student profile
  const stdRes = await pool.query('SELECT id, roll_number, full_name FROM students WHERE id = $1', [studentId]);
  if (stdRes.rows.length === 0) {
    throw new Error(`Student ${studentId} not found`);
  }
  const student = stdRes.rows[0];
  const rollNumber = student.roll_number;

  // 2. Fetch all attendance records that have entries for this student
  const attRes = await pool.query(
    'SELECT id, date, period, entries, subject_id, subject_code, subject_name FROM attendance_records ORDER BY date ASC, period ASC'
  );
  const dayPeriodMap = new Map<string, Array<{ status: 'present' | 'absent'; period: number }>>();
  const subjectMap = new Map<string, { subjectCode: string; subjectName: string; total: number; present: number }>();

  for (const row of attRes.rows) {
    let entries: any[] = [];
    try {
      entries = typeof row.entries === 'string' ? JSON.parse(row.entries) : (row.entries || []);
    } catch {
      entries = [];
    }

    const matched = entries.find((e: any) => e.studentId === studentId || e.rollNumber === rollNumber);
    if (matched) {
      const isPresent = matched.status === 'present';
      const isFullDay = Number(row.period) === 0;

      if (!dayPeriodMap.has(row.date)) {
        dayPeriodMap.set(row.date, []);
      }

      if (isFullDay) {
        // Full Day counts as 7 periods conducted
        for (let p = 1; p <= 7; p++) {
          dayPeriodMap.get(row.date)!.push({
            status: isPresent ? 'present' : 'absent',
            period: p,
          });
        }
      } else {
        dayPeriodMap.get(row.date)!.push({
          status: isPresent ? 'present' : 'absent',
          period: Number(row.period),
        });
      }

      // Track subject-wise
      const subId = row.subject_id || row.subject_code;
      if (!subjectMap.has(subId)) {
        subjectMap.set(subId, {
          subjectCode: row.subject_code || 'SUB',
          subjectName: row.subject_name || 'Subject',
          total: 0,
          present: 0,
        });
      }
      const subEntry = subjectMap.get(subId)!;
      if (isFullDay) {
        subEntry.total += 7;
        if (isPresent) subEntry.present += 7;
      } else {
        subEntry.total++;
        if (isPresent) subEntry.present++;
      }
    }
  }

  // 3. Compute standard attendance breakdown
  const { semesterAttendancePct, totalConducted, totalPresent, totalAbsent, dailyBreakdown } =
    calculateStandardDailyBreakdown(dayPeriodMap);

  // 4. Persist day-wise breakdown to student_daily_scores
  const validDates = new Set<string>();

  for (const d of dailyBreakdown) {
    validDates.add(d.date);
    const sdsId = `sds-${studentId}-${d.date}`;

    await pool.query(
      `INSERT INTO student_daily_scores (id, student_id, roll_number, date, total_periods, present_periods, absent_periods, daily_adjustment, cumulative_score, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)
       ON CONFLICT (student_id, date) DO UPDATE 
       SET total_periods = EXCLUDED.total_periods,
           present_periods = EXCLUDED.present_periods,
           absent_periods = EXCLUDED.absent_periods,
           daily_adjustment = EXCLUDED.daily_adjustment,
           cumulative_score = EXCLUDED.cumulative_score,
           updated_at = CURRENT_TIMESTAMP`,
      [
        sdsId,
        studentId,
        rollNumber,
        d.date,
        d.totalPeriods,
        d.presentPeriods,
        d.absentPeriods,
        d.dailyAttendancePct,
        d.cumulativeScore,
      ]
    );
  }

  // Clean up obsolete dates if sessions were removed or corrected
  if (validDates.size > 0) {
    const datePlaceholders = Array.from(validDates).map((_, i) => `$${i + 2}`).join(', ');
    await pool.query(
      `DELETE FROM student_daily_scores WHERE student_id = $1 AND date NOT IN (${datePlaceholders})`,
      [studentId, ...Array.from(validDates)]
    );
  } else {
    await pool.query('DELETE FROM student_daily_scores WHERE student_id = $1', [studentId]);
  }

  // 5. Update students table: attendance_percentage, total_classes, attended_classes
  await pool.query(
    `UPDATE students 
     SET attendance_percentage = $1, total_classes = $2, attended_classes = $3 
     WHERE id = $4`,
    [semesterAttendancePct, totalConducted, totalPresent, studentId]
  );

  // 6. Subject-wise breakdown
  const subjectBreakdown: SubjectAttendanceRecord[] = Array.from(subjectMap.entries()).map(([sId, data]) => {
    const pct = calculateAttendancePercentage(data.present, data.total);
    return {
      subjectId: sId,
      subjectCode: data.subjectCode,
      subjectName: data.subjectName,
      totalConducted: data.total,
      presentPeriods: data.present,
      absentPeriods: data.total - data.present,
      attendancePct: pct,
      status: pct >= minThreshold ? 'Eligible' : 'Shortage',
    };
  });

  return {
    studentId,
    rollNumber,
    studentName: student.full_name,
    totalConducted,
    presentPeriods: totalPresent,
    absentPeriods: totalAbsent,
    semesterAttendancePct,
    status: semesterAttendancePct >= minThreshold ? 'Eligible' : 'Shortage',
    dailyBreakdown,
    subjectBreakdown,
  };
}

/**
 * Batch recalculate attendance for a list of student IDs
 */
export async function recalculateStudentsAttendance(
  studentIds: string[],
  pool: any,
  minThreshold: number = 75.0
): Promise<void> {
  const uniqueIds = Array.from(new Set(studentIds));
  for (const sid of uniqueIds) {
    await recalculateStudentAttendance(sid, pool, minThreshold);
  }
}

// Backward-compatibility aliases for legacy imports
export const calculateHybridDailyScores = calculateStandardDailyBreakdown;
export const recalculateStudentHybridScore = recalculateStudentAttendance;
export const recalculateStudentsHybridScores = recalculateStudentsAttendance;
