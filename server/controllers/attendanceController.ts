import { Request, Response } from 'express';
import { getPool, persistDatabaseToDisk } from '../config/db';
import { recalculateStudentsAttendance } from '../services/standardAttendanceService';

export const attendanceController = {
  getRecords: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { departmentId, year, section, subjectId, date, period } = req.query;

      let query = 'SELECT * FROM attendance_records WHERE 1=1';
      const params: any[] = [];
      let idx = 1;

      if (departmentId && departmentId !== 'all') { query += ` AND department_id = $${idx++}`; params.push(departmentId); }
      if (year && year !== 'all') { query += ` AND year = $${idx++}`; params.push(Number(year)); }
      if (section && section !== 'all') { query += ` AND UPPER(section) = $${idx++}`; params.push(String(section).toUpperCase()); }
      if (subjectId && subjectId !== 'all') { query += ` AND subject_id = $${idx++}`; params.push(subjectId); }
      if (date) { query += ` AND date = $${idx++}`; params.push(date); }
      if (period) { query += ` AND period = $${idx++}`; params.push(Number(period)); }

      query += ' ORDER BY date DESC, period ASC';

      const result = await pool.query(query, params);
      const mapped = result.rows.map((r: any) => ({
        id: r.id,
        departmentId: r.department_id,
        departmentName: r.department_name,
        academicYear: r.academic_year,
        year: r.year,
        section: r.section,
        subjectId: r.subject_id,
        subjectName: r.subject_name,
        subjectCode: r.subject_code,
        date: r.date,
        period: r.period,
        markedByUserId: r.marked_by_user_id,
        markedByName: r.marked_by_name,
        markedByRole: r.marked_by_role,
        totalStudents: r.total_students,
        presentCount: r.present_count,
        absentCount: r.absent_count,
        attendancePercentage: r.attendance_percentage,
        entries: JSON.parse(r.entries || '[]'),
        timestamp: r.timestamp,
      }));

      res.json(mapped);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  checkDuplicate: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { departmentId, year, section, subjectId, date, period } = req.query;
      const isFullDay = Number(period) === 0;

      let query = `SELECT * FROM attendance_records 
         WHERE department_id = $1 AND year = $2 AND UPPER(section) = $3 AND date = $4 AND period = $5`;
      let params: any[] = [departmentId, Number(year), String(section).toUpperCase(), date, Number(period)];

      if (!isFullDay) {
        query = `SELECT * FROM attendance_records 
         WHERE department_id = $1 AND year = $2 AND UPPER(section) = $3 AND subject_id = $4 AND date = $5 AND period = $6`;
        params = [departmentId, Number(year), String(section).toUpperCase(), subjectId, date, Number(period)];
      }

      const result = await pool.query(query, params);

      if (result.rows.length === 0) {
        res.json(null);
        return;
      }

      const r = result.rows[0];
      res.json({
        id: r.id,
        departmentId: r.department_id,
        departmentName: r.department_name,
        academicYear: r.academic_year,
        year: r.year,
        section: r.section,
        subjectId: r.subject_id,
        subjectName: r.subject_name,
        subjectCode: r.subject_code,
        date: r.date,
        period: r.period,
        markedByUserId: r.marked_by_user_id,
        markedByName: r.marked_by_name,
        markedByRole: r.marked_by_role,
        totalStudents: r.total_students,
        presentCount: r.present_count,
        absentCount: r.absent_count,
        attendancePercentage: r.attendance_percentage,
        entries: JSON.parse(r.entries || '[]'),
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  saveAttendance: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { departmentId, academicYear, year, section, subjectId, date, period, records, markedBy } = req.body;
      const isFullDay = Number(period) === 0;

      // Get department and subject details
      const deptRes = await pool.query('SELECT name FROM departments WHERE id = $1', [departmentId]);
      let subName = 'Full Day Attendance';
      let subCode = 'FULL-DAY';
      let finalSubjectId = isFullDay ? 'sub-fullday' : (subjectId || 'sub-fullday');

      if (!isFullDay && subjectId) {
        const subRes = await pool.query('SELECT subject_name, subject_code FROM subjects WHERE id = $1', [subjectId]);
        subName = subRes.rows[0]?.subject_name || 'Subject';
        subCode = subRes.rows[0]?.subject_code || 'SUB';
      }

      const deptName = deptRes.rows[0]?.name || 'Department';

      const entries: any[] = [];
      let presentCount = 0;
      let absentCount = 0;

      for (const rec of records) {
        const stdRes = await pool.query('SELECT roll_number, full_name FROM students WHERE id = $1', [rec.studentId]);
        const roll = stdRes.rows[0]?.roll_number || '';
        const name = stdRes.rows[0]?.full_name || 'Student';

        if (rec.status === 'present') presentCount++;
        else absentCount++;

        entries.push({
          studentId: rec.studentId,
          rollNumber: roll,
          studentName: name,
          status: rec.status,
          remarks: rec.remarks || '',
        });
      }

      const total = entries.length;
      const pct = total > 0 ? Number(((presentCount / total) * 100).toFixed(1)) : 0;

      // Check existing
      const existing = isFullDay
        ? await pool.query(
            `SELECT id FROM attendance_records 
             WHERE department_id = $1 AND year = $2 AND UPPER(section) = $3 AND date = $4 AND period = $5`,
            [departmentId, year, section.toUpperCase(), date, period]
          )
        : await pool.query(
            `SELECT id FROM attendance_records 
             WHERE department_id = $1 AND year = $2 AND UPPER(section) = $3 AND subject_id = $4 AND date = $5 AND period = $6`,
            [departmentId, year, section.toUpperCase(), subjectId, date, period]
          );

      let recordId = `att-${date}-p${period}-${Date.now()}`;
      if (existing.rows.length > 0) {
        recordId = existing.rows[0].id;
        await pool.query(
          `UPDATE attendance_records 
           SET present_count = $1, absent_count = $2, attendance_percentage = $3, entries = $4, marked_by_user_id = $5, marked_by_name = $6, marked_by_role = $7, subject_id = $8, subject_name = $9, subject_code = $10, timestamp = CURRENT_TIMESTAMP
           WHERE id = $11`,
          [presentCount, absentCount, pct, JSON.stringify(entries), markedBy.userId, markedBy.name, markedBy.role, finalSubjectId, subName, subCode, recordId]
        );
      } else {
        await pool.query(
          `INSERT INTO attendance_records (id, department_id, department_name, academic_year, year, section, subject_id, subject_name, subject_code, date, period, marked_by_user_id, marked_by_name, marked_by_role, total_students, present_count, absent_count, attendance_percentage, entries)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)`,
          [
            recordId,
            departmentId,
            deptName,
            academicYear || '2024-2025',
            year,
            section.toUpperCase(),
            finalSubjectId,
            subName,
            subCode,
            date,
            period,
            markedBy.userId,
            markedBy.name,
            markedBy.role,
            total,
            presentCount,
            absentCount,
            pct,
            JSON.stringify(entries),
          ]
        );
      }

      // Authoritative Standard College Attendance recalculation for affected students:
      // Formula: (Total Present Periods / Total Conducted Periods) * 100
      const studentIds = entries.map((e: any) => e.studentId);
      await recalculateStudentsAttendance(studentIds, pool);
      await persistDatabaseToDisk();

      res.status(201).json({
        id: recordId,
        departmentId,
        departmentName: deptName,
        academicYear,
        year,
        section,
        subjectId,
        subjectName: subName,
        subjectCode: subCode,
        date,
        period,
        markedByUserId: markedBy.userId,
        markedByName: markedBy.name,
        markedByRole: markedBy.role,
        totalStudents: total,
        presentCount,
        absentCount,
        attendancePercentage: pct,
        entries,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  resetAllAttendance: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      await pool.query('DELETE FROM attendance_records');
      await pool.query('DELETE FROM student_daily_scores');
      await pool.query('UPDATE students SET total_classes = 0, attended_classes = 0, attendance_percentage = 0.0');
      await persistDatabaseToDisk();
      res.json({ message: 'All semester attendance records cleared and student metrics reset to 0.0%' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },
};
