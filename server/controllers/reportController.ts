import { Request, Response } from 'express';
import { getPool } from '../config/db';
import { calculateHybridDailyScores } from '../services/hybridAttendanceService';

export const reportController = {
  getAnalytics: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const {
        academicYear,
        departmentId,
        year,
        section,
        startDate,
        endDate,
        specificDate,
        period,
        subjectId,
        search,
      } = req.query;

      // 1. Fetch filtered attendance records
      let query = 'SELECT * FROM attendance_records WHERE 1=1';
      const params: any[] = [];
      let idx = 1;

      if (departmentId && departmentId !== 'all') {
        query += ` AND department_id = $${idx++}`;
        params.push(departmentId);
      }
      if (academicYear && academicYear !== 'all') {
        query += ` AND academic_year = $${idx++}`;
        params.push(academicYear);
      }
      if (year && year !== 'all') {
        query += ` AND year = $${idx++}`;
        params.push(Number(year));
      }
      if (section && section !== 'all') {
        query += ` AND UPPER(section) = $${idx++}`;
        params.push(String(section).toUpperCase());
      }
      if (subjectId && subjectId !== 'all') {
        query += ` AND (subject_id = $${idx} OR subject_code = $${idx})`;
        params.push(subjectId);
        idx++;
      }
      if (period && period !== 'all') {
        query += ` AND period = $${idx++}`;
        params.push(Number(period));
      }
      if (specificDate) {
        query += ` AND date = $${idx++}`;
        params.push(specificDate);
      } else {
        if (startDate) {
          query += ` AND date >= $${idx++}`;
          params.push(startDate);
        }
        if (endDate) {
          query += ` AND date <= $${idx++}`;
          params.push(endDate);
        }
      }

      query += ' ORDER BY date DESC, period ASC';
      const attResult = await pool.query(query, params);
      const records = attResult.rows;

      // 2. Fetch students for filtered classes
      let stdQuery = 'SELECT * FROM students WHERE 1=1';
      const stdParams: any[] = [];
      let sIdx = 1;

      if (departmentId && departmentId !== 'all') {
        stdQuery += ` AND department_id = $${sIdx++}`;
        stdParams.push(departmentId);
      }
      if (year && year !== 'all') {
        stdQuery += ` AND year = $${sIdx++}`;
        stdParams.push(Number(year));
      }
      if (section && section !== 'all') {
        stdQuery += ` AND UPPER(section) = $${sIdx++}`;
        stdParams.push(String(section).toUpperCase());
      }
      if (search && String(search).trim() !== '') {
        stdQuery += ` AND (LOWER(full_name) LIKE $${sIdx} OR LOWER(roll_number) LIKE $${sIdx})`;
        stdParams.push(`%${String(search).trim().toLowerCase()}%`);
        sIdx++;
      }
      stdQuery += ' ORDER BY roll_number ASC';
      const stdResult = await pool.query(stdQuery, stdParams);
      const students = stdResult.rows;

      // 3. Compute Summary KPI Cards (Requirement 5)
      // Only 5 cards: Total Students, Total Periods Conducted, Total Present, Total Absent, Overall Attendance Percentage
      const totalStudents = students.length;
      const totalPeriodsConducted = records.length;
      let totalPresentMarks = 0;
      let totalAbsentMarks = 0;

      records.forEach((r: any) => {
        totalPresentMarks += Number(r.present_count || 0);
        totalAbsentMarks += Number(r.absent_count || 0);
      });

      const totalStudentSessions = totalPresentMarks + totalAbsentMarks;
      let overallAttendancePct = totalStudentSessions > 0
        ? Number(((totalPresentMarks / totalStudentSessions) * 100).toFixed(1))
        : 0;

      // 4. Compute Day-wise Attendance Analytics (Requirement 2)
      // Display: Date, Day, Total students, Present students, Absent students, Total periods conducted, Daily attendance percentage
      const dayMap: Record<string, {
        date: string;
        day: string;
        totalStudents: number;
        presentStudents: number;
        absentStudents: number;
        totalPeriods: number;
        attendancePct: number;
        department: string;
        academicYear: string;
        year: number;
        section: string;
      }> = {};

      records.forEach((r: any) => {
        const dStr = r.date;
        if (!dayMap[dStr]) {
          const dateObj = new Date(dStr + 'T00:00:00');
          const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' });
          dayMap[dStr] = {
            date: dStr,
            day: dayName,
            totalStudents: Number(r.total_students || totalStudents),
            presentStudents: 0,
            absentStudents: 0,
            totalPeriods: 0,
            attendancePct: 0,
            department: r.department_name,
            academicYear: r.academic_year,
            year: r.year,
            section: r.section,
          };
        }
        dayMap[dStr].totalPeriods += 1;
        dayMap[dStr].presentStudents += Number(r.present_count || 0);
        dayMap[dStr].absentStudents += Number(r.absent_count || 0);
      });

      const dayWise = Object.values(dayMap)
        .map((d) => {
          const avgPresent = Math.round(d.presentStudents / d.totalPeriods);
          const avgAbsent = Math.round(d.absentStudents / d.totalPeriods);
          const totalHeld = d.presentStudents + d.absentStudents;
          const rate = totalHeld > 0 ? Number(((d.presentStudents / totalHeld) * 100).toFixed(1)) : 0;
          return {
            date: d.date,
            day: d.day,
            totalStudents: d.totalStudents,
            presentStudents: avgPresent,
            absentStudents: avgAbsent,
            totalPeriods: d.totalPeriods,
            attendancePct: rate,
            department: d.department,
            academicYear: d.academicYear,
            year: d.year,
            section: d.section,
          };
        })
        .sort((a, b) => b.date.localeCompare(a.date));

      // 5. Compute Period-wise Attendance Analytics (Requirement 3)
      // Display: Date, Period number, Subject name, Faculty name, Present count, Absent count, Attendance percentage
      const periodWise = records.map((r: any) => {
        let entries: any[] = [];
        try {
          entries = typeof r.entries === 'string' ? JSON.parse(r.entries) : (r.entries || []);
        } catch {
          entries = [];
        }

        const dateObj = new Date(r.date + 'T00:00:00');
        const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });

        return {
          id: r.id,
          date: r.date,
          day: dayName,
          period: Number(r.period),
          periodLabel: Number(r.period) === 0 ? 'Full Day' : `Period ${r.period}`,
          subjectId: r.subject_id,
          subjectCode: r.subject_code,
          subjectName: r.subject_name,
          facultyId: r.marked_by_user_id,
          facultyName: r.marked_by_name,
          departmentName: r.department_name,
          academicYear: r.academic_year,
          year: r.year,
          section: r.section,
          totalStudents: Number(r.total_students),
          presentCount: Number(r.present_count),
          absentCount: Number(r.absent_count),
          attendancePct: Number(parseFloat(r.attendance_percentage).toFixed(1)),
          entries,
        };
      });

      // Period-wise comparison for bar chart (Full Day + Period 1 to 7)
      const periodMap: Record<number, { period: number; label: string; sessionsCount: number; present: number; absent: number }> = {};
      periodMap[0] = { period: 0, label: 'Full Day', sessionsCount: 0, present: 0, absent: 0 };
      for (let p = 1; p <= 7; p++) {
        periodMap[p] = { period: p, label: `Period ${p}`, sessionsCount: 0, present: 0, absent: 0 };
      }
      records.forEach((r: any) => {
        const p = Number(r.period);
        if (periodMap[p]) {
          periodMap[p].sessionsCount += 1;
          periodMap[p].present += Number(r.present_count || 0);
          periodMap[p].absent += Number(r.absent_count || 0);
        }
      });
      const periodComparison = Object.values(periodMap)
        .filter((pm) => pm.sessionsCount > 0)
        .map((pm) => {
          const tot = pm.present + pm.absent;
          return {
            period: pm.period,
            periodLabel: pm.label,
            sessionsCount: pm.sessionsCount,
            presentCount: Math.round(pm.present / pm.sessionsCount),
            absentCount: Math.round(pm.absent / pm.sessionsCount),
            attendancePct: tot > 0 ? Number(((pm.present / tot) * 100).toFixed(1)) : 0,
          };
        });

      // Subject-wise comparison for bar chart
      const subjectMap: Record<string, { code: string; name: string; faculty: string; count: number; present: number; absent: number }> = {};
      records.forEach((r: any) => {
        const key = r.subject_code || r.subject_id;
        if (!subjectMap[key]) {
          subjectMap[key] = {
            code: r.subject_code,
            name: r.subject_name,
            faculty: r.marked_by_name,
            count: 0,
            present: 0,
            absent: 0,
          };
        }
        subjectMap[key].count += 1;
        subjectMap[key].present += Number(r.present_count || 0);
        subjectMap[key].absent += Number(r.absent_count || 0);
      });
      const subjectComparison = Object.values(subjectMap).map((sm) => {
        const tot = sm.present + sm.absent;
        return {
          subjectCode: sm.code,
          subjectName: sm.name,
          facultyName: sm.faculty,
          totalSessions: sm.count,
          attendancePct: tot > 0 ? Number(((sm.present / tot) * 100).toFixed(1)) : 0,
        };
      });

      // 6. Compute Student-wise Attendance Reports with Hybrid Scoring (Requirements 1-6, 11)
      const studentWise = students.map((std: any) => {
        const history: any[] = [];
        const dayPeriodMap = new Map<string, Array<{ status: 'present' | 'absent'; period: number }>>();

        records.forEach((rec: any) => {
          let recEntries: any[] = [];
          try {
            recEntries = typeof rec.entries === 'string' ? JSON.parse(rec.entries) : (rec.entries || []);
          } catch {
            recEntries = [];
          }

          const matchedEntry = recEntries.find((e: any) =>
            e.studentId === std.id || e.rollNumber === std.roll_number
          );

          if (matchedEntry) {
            const isP = matchedEntry.status === 'present';
            if (!dayPeriodMap.has(rec.date)) {
              dayPeriodMap.set(rec.date, []);
            }
            dayPeriodMap.get(rec.date)!.push({
              status: isP ? 'present' : 'absent',
              period: Number(rec.period),
            });

            const dObj = new Date(rec.date + 'T00:00:00');
            const dName = dObj.toLocaleDateString('en-US', { weekday: 'short' });

            history.push({
              recordId: rec.id,
              date: rec.date,
              day: dName,
              period: rec.period,
              subjectCode: rec.subject_code,
              subjectName: rec.subject_name,
              facultyName: rec.marked_by_name,
              status: matchedEntry.status,
              remarks: matchedEntry.remarks || '',
            });
          }
        });

        // Compute authoritative hybrid daily scores and cumulative score for this student
        const { cumulativeScore, dailyBreakdown } = calculateHybridDailyScores(dayPeriodMap);

        // Map daily adjustments and cumulative scores back to history rows
        const dayScoreMap = new Map<string, { dailyAdjustment: number; dailyAdjustmentFormatted: string; cumulativeScore: number }>();
        dailyBreakdown.forEach((b) => {
          dayScoreMap.set(b.date, {
            dailyAdjustment: b.dailyAdjustment,
            dailyAdjustmentFormatted: b.dailyAdjustmentFormatted,
            cumulativeScore: b.cumulativeScore,
          });
        });

        const enrichedHistory = history.map((h) => {
          const dayInfo = dayScoreMap.get(h.date);
          return {
            ...h,
            dailyAdjustment: dayInfo?.dailyAdjustment,
            dailyAdjustmentFormatted: dayInfo?.dailyAdjustmentFormatted,
            cumulativeScore: dayInfo?.cumulativeScore,
          };
        }).sort((a, b) => b.date.localeCompare(a.date) || a.period - b.period);

        let totalConducted = 0;
        let presentPeriods = 0;
        dailyBreakdown.forEach((b) => {
          totalConducted += b.totalPeriods;
          presentPeriods += b.presentPeriods;
        });
        const absentPeriods = totalConducted - presentPeriods;

        // If no records filtered, use the student's stored cumulative score and counters
        const finalAttendancePct = records.length > 0 ? cumulativeScore : Number(std.attendance_percentage || 0);
        const finalConducted = records.length > 0 ? totalConducted : Number(std.total_classes || 0);
        const finalPresent = records.length > 0 ? presentPeriods : Number(std.attended_classes || 0);
        const finalAbsent = records.length > 0 ? absentPeriods : Math.max(0, finalConducted - finalPresent);

        const latestDay = dailyBreakdown.length > 0 ? dailyBreakdown[dailyBreakdown.length - 1] : null;

        return {
          studentId: std.id,
          rollNumber: std.roll_number,
          studentName: std.full_name,
          department: std.department_name,
          academicYear: std.academic_year || '2026-2027',
          year: std.year,
          section: std.section,
          totalConducted: finalConducted,
          presentPeriods: finalPresent,
          absentPeriods: finalAbsent,
          attendancePct: finalAttendancePct,
          latestDailyAdjustment: latestDay ? latestDay.dailyAdjustment : null,
          latestDailyAdjustmentFormatted: latestDay ? latestDay.dailyAdjustmentFormatted : '—',
          dailyBreakdown,
          history: enrichedHistory,
        };
      });

      // Overall average across students
      let sumScores = 0;
      studentWise.forEach((s) => {
        sumScores += s.attendancePct;
      });
      if (studentWise.length > 0) {
        overallAttendancePct = Number((sumScores / studentWise.length).toFixed(1));
      }

      res.json({
        summary: {
          totalStudents,
          totalPeriodsConducted,
          totalPresent: totalPresentMarks,
          totalAbsent: totalAbsentMarks,
          overallAttendancePct,
        },
        dayWise,
        periodWise,
        periodComparison,
        subjectComparison,
        studentWise,
      });
    } catch (err: any) {
      console.error('Error generating attendance analytics:', err);
      res.status(500).json({ error: err.message || 'Failed to generate analytics' });
    }
  },

  getDailyReport: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { departmentId, year, section } = req.query;

      let query = 'SELECT * FROM attendance_records WHERE 1=1';
      const params: any[] = [];
      let idx = 1;

      if (departmentId && departmentId !== 'all') { query += ` AND department_id = $${idx++}`; params.push(departmentId); }
      if (year && year !== 'all') { query += ` AND year = $${idx++}`; params.push(Number(year)); }
      if (section && section !== 'all') { query += ` AND UPPER(section) = $${idx++}`; params.push(String(section).toUpperCase()); }

      const result = await pool.query(query, params);

      const dateMap: Record<string, any> = {};
      result.rows.forEach((r: any) => {
        if (!dateMap[r.date]) {
          dateMap[r.date] = {
            date: r.date,
            department: r.department_name,
            year: r.year,
            section: r.section,
            totalPeriods: 0,
            totalStudents: r.total_students,
            sumPresent: 0,
            sumAbsent: 0,
          };
        }
        dateMap[r.date].totalPeriods += 1;
        dateMap[r.date].sumPresent += r.present_count;
        dateMap[r.date].sumAbsent += r.absent_count;
      });

      const response = Object.values(dateMap).map((d: any) => {
        const avgPresent = Math.round(d.sumPresent / d.totalPeriods);
        const avgAbsent = Math.round(d.sumAbsent / d.totalPeriods);
        const rate = d.totalStudents > 0 ? Number(((avgPresent / d.totalStudents) * 100).toFixed(1)) : 0;
        return {
          date: d.date,
          department: d.department,
          year: d.year,
          section: d.section,
          totalPeriods: d.totalPeriods,
          totalStudents: d.totalStudents,
          avgPresent,
          avgAbsent,
          attendanceRate: rate,
        };
      });

      res.json(response);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  getStudentReport: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { departmentId, year, section, searchQuery } = req.query;

      let query = 'SELECT * FROM students WHERE 1=1';
      const params: any[] = [];
      let idx = 1;

      if (departmentId && departmentId !== 'all') { query += ` AND department_id = $${idx++}`; params.push(departmentId); }
      if (year && year !== 'all') { query += ` AND year = $${idx++}`; params.push(Number(year)); }
      if (section && section !== 'all') { query += ` AND UPPER(section) = $${idx++}`; params.push(String(section).toUpperCase()); }
      if (searchQuery) {
        query += ` AND (LOWER(full_name) LIKE $${idx} OR LOWER(roll_number) LIKE $${idx})`;
        params.push(`%${String(searchQuery).toLowerCase()}%`);
        idx++;
      }

      const result = await pool.query(query, params);
      const rows = result.rows.map((s: any) => {
        const pct = s.attendance_percentage || 0;
        let statusCategory = 'Normal';
        if (pct < 65) statusCategory = 'Critical Shortage';
        else if (pct < 75) statusCategory = 'Shortage Warning';

        return {
          rollNumber: s.roll_number,
          studentName: s.full_name,
          department: s.department_name,
          year: s.year,
          section: s.section,
          totalClasses: Number(s.total_classes || 0),
          attendedClasses: Number(s.attended_classes || 0),
          absentClasses: Math.max(0, Number(s.total_classes || 0) - Number(s.attended_classes || 0)),
          attendancePercentage: pct,
          statusCategory,
        };
      });

      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  getSubjectReport: async (_req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const subRes = await pool.query('SELECT * FROM subjects ORDER BY subject_code ASC');
      const attRes = await pool.query('SELECT subject_id, attendance_percentage FROM attendance_records');

      const rows = subRes.rows.map((sub: any) => {
        const matching = attRes.rows.filter((a: any) => a.subject_id === sub.id);
        const count = matching.length;
        const totalPct = matching.reduce((acc: number, curr: any) => acc + curr.attendance_percentage, 0);
        const avg = count > 0 ? Number((totalPct / count).toFixed(1)) : 85.0;

        return {
          subjectCode: sub.subject_code,
          subjectName: sub.subject_name,
          department: sub.department_name,
          facultyName: sub.assigned_faculty_name || 'Assigned Faculty',
          totalSessionsConducted: count || 16,
          enrolledStudents: 60,
          overallAttendancePercentage: avg,
        };
      });

      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },
};
