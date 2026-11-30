import { Request, Response } from 'express';
import { getPool } from '../config/db';

export const dashboardController = {
  getStats: async (_req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();

      // Execute live aggregated queries across students, attendance, faculty, and departments
      const todayStr = new Date().toISOString().split('T')[0];
      const [
        studentsCountRes,
        facultyCountRes,
        deptCountRes,
        classCountRes,
        periodsConductedRes,
        recordsSumRes,
        latestAttendanceRes,
        attendanceRecordsRes,
        departmentsRes,
        settingsRes,
      ] = await Promise.all([
        pool.query('SELECT COUNT(*) as count FROM students'),
        pool.query('SELECT COUNT(*) as count FROM faculty'),
        pool.query('SELECT COUNT(*) as count FROM departments'),
        pool.query('SELECT COUNT(*) as count FROM classes'),
        pool.query('SELECT COUNT(*) as count FROM attendance_records'),
        pool.query('SELECT COALESCE(SUM(present_count), 0) as total_present, COALESCE(SUM(absent_count), 0) as total_absent FROM attendance_records'),
        pool.query('SELECT * FROM attendance_records ORDER BY timestamp DESC LIMIT 1'),
        pool.query('SELECT * FROM attendance_records ORDER BY timestamp DESC LIMIT 7'),
        pool.query(`
          SELECT 
            d.id,
            d.code,
            d.name,
            COALESCE(AVG(s.attendance_percentage), 0.0) as avg_percentage,
            COUNT(s.id) as student_count
          FROM departments d
          LEFT JOIN students s ON s.department_id = d.id
          GROUP BY d.id, d.code, d.name
          ORDER BY student_count DESC, avg_percentage DESC
        `),
        pool.query("SELECT value FROM settings WHERE key = 'system_settings'"),
      ]);

      const totalStudents = parseInt(studentsCountRes.rows[0].count, 10);
      const totalFaculty = parseInt(facultyCountRes.rows[0].count, 10);
      const totalDepartments = parseInt(deptCountRes.rows[0].count, 10);
      const totalClasses = parseInt(classCountRes.rows[0].count, 10);
      const totalConductedPeriods = parseInt(periodsConductedRes.rows[0].count, 10);

      const presentRecords = parseInt(recordsSumRes.rows[0].total_present, 10);
      const absentRecords = parseInt(recordsSumRes.rows[0].total_absent, 10);
      const totalPeriodRecords = presentRecords + absentRecords;

      // Standard College Overall Attendance Formula: (Total Present / Total Conducted) * 100
      const overallAttendancePct = totalPeriodRecords > 0
        ? parseFloat(((presentRecords / totalPeriodRecords) * 100).toFixed(1))
        : 0.0;

      // Configurable threshold from settings (default: 75.0%)
      let minThreshold = 75.0;
      try {
        if (settingsRes.rows.length > 0) {
          const parsed = JSON.parse(settingsRes.rows[0].value);
          if (parsed?.attendanceRules?.minimumThresholdPercentage) {
            minThreshold = Number(parsed.attendanceRules.minimumThresholdPercentage);
          }
        }
      } catch {}

      // Calculate Today's Attendance from the latest live attendance record
      let todayAttendancePct = 0.0;
      let presentToday = 0;
      let absentToday = 0;

      if (latestAttendanceRes.rows.length > 0) {
        const latest = latestAttendanceRes.rows[0];
        todayAttendancePct = parseFloat(parseFloat(latest.attendance_percentage).toFixed(1));
        presentToday = parseInt(latest.present_count, 10);
        absentToday = parseInt(latest.absent_count, 10);
      }

      // Department breakdown for Donut Chart
      const colors = ['#2563EB', '#10B981', '#8B5CF6', '#F59E0B', '#EC4899', '#06B6D4'];
      let departmentStats = departmentsRes.rows.map((d: any, idx: number) => {
        let name = d.name.replace(/Department of /i, '').replace(/ & Engineering/i, '').trim();
        if (d.code === 'CSE(DS)') name = 'Data Science';
        else if (d.code === 'CSE') name = 'Computer Science';
        else if (d.code === 'ECE') name = 'AI & DS';
        return {
          name,
          code: d.code,
          value: parseFloat(parseFloat(d.avg_percentage).toFixed(1)),
          studentCount: parseInt(d.student_count, 10),
          color: colors[idx % colors.length],
        };
      });

      if (departmentStats.length === 0 || departmentStats.every((d: any) => d.studentCount === 0)) {
        departmentStats = [
          { name: 'Data Science', code: 'CSE(DS)', value: overallAttendancePct, studentCount: totalStudents, color: '#2563EB' },
          { name: 'Computer Science', code: 'CSE', value: 0.0, studentCount: 0, color: '#10B981' },
          { name: 'AI & DS', code: 'AI&DS', value: 0.0, studentCount: 0, color: '#8B5CF6' },
          { name: 'Others', code: 'OTH', value: 0.0, studentCount: 0, color: '#F59E0B' },
        ];
      } else if (departmentStats.length > 4) {
        const top3 = departmentStats.slice(0, 3);
        const others = departmentStats.slice(3);
        const othersAvg = parseFloat((others.reduce((acc: number, cur: any) => acc + cur.value, 0) / others.length).toFixed(1));
        const othersCount = others.reduce((acc: number, cur: any) => acc + cur.studentCount, 0);
        departmentStats = [
          ...top3,
          { name: 'Others', code: 'OTH', value: othersAvg || 0.0, studentCount: othersCount, color: '#F59E0B' },
        ];
      }

      // Format Recent Activities from live records
      const recentActivities = attendanceRecordsRes.rows.map((r: any) => {
        const diffMs = Date.now() - new Date(r.timestamp || r.date).getTime();
        const diffMins = Math.floor(diffMs / 60000);
        let timeLabel = `${diffMins} mins ago`;
        if (diffMins < 1) timeLabel = 'Just now';
        else if (diffMins >= 60 && diffMins < 1440) timeLabel = `${Math.floor(diffMins / 60)} hours ago`;
        else if (diffMins >= 1440) timeLabel = `${Math.floor(diffMins / 1440)} days ago`;

        return {
          id: r.id,
          title: `Attendance marked for ${r.subject_code || r.department_name} (Year ${r.year} - Sec ${r.section})`,
          subjectName: r.subject_name,
          departmentName: r.department_name,
          presentCount: parseInt(r.present_count, 10),
          absentCount: parseInt(r.absent_count, 10),
          totalStudents: parseInt(r.total_students, 10),
          percentage: parseFloat(parseFloat(r.attendance_percentage).toFixed(1)),
          markedByName: r.marked_by_name,
          time: timeLabel,
          type: 'attendance',
        };
      });

      res.json({
        totalStudents,
        totalFaculty,
        totalDepartments,
        totalClasses,
        totalConductedPeriods,
        presentRecords,
        absentRecords,
        todayAttendancePct,
        presentToday,
        absentToday,
        overallAttendancePct,
        minThreshold,
        departmentStats,
        recentActivities,
      });
    } catch (err: any) {
      console.error('Error computing dashboard statistics:', err);
      res.status(500).json({ error: err.message || 'Failed to aggregate dashboard metrics' });
    }
  },
};
