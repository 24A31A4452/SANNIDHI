import { Request, Response } from 'express';
import { getPool, persistDatabaseToDisk } from '../config/db';

export const subjectController = {
  getAll: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { departmentId } = req.query;

      let query = 'SELECT * FROM subjects WHERE 1=1';
      const params: any[] = [];

      if (departmentId && departmentId !== 'all') {
        query += ' AND department_id = $1';
        params.push(departmentId);
      }

      query += ' ORDER BY subject_code ASC';

      const result = await pool.query(query, params);
      const mapped = result.rows.map((r: any) => ({
        id: r.id,
        subjectCode: r.subject_code,
        subjectName: r.subject_name,
        departmentId: r.department_id,
        departmentName: r.department_name,
        academicYear: r.academic_year,
        semester: r.semester,
        year: r.year,
        credits: r.credits,
        type: r.type,
        assignedFacultyId: r.assigned_faculty_id,
        assignedFacultyName: r.assigned_faculty_name,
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
      const id = `sub-${d.subjectCode.toLowerCase()}-${Date.now()}`;

      await pool.query(
        `INSERT INTO subjects (id, subject_code, subject_name, department_id, department_name, academic_year, semester, year, credits, type, assigned_faculty_id, assigned_faculty_name)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [
          id,
          d.subjectCode.toUpperCase(),
          d.subjectName,
          d.departmentId,
          d.departmentName || 'Department',
          d.academicYear || '2024-2025',
          d.semester,
          d.year,
          d.credits,
          d.type || 'Theory',
          d.assignedFacultyId || null,
          d.assignedFacultyName || null,
        ]
      );

      await persistDatabaseToDisk();
      res.status(201).json({ id, ...d });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  update: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { id } = req.params;
      const d = req.body;

      await pool.query(
        `UPDATE subjects 
         SET subject_name = COALESCE($1, subject_name),
             subject_code = COALESCE($2, subject_code),
             department_id = COALESCE($3, department_id),
             department_name = COALESCE($4, department_name),
             academic_year = COALESCE($5, academic_year),
             semester = COALESCE($6, semester),
             year = COALESCE($7, year),
             credits = COALESCE($8, credits),
             type = COALESCE($9, type),
             assigned_faculty_id = $10,
             assigned_faculty_name = $11
         WHERE id = $12`,
        [
          d.subjectName ?? null,
          d.subjectCode ? d.subjectCode.toUpperCase() : null,
          d.departmentId ?? null,
          d.departmentName ?? null,
          d.academicYear ?? null,
          d.semester !== undefined && d.semester !== null ? Number(d.semester) : null,
          d.year !== undefined && d.year !== null ? Number(d.year) : null,
          d.credits !== undefined && d.credits !== null ? Number(d.credits) : null,
          d.type ?? null,
          d.assignedFacultyId || null,
          d.assignedFacultyName || null,
          id,
        ]
      );

      await persistDatabaseToDisk();
      res.json({ message: 'Subject updated successfully' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  delete: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { id } = req.params;
      await pool.query('DELETE FROM subjects WHERE id = $1', [id]);
      await persistDatabaseToDisk();
      res.json({ message: 'Subject deleted successfully' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },
};
