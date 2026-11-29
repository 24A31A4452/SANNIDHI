import { Request, Response } from 'express';
import { getPool } from '../config/db';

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
         SET subject_name = COALESCE($1, subject_name), credits = COALESCE($2, credits), type = COALESCE($3, type), assigned_faculty_id = COALESCE($4, assigned_faculty_id), assigned_faculty_name = COALESCE($5, assigned_faculty_name)
         WHERE id = $6`,
        [d.subjectName, d.credits, d.type, d.assignedFacultyId, d.assignedFacultyName, id]
      );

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
      res.json({ message: 'Subject deleted successfully' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },
};
