/**
 * SANNIDHI Hybrid Attendance Scoring Engine
 * 
 * Rules:
 * 1. Every student's attendance score starts at 0%.
 * 2. Calculate attendance separately for each student for each college day.
 * 3. If absent for all conducted periods on that day: deduct 2.5 percentage points once.
 * 4. If student attends at least one period on that day:
 *    Daily Score = (Number of Present Periods / Total Conducted Periods) * 0.8
 * 5. Add the daily score to the student's cumulative attendance score.
 * 6. Keep cumulative score clamped between 0.0% and 100.0%.
 * 7. Exclude holidays, cancelled periods and future periods (only submitted records count).
 * 8. Calculated after attendance is submitted for the day.
 * 9. Duplicate calculations are prevented by day-level grouping and UNIQUE(student_id, date).
 * 10. If attendance is corrected, reverse previous daily adjustment and recalculate forward.
 * 11. Preserves raw period-wise records in attendance_records.
 */

export interface DailyScoreRecord {
  date: string;
  day: string;
  totalPeriods: number;
  presentPeriods: number;
  absentPeriods: number;
  dailyAdjustment: number;
  dailyAdjustmentFormatted: string;
  cumulativeScore: number;
}

export interface StudentHybridScoreResult {
  studentId: string;
  rollNumber: string;
  cumulativeScore: number;
  latestDailyAdjustment: number | null;
  latestDailyAdjustmentFormatted: string;
  totalConducted: number;
  presentPeriods: number;
  absentPeriods: number;
  dailyBreakdown: DailyScoreRecord[];
}

/**
 * Pure calculation function: computes hybrid attendance score for a list of daily period sessions.
 */
export function calculateHybridDailyScores(
  dayPeriodMap: Map<string, Array<{ status: 'present' | 'absent'; period: number }>>
): { cumulativeScore: number; dailyBreakdown: DailyScoreRecord[] } {
  // Sort dates chronologically ascending
  const sortedDates = Array.from(dayPeriodMap.keys()).sort();

  let cumulativeScore = 0.0;
  const dailyBreakdown: DailyScoreRecord[] = [];

  for (const dateStr of sortedDates) {
    const sessions = dayPeriodMap.get(dateStr) || [];
    const totalPeriods = sessions.length;
    if (totalPeriods === 0) continue;

    const presentPeriods = sessions.filter((s) => s.status === 'present').length;
    const absentPeriods = totalPeriods - presentPeriods;

    let dailyAdjustment = 0.0;
    if (presentPeriods === 0) {
      // Absent for all conducted periods on this day: deduct 2.5 percentage points
      dailyAdjustment = -2.5;
    } else {
      // Attended at least one period: (P / T) * 0.8
      dailyAdjustment = Number(((presentPeriods / totalPeriods) * 0.8).toFixed(4));
    }

    // Add daily score to cumulative attendance score, clamped between 0% and 100%
    cumulativeScore = Number(Math.max(0.0, Math.min(100.0, cumulativeScore + dailyAdjustment)).toFixed(4));

    const dateObj = new Date(dateStr + 'T00:00:00');
    const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' });

    const formattedAdj =
      dailyAdjustment > 0
        ? `+${dailyAdjustment.toFixed(2)}%`
        : `${dailyAdjustment.toFixed(2)}%`;

    dailyBreakdown.push({
      date: dateStr,
      day: dayName,
      totalPeriods,
      presentPeriods,
      absentPeriods,
      dailyAdjustment,
      dailyAdjustmentFormatted: formattedAdj,
      cumulativeScore: Number(cumulativeScore.toFixed(2)),
    });
  }

  return {
    cumulativeScore: Number(cumulativeScore.toFixed(2)),
    dailyBreakdown,
  };
}

/**
 * Authoritative recalculation of a single student's hybrid attendance score against the PostgreSQL database.
 * Updates student_daily_scores and students tables.
 */
export async function recalculateStudentHybridScore(
  studentId: string,
  pool: any
): Promise<StudentHybridScoreResult> {
  // 1. Get student profile
  const stdRes = await pool.query('SELECT id, roll_number, full_name FROM students WHERE id = $1', [studentId]);
  if (stdRes.rows.length === 0) {
    throw new Error(`Student ${studentId} not found`);
  }
  const rollNumber = stdRes.rows[0].roll_number;

  // 2. Fetch all attendance records that have entries for this student
  const attRes = await pool.query('SELECT id, date, period, entries FROM attendance_records ORDER BY date ASC, period ASC');
  const dayPeriodMap = new Map<string, Array<{ status: 'present' | 'absent'; period: number }>>();

  for (const row of attRes.rows) {
    let entries: any[] = [];
    try {
      entries = typeof row.entries === 'string' ? JSON.parse(row.entries) : (row.entries || []);
    } catch {
      entries = [];
    }

    const matched = entries.find((e: any) => e.studentId === studentId || e.rollNumber === rollNumber);
    if (matched) {
      if (!dayPeriodMap.has(row.date)) {
        dayPeriodMap.set(row.date, []);
      }
      dayPeriodMap.get(row.date)!.push({
        status: matched.status === 'present' ? 'present' : 'absent',
        period: Number(row.period),
      });
    }
  }

  // 3. Compute hybrid scores
  const { cumulativeScore, dailyBreakdown } = calculateHybridDailyScores(dayPeriodMap);

  // 4. Persist each day's score to student_daily_scores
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
        d.dailyAdjustment,
        d.cumulativeScore,
      ]
    );
  }

  // Clean up any obsolete date records for this student if records were deleted/corrected
  if (validDates.size > 0) {
    const datePlaceholders = Array.from(validDates).map((_, i) => `$${i + 2}`).join(', ');
    await pool.query(
      `DELETE FROM student_daily_scores WHERE student_id = $1 AND date NOT IN (${datePlaceholders})`,
      [studentId, ...Array.from(validDates)]
    );
  } else {
    await pool.query('DELETE FROM student_daily_scores WHERE student_id = $1', [studentId]);
  }

  // 5. Update students table counters
  let totalConducted = 0;
  let presentPeriods = 0;
  dailyBreakdown.forEach((b) => {
    totalConducted += b.totalPeriods;
    presentPeriods += b.presentPeriods;
  });
  const absentPeriods = totalConducted - presentPeriods;

  await pool.query(
    `UPDATE students 
     SET attendance_percentage = $1, total_classes = $2, attended_classes = $3 
     WHERE id = $4`,
    [cumulativeScore, totalConducted, presentPeriods, studentId]
  );

  const latest = dailyBreakdown.length > 0 ? dailyBreakdown[dailyBreakdown.length - 1] : null;

  return {
    studentId,
    rollNumber,
    cumulativeScore,
    latestDailyAdjustment: latest ? latest.dailyAdjustment : null,
    latestDailyAdjustmentFormatted: latest ? latest.dailyAdjustmentFormatted : '—',
    totalConducted,
    presentPeriods,
    absentPeriods,
    dailyBreakdown,
  };
}

/**
 * Batch recalculate hybrid scores for a list of student IDs
 */
export async function recalculateStudentsHybridScores(
  studentIds: string[],
  pool: any
): Promise<void> {
  const uniqueIds = Array.from(new Set(studentIds));
  for (const sid of uniqueIds) {
    await recalculateStudentHybridScore(sid, pool);
  }
}
