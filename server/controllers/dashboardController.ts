import { Request, Response } from 'express';
import { getPool } from '../config/db';

export const dashboardController = {
  getStats: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { departmentId, timeframe = 'week', startDate, endDate, date, viewMode = 'day' } = req.query;

      // 1. Fetch system settings for configurable attendance threshold
      let minThreshold = 75.0;
      let academicYear = '2026-2027';
      let semester = 'Even Semester';
      try {
        const settingsRes = await pool.query("SELECT value FROM settings WHERE key = 'system_settings'");
        if (settingsRes.rows.length > 0) {
          const parsed = JSON.parse(settingsRes.rows[0].value);
          if (parsed?.attendanceRules?.minimumThresholdPercentage) {
            minThreshold = Number(parsed.attendanceRules.minimumThresholdPercentage);
          }
          if (parsed?.academicYears && parsed.academicYears.length > 0) {
            const currentAy = parsed.academicYears.find((ay: any) => ay.isCurrent) || parsed.academicYears[0];
            academicYear = currentAy.yearLabel || academicYear;
            semester = currentAy.term || 'Even Semester';
          }
        }
      } catch (err) {
        console.warn('Settings parse fallback in dashboardController:', err);
      }

      // 2. Fetch Master Departments
      const deptRes = await pool.query('SELECT * FROM departments ORDER BY code ASC');
      const departmentsList = deptRes.rows;

      // 3. Query Students with optional department filter
      let studentQuery = 'SELECT * FROM students WHERE 1=1';
      const studentParams: any[] = [];
      if (departmentId && departmentId !== 'all') {
        studentQuery += ' AND department_id = $1';
        studentParams.push(departmentId);
      }
      const studentsRes = await pool.query(studentQuery, studentParams);
      const students = studentsRes.rows;
      const totalStudents = students.length;
      const activeStudents = students.filter((s: any) => s.account_status === 'active').length;

      // 4. Query Attendance Records with optional department filter
      let recordQuery = 'SELECT * FROM attendance_records WHERE 1=1';
      const recordParams: any[] = [];
      if (departmentId && departmentId !== 'all') {
        recordQuery += ' AND department_id = $1';
        recordParams.push(departmentId);
      }
      recordQuery += ' ORDER BY timestamp DESC, date DESC, period DESC';
      const recordsRes = await pool.query(recordQuery, recordParams);
      const records = recordsRes.rows;

      // Date determinations (e.g. today: 2026-11-30)
      const todayObj = new Date();
      const todayStr = todayObj.toISOString().split('T')[0];
      const targetDate = String(date || todayStr);

      // Semester (all-time) totals
      const semesterConductedPeriods = records.reduce((acc: number, r: any) => acc + (Number(r.period) === 0 ? 7 : 1), 0);
      let semesterPresentRecords = 0;
      let semesterAbsentRecords = 0;
      records.forEach((r: any) => {
        const weight = Number(r.period) === 0 ? 7 : 1;
        semesterPresentRecords += Number(r.present_count || 0) * weight;
        semesterAbsentRecords += Number(r.absent_count || 0) * weight;
      });
      const semesterTotalMarked = semesterPresentRecords + semesterAbsentRecords;
      const semesterAttendancePct = semesterTotalMarked > 0
        ? Number(((semesterPresentRecords / semesterTotalMarked) * 100).toFixed(1))
        : 0.0;

      // Day-wise metrics for targetDate (e.g. 30 Nov)
      const targetDateRecords = records.filter((r: any) => r.date === targetDate);
      const dayConductedPeriods = targetDateRecords.reduce((acc: number, r: any) => acc + (Number(r.period) === 0 ? 7 : 1), 0);
      let dayPresentRecords = 0;
      let dayAbsentRecords = 0;
      targetDateRecords.forEach((r: any) => {
        const weight = Number(r.period) === 0 ? 7 : 1;
        dayPresentRecords += Number(r.present_count || 0) * weight;
        dayAbsentRecords += Number(r.absent_count || 0) * weight;
      });
      const dayTotalMarked = dayPresentRecords + dayAbsentRecords;
      const dayAttendancePct = dayTotalMarked > 0
        ? Number(((dayPresentRecords / dayTotalMarked) * 100).toFixed(1))
        : 0.0;

      // Day-wise breakdown register across all dates with attendance
      const dayMap = new Map<string, { date: string; conducted: number; present: number; absent: number }>();
      records.forEach((r: any) => {
        if (!dayMap.has(r.date)) {
          dayMap.set(r.date, { date: r.date, conducted: 0, present: 0, absent: 0 });
        }
        const d = dayMap.get(r.date)!;
        const weight = Number(r.period) === 0 ? 7 : 1;
        d.conducted += weight;
        d.present += Number(r.present_count || 0) * weight;
        d.absent += Number(r.absent_count || 0) * weight;
      });

      const dayWiseBreakdown = Array.from(dayMap.values())
        .map((d) => {
          const tot = d.present + d.absent;
          return {
            date: d.date,
            conductedPeriods: d.conducted,
            presentRecords: d.present,
            absentRecords: d.absent,
            attendancePct: tot > 0 ? Number(((d.present / tot) * 100).toFixed(1)) : 0.0,
          };
        })
        .sort((a, b) => b.date.localeCompare(a.date));

      // Choose whether summary cards show Day-wise or Semester cumulative
      const isDayMode = viewMode !== 'semester';
      const totalConductedPeriods = isDayMode ? dayConductedPeriods : semesterConductedPeriods;
      const presentRecords = isDayMode ? dayPresentRecords : semesterPresentRecords;
      const absentRecords = isDayMode ? dayAbsentRecords : semesterAbsentRecords;
      const overallAttendancePct = isDayMode ? dayAttendancePct : semesterAttendancePct;
      const eligibilityStatus = totalConductedPeriods === 0
        ? 'Not Started'
        : (overallAttendancePct >= minThreshold ? 'Eligible' : 'Shortage');

      // 5. Compute Trend Data based on Timeframe
      let trendData: Array<{
        label: string;
        name: string;
        attendancePct: number;
        presentCount: number;
        absentCount: number;
        conductedCount: number;
      }> = [];

      if (timeframe === 'today') {
        // Hourly / Period breakdown for Today
        const todayRecords = records.filter((r: any) => r.date === todayStr);
        if (todayRecords.length > 0) {
          // Sort by period
          const sorted = [...todayRecords].sort((a: any, b: any) => a.period - b.period);
          trendData = sorted.map((r: any) => ({
            label: r.period === 0 ? 'Full Day' : `P${r.period}`,
            name: r.period === 0 ? 'Full Day' : `Period ${r.period}`,
            attendancePct: Number(Number(r.attendance_percentage).toFixed(1)),
            presentCount: Number(r.present_count || 0),
            absentCount: Number(r.absent_count || 0),
            conductedCount: 1,
          }));
        } else {
          // Empty period slots 1 through 7 for Today
          trendData = [1, 2, 3, 4, 5, 6, 7].map((p) => ({
            label: `P${p}`,
            name: `Period ${p}`,
            attendancePct: 0.0,
            presentCount: 0,
            absentCount: 0,
            conductedCount: 0,
          }));
        }
      } else if (timeframe === 'month') {
        // 4 Weeks of the Month
        // Group records by calendar week of the current month
        const weekMap: Record<string, { present: number; absent: number; sessions: number }> = {
          'Week 1': { present: 0, absent: 0, sessions: 0 },
          'Week 2': { present: 0, absent: 0, sessions: 0 },
          'Week 3': { present: 0, absent: 0, sessions: 0 },
          'Week 4': { present: 0, absent: 0, sessions: 0 },
        };

        records.forEach((r: any) => {
          if (r.date) {
            const dayNum = parseInt(r.date.split('-')[2] || '1', 10);
            let wKey = 'Week 1';
            if (dayNum > 21) wKey = 'Week 4';
            else if (dayNum > 14) wKey = 'Week 3';
            else if (dayNum > 7) wKey = 'Week 2';

            weekMap[wKey].present += Number(r.present_count || 0);
            weekMap[wKey].absent += Number(r.absent_count || 0);
            weekMap[wKey].sessions += 1;
          }
        });

        trendData = Object.entries(weekMap).map(([wLabel, data]) => {
          const tot = data.present + data.absent;
          const pct = tot > 0 ? Number(((data.present / tot) * 100).toFixed(1)) : 0.0;
          return {
            label: wLabel,
            name: wLabel,
            attendancePct: pct,
            presentCount: data.present,
            absentCount: data.absent,
            conductedCount: data.sessions,
          };
        });
      } else if (timeframe === 'semester') {
        // Monthly breakdown across Semester (e.g., Aug, Sep, Oct, Nov, Dec)
        const semesterMonths = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const semMap: Record<string, { present: number; absent: number; sessions: number }> = {};
        semesterMonths.forEach((m) => {
          semMap[m] = { present: 0, absent: 0, sessions: 0 };
        });

        records.forEach((r: any) => {
          if (r.date) {
            const mIdx = new Date(r.date).getMonth(); // 7=Aug, 8=Sep, 9=Oct, 10=Nov, 11=Dec
            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const mName = monthNames[mIdx];
            if (semMap[mName]) {
              semMap[mName].present += Number(r.present_count || 0);
              semMap[mName].absent += Number(r.absent_count || 0);
              semMap[mName].sessions += 1;
            }
          }
        });

        trendData = semesterMonths.map((m) => {
          const data = semMap[m];
          const tot = data.present + data.absent;
          const pct = tot > 0 ? Number(((data.present / tot) * 100).toFixed(1)) : 0.0;
          return {
            label: m,
            name: m,
            attendancePct: pct,
            presentCount: data.present,
            absentCount: data.absent,
            conductedCount: data.sessions,
          };
        });
      } else if (timeframe === 'custom' && startDate && endDate) {
        // Custom date range: aggregate by unique date
        const filtered = records.filter((r: any) => r.date >= String(startDate) && r.date <= String(endDate));
        const dateMap: Record<string, { present: number; absent: number; sessions: number }> = {};
        filtered.forEach((r: any) => {
          if (!dateMap[r.date]) dateMap[r.date] = { present: 0, absent: 0, sessions: 0 };
          dateMap[r.date].present += Number(r.present_count || 0);
          dateMap[r.date].absent += Number(r.absent_count || 0);
          dateMap[r.date].sessions += 1;
        });

        trendData = Object.keys(dateMap).sort().map((dStr) => {
          const item = dateMap[dStr];
          const tot = item.present + item.absent;
          const pct = tot > 0 ? Number(((item.present / tot) * 100).toFixed(1)) : 0.0;
          return {
            label: dStr.slice(5), // MM-DD
            name: dStr,
            attendancePct: pct,
            presentCount: item.present,
            absentCount: item.absent,
            conductedCount: item.sessions,
          };
        });
      } else {
        // Default: Week (7 Days - Mon to Sun)
        const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const dayDateMap: Record<string, { present: number; absent: number; sessions: number }> = {};
        dayNames.forEach((d) => {
          dayDateMap[d] = { present: 0, absent: 0, sessions: 0 };
        });

        records.forEach((r: any) => {
          if (r.date) {
            const dObj = new Date(r.date);
            const dName = dObj.toLocaleDateString('en-US', { weekday: 'short' });
            if (dayDateMap[dName]) {
              dayDateMap[dName].present += Number(r.present_count || 0);
              dayDateMap[dName].absent += Number(r.absent_count || 0);
              dayDateMap[dName].sessions += 1;
            }
          }
        });

        trendData = dayNames.map((dName) => {
          const item = dayDateMap[dName];
          const tot = item.present + item.absent;
          const pct = tot > 0 ? Number(((item.present / tot) * 100).toFixed(1)) : 0.0;
          return {
            label: dName,
            name: dName,
            attendancePct: pct,
            presentCount: item.present,
            absentCount: item.absent,
            conductedCount: item.sessions,
          };
        });
      }

      // 6. Department-wise Attendance Statistics (Requirement 7)
      const colors = ['#2563EB', '#10B981', '#8B5CF6', '#F59E0B', '#06B6D4', '#EC4899', '#3B82F6'];
      // Query all students to compute department counts
      const allStudentsRes = await pool.query('SELECT department_id, count(*) as count FROM students GROUP BY department_id');
      const deptStudentCountMap: Record<string, number> = {};
      allStudentsRes.rows.forEach((r: any) => {
        deptStudentCountMap[r.department_id] = parseInt(r.count, 10);
      });

      // Compute department attendance strictly from PostgreSQL attendance_records
      const allRecordsRes = await pool.query('SELECT department_id, present_count, absent_count FROM attendance_records');
      const deptAttendanceMap: Record<string, { present: number; absent: number; sessions: number }> = {};
      allRecordsRes.rows.forEach((r: any) => {
        if (!deptAttendanceMap[r.department_id]) {
          deptAttendanceMap[r.department_id] = { present: 0, absent: 0, sessions: 0 };
        }
        deptAttendanceMap[r.department_id].present += Number(r.present_count || 0);
        deptAttendanceMap[r.department_id].absent += Number(r.absent_count || 0);
        deptAttendanceMap[r.department_id].sessions += 1;
      });

      const departmentStats = departmentsList.map((d: any, idx: number) => {
        let cleanName = d.name.replace(/Department of /i, '').replace(/ & Engineering/i, '').trim();
        const stdCount = deptStudentCountMap[d.id] || 0;
        const attData = deptAttendanceMap[d.id] || { present: 0, absent: 0, sessions: 0 };
        const totalMarks = attData.present + attData.absent;
        const pct = totalMarks > 0 ? Number(((attData.present / totalMarks) * 100).toFixed(1)) : 0.0;

        return {
          id: d.id,
          name: cleanName,
          fullName: d.name,
          code: d.code,
          totalStudents: stdCount,
          conductedPeriods: attData.sessions,
          presentRecords: attData.present,
          absentRecords: attData.absent,
          attendancePct: pct,
          status: attData.sessions === 0
            ? ('Not Started' as const)
            : (pct >= minThreshold ? ('Eligible' as const) : ('Shortage' as const)),
          color: colors[idx % colors.length],
        };
      });

      // 7. Recent Attendance Activity (Requirement 8)
      const recentActivities = records.slice(0, 8).map((r: any) => {
        const diffMs = Date.now() - new Date(r.timestamp || r.date).getTime();
        const diffMins = Math.floor(diffMs / 60000);
        let timeLabel = `${diffMins} mins ago`;
        if (diffMins < 1) timeLabel = 'Just now';
        else if (diffMins >= 60 && diffMins < 1440) timeLabel = `${Math.floor(diffMins / 60)} hrs ago`;
        else if (diffMins >= 1440) timeLabel = `${Math.floor(diffMins / 1440)} days ago`;

        return {
          id: r.id,
          date: r.date,
          period: r.period,
          periodLabel: r.period === 0 ? 'Full Day (7 Periods)' : `Period ${r.period}`,
          subjectCode: r.subject_code,
          subjectName: r.subject_name,
          facultyName: r.marked_by_name,
          departmentName: r.department_name,
          year: r.year,
          section: r.section,
          totalStudents: Number(r.total_students || 0),
          presentCount: Number(r.present_count || 0),
          absentCount: Number(r.absent_count || 0),
          attendancePct: Number(Number(r.attendance_percentage || 0).toFixed(1)),
          status: 'Submitted & Verified',
          timestamp: timeLabel,
        };
      });

      // 8. Students Requiring Attention ("Attendance Alerts" - Requirement 9)
      // Only include students whose attendance is below minThreshold (75%) and have at least 1 conducted period
      const shortageStudents = students
        .filter((s: any) => Number(s.total_classes || 0) > 0 && Number(s.attendance_percentage || 0) < minThreshold)
        .sort((a: any, b: any) => Number(a.attendance_percentage || 0) - Number(b.attendance_percentage || 0))
        .map((s: any) => {
          const attPct = Number(Number(s.attendance_percentage || 0).toFixed(1));
          const shortage = Math.max(0, Number((minThreshold - attPct).toFixed(1)));
          return {
            id: s.id,
            studentName: s.full_name,
            rollNumber: s.roll_number,
            department: s.department_name,
            year: s.year,
            section: s.section,
            attendancePct: attPct,
            shortagePct: shortage,
            conductedPeriods: Number(s.total_classes || 0),
            attendedPeriods: Number(s.attended_classes || 0),
            status: attPct < 65.0 ? ('Critical Shortage' as const) : ('Shortage Warning' as const),
          };
        });

      // 9. Department Filter Options for UI Dropdown
      const departmentFilterOptions = [
        { id: 'all', name: 'All Departments', code: 'ALL' },
        ...departmentsList.map((d: any) => ({
          id: d.id,
          name: d.name.replace(/Department of /i, '').replace(/ & Engineering/i, '').trim(),
          code: d.code,
        })),
      ];

      res.json({
        summary: {
          totalStudents,
          activeStudents,
          totalConductedPeriods,
          presentRecords,
          absentRecords,
          overallAttendancePct,
          eligibilityStatus,
          minThreshold,
          totalDepartments: departmentsList.length,
          viewMode: isDayMode ? 'day' : 'semester',
          selectedDate: targetDate,
        },
        dayStats: {
          date: targetDate,
          conductedPeriods: dayConductedPeriods,
          presentRecords: dayPresentRecords,
          absentRecords: dayAbsentRecords,
          attendancePct: dayAttendancePct,
        },
        semesterStats: {
          totalConductedPeriods: semesterConductedPeriods,
          presentRecords: semesterPresentRecords,
          absentRecords: semesterAbsentRecords,
          overallAttendancePct: semesterAttendancePct,
        },
        dayWiseBreakdown,
        academicContext: {
          academicYear,
          semester,
          selectedDate: targetDate,
          currentDateFormatted: new Intl.DateTimeFormat('en-GB', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }).format(todayObj),
          departments: departmentFilterOptions,
        },
        trend: trendData,
        departmentStats,
        recentActivities,
        attendanceAlerts: shortageStudents.slice(0, 6),
        totalShortageCount: shortageStudents.length,
      });
    } catch (err: any) {
      console.error('Error computing dashboard statistics:', err);
      res.status(500).json({ error: err.message || 'Failed to aggregate dashboard metrics' });
    }
  },
};
