import { Request, Response } from 'express';
import { getPool, persistDatabaseToDisk } from '../config/db';

export const departmentController = {
  getAll: async (_req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const [deptRes, stdRes, facRes, clsRes] = await Promise.all([
        pool.query('SELECT * FROM departments ORDER BY code ASC'),
        pool.query('SELECT department_id, COUNT(*) as count FROM students GROUP BY department_id'),
        pool.query('SELECT department_id, COUNT(*) as count FROM faculty GROUP BY department_id'),
        pool.query('SELECT department_id, COUNT(*) as count FROM classes GROUP BY department_id'),
      ]);

      const stdMap: Record<string, number> = {};
      stdRes.rows.forEach((r: any) => {
        if (r.department_id) stdMap[r.department_id] = parseInt(r.count, 10);
      });

      const facMap: Record<string, number> = {};
      facRes.rows.forEach((r: any) => {
        if (r.department_id) facMap[r.department_id] = parseInt(r.count, 10);
      });

      const clsMap: Record<string, number> = {};
      clsRes.rows.forEach((r: any) => {
        if (r.department_id) clsMap[r.department_id] = parseInt(r.count, 10);
      });

      const mapped = deptRes.rows.map((r: any) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        description: r.description,
        headOfDepartment: r.head_of_department,
        studentCount: stdMap[r.id] ?? 0,
        facultyCount: facMap[r.id] ?? 0,
        totalClasses: clsMap[r.id] ?? 0,
        createdAt: r.created_at,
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
      const id = `dept-${d.code.toLowerCase()}-${Date.now()}`;

      await pool.query(
        `INSERT INTO departments (id, code, name, description, head_of_department, student_count, faculty_count, total_classes)
         VALUES ($1, $2, $3, $4, $5, 0, 0, 0)`,
        [id, d.code.toUpperCase(), d.name, d.description || '', d.headOfDepartment]
      );

      await persistDatabaseToDisk();
      res.status(201).json({ id, ...d, studentCount: 0, facultyCount: 0, totalClasses: 0 });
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
        `UPDATE departments SET name = COALESCE($1, name), description = COALESCE($2, description), head_of_department = COALESCE($3, head_of_department)
         WHERE id = $4`,
        [d.name, d.description, d.headOfDepartment, id]
      );

      await persistDatabaseToDisk();
      res.json({ message: 'Department updated successfully' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  delete: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { id } = req.params;
      await pool.query('DELETE FROM departments WHERE id = $1', [id]);
      await persistDatabaseToDisk();
      res.json({ message: 'Department deleted successfully' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },
};
