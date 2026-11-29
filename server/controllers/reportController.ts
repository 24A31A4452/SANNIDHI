import { Request, Response } from 'express';
import { getPool } from '../config/db';

export const reportController = {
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
          totalClasses: s.total_classes || 48,
          attendedClasses: s.attended_classes || Math.round((48 * pct) / 100),
          absentClasses: (s.total_classes || 48) - (s.attended_classes || Math.round((48 * pct) / 100)),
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
