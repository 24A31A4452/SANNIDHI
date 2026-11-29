import { Request, Response } from 'express';
import { getPool } from '../config/db';

export const facultyController = {
  getAll: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { search, departmentId, status } = req.query;

      let query = 'SELECT * FROM faculty WHERE 1=1';
      const params: any[] = [];
      let idx = 1;

      if (departmentId && departmentId !== 'all') {
        query += ` AND department_id = $${idx++}`;
        params.push(departmentId);
      }
      if (status && status !== 'all') {
        query += ` AND account_status = $${idx++}`;
        params.push(status);
      }
      if (search) {
        query += ` AND (LOWER(full_name) LIKE $${idx} OR LOWER(faculty_id) LIKE $${idx} OR LOWER(email) LIKE $${idx})`;
        params.push(`%${String(search).toLowerCase()}%`);
        idx++;
      }

      query += ' ORDER BY full_name ASC';

      const result = await pool.query(query, params);
      const mapped = result.rows.map((r: any) => ({
        id: r.id,
        facultyId: r.faculty_id,
        fullName: r.full_name,
        email: r.email,
        phoneNumber: r.phone_number,
        departmentId: r.department_id,
        departmentName: r.department_name,
        designation: r.designation,
        qualification: r.qualification,
        accountStatus: r.account_status,
        assignedClasses: JSON.parse(r.assigned_classes || '[]'),
        assignedSubjects: JSON.parse(r.assigned_subjects || '[]'),
        joiningDate: r.joining_date,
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
      const id = `fac-${Date.now()}`;

      await pool.query(
        `INSERT INTO faculty (id, faculty_id, full_name, email, phone_number, department_id, department_name, designation, qualification, account_status, assigned_classes, assigned_subjects, joining_date)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [
          id,
          d.facultyId.toUpperCase(),
          d.fullName,
          d.email,
          d.phoneNumber,
          d.departmentId,
          d.departmentName,
          d.designation,
          d.qualification,
          d.accountStatus || 'active',
          JSON.stringify(d.assignedClasses || []),
          JSON.stringify(d.assignedSubjects || []),
          d.joiningDate || new Date().toISOString().split('T')[0],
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

      const setClauses: string[] = [];
      const values: any[] = [];
      let idx = 1;

      if (d.facultyId) { setClauses.push(`faculty_id = $${idx++}`); values.push(d.facultyId.toUpperCase()); }
      if (d.fullName) { setClauses.push(`full_name = $${idx++}`); values.push(d.fullName); }
      if (d.email) { setClauses.push(`email = $${idx++}`); values.push(d.email); }
      if (d.phoneNumber) { setClauses.push(`phone_number = $${idx++}`); values.push(d.phoneNumber); }
      if (d.departmentId) { setClauses.push(`department_id = $${idx++}`); values.push(d.departmentId); }
      if (d.departmentName) { setClauses.push(`department_name = $${idx++}`); values.push(d.departmentName); }
      if (d.designation) { setClauses.push(`designation = $${idx++}`); values.push(d.designation); }
      if (d.qualification) { setClauses.push(`qualification = $${idx++}`); values.push(d.qualification); }
      if (d.accountStatus) { setClauses.push(`account_status = $${idx++}`); values.push(d.accountStatus); }
      if (d.assignedClasses) { setClauses.push(`assigned_classes = $${idx++}`); values.push(JSON.stringify(d.assignedClasses)); }
      if (d.assignedSubjects) { setClauses.push(`assigned_subjects = $${idx++}`); values.push(JSON.stringify(d.assignedSubjects)); }

      if (setClauses.length > 0) {
        values.push(id);
        await pool.query(`UPDATE faculty SET ${setClauses.join(', ')} WHERE id = $${idx} OR LOWER(faculty_id) = LOWER($${idx})`, values);
      }

      res.json({ message: 'Faculty updated successfully' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  delete: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { id } = req.params;
      await pool.query('DELETE FROM faculty WHERE id = $1 OR LOWER(faculty_id) = LOWER($1)', [id]);
      res.json({ message: 'Faculty removed successfully' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },
};
