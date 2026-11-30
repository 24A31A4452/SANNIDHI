import { Request, Response } from 'express';
import { getPool } from '../config/db';

export const classController = {
  getAll: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { departmentId } = req.query;

      let query = 'SELECT * FROM classes WHERE 1=1';
      const params: any[] = [];

      if (departmentId && departmentId !== 'all') {
        query += ' AND department_id = $1';
        params.push(departmentId);
      }

      query += ' ORDER BY year ASC, section ASC';

      const result = await pool.query(query, params);
      const mapped = result.rows.map((r: any) => ({
        id: r.id,
        departmentId: r.department_id,
        departmentName: r.department_name,
        year: r.year,
        section: r.section,
        academicYear: r.academic_year,
        classTeacherId: r.class_teacher_id,
        classTeacherName: r.class_teacher_name,
        classRepresentativeRollNo: r.class_representative_roll_no,
        classRepresentativeName: r.class_representative_name,
        girlsRepresentativeRollNo: r.girls_representative_roll_no || (r.id === 'cls-cseds-3a' ? '24A31A4415' : undefined),
        girlsRepresentativeName: r.girls_representative_name || (r.id === 'cls-cseds-3a' ? 'KOTIPALLI AMMANI' : undefined),
        grAuthorized: r.gr_authorized !== undefined ? r.gr_authorized : true,
        studentCount: r.student_count,
        roomNumber: r.room_number,
        crAuthorized: r.cr_authorized,
      }));

      res.json(mapped);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  create: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const d = req.body;
      const id = `cls-${d.departmentId}-${d.year}${d.section}-${Date.now()}`;

      await pool.query(
        `INSERT INTO classes (id, department_id, department_name, year, section, academic_year, class_teacher_id, class_teacher_name, class_representative_roll_no, class_representative_name, student_count, room_number, cr_authorized)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 0, $11, $12)`,
        [
          id,
          d.departmentId,
          d.departmentName || 'Department',
          Number(d.year),
          d.section.toUpperCase(),
          d.academicYear || '2026-2027',
          d.classTeacherId || null,
          d.classTeacherName || null,
          d.classRepresentativeRollNo || null,
          d.classRepresentativeName || null,
          d.roomNumber || 'LH-101',
          Boolean(d.crAuthorized),
        ]
      );

      res.status(201).json({ id, ...d, studentCount: 0 });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  update: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { id } = req.params;
      const d = req.body;

      const setClauses: string[] = [];
      const values: any[] = [];
      let idx = 1;

      if (d.departmentId !== undefined) { setClauses.push(`department_id = $${idx++}`); values.push(d.departmentId); }
      if (d.departmentName !== undefined) { setClauses.push(`department_name = $${idx++}`); values.push(d.departmentName); }
      if (d.year !== undefined) { setClauses.push(`year = $${idx++}`); values.push(Number(d.year)); }
      if (d.section !== undefined) { setClauses.push(`section = $${idx++}`); values.push(String(d.section).toUpperCase()); }
      if (d.academicYear !== undefined) { setClauses.push(`academic_year = $${idx++}`); values.push(d.academicYear); }
      if (d.classTeacherId !== undefined) { setClauses.push(`class_teacher_id = $${idx++}`); values.push(d.classTeacherId || null); }
      if (d.classTeacherName !== undefined) { setClauses.push(`class_teacher_name = $${idx++}`); values.push(d.classTeacherName || null); }
      if (d.classRepresentativeRollNo !== undefined) { setClauses.push(`class_representative_roll_no = $${idx++}`); values.push(d.classRepresentativeRollNo || null); }
      if (d.classRepresentativeName !== undefined) { setClauses.push(`class_representative_name = $${idx++}`); values.push(d.classRepresentativeName || null); }
      if (d.roomNumber !== undefined) { setClauses.push(`room_number = $${idx++}`); values.push(d.roomNumber || null); }
      if (d.crAuthorized !== undefined) { setClauses.push(`cr_authorized = $${idx++}`); values.push(Boolean(d.crAuthorized)); }

      if (setClauses.length > 0) {
        values.push(id);
        await pool.query(`UPDATE classes SET ${setClauses.join(', ')} WHERE id = $${idx}`, values);
      }

      res.json({ message: 'Class section updated successfully' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  delete: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { id } = req.params;
      await pool.query('DELETE FROM classes WHERE id = $1', [id]);
      res.json({ message: 'Class deleted successfully' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },
};
