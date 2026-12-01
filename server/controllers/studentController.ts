import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { getPool, persistDatabaseToDisk } from '../config/db';

export const studentController = {
  getAll: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { search, departmentId, year, section, status } = req.query;

      let query = 'SELECT * FROM students WHERE 1=1';
      const params: any[] = [];
      let pIdx = 1;

      if (departmentId && departmentId !== 'all') {
        query += ` AND department_id = $${pIdx++}`;
        params.push(departmentId);
      }
      if (year && year !== 'all') {
        query += ` AND year = $${pIdx++}`;
        params.push(Number(year));
      }
      if (section && section !== 'all') {
        query += ` AND UPPER(section) = $${pIdx++}`;
        params.push(String(section).toUpperCase());
      }
      if (status && status !== 'all') {
        query += ` AND account_status = $${pIdx++}`;
        params.push(status);
      }
      if (search) {
        query += ` AND (LOWER(full_name) LIKE $${pIdx} OR LOWER(roll_number) LIKE $${pIdx} OR LOWER(email) LIKE $${pIdx})`;
        params.push(`%${String(search).toLowerCase()}%`);
        pIdx++;
      }

      query += ' ORDER BY roll_number ASC';

      const result = await pool.query(query, params);
      const mapped = result.rows.map((r: any) => ({
        id: r.id,
        fullName: r.full_name,
        rollNumber: r.roll_number,
        email: r.email,
        phoneNumber: r.phone_number,
        parentName: r.parent_name,
        parentContactNumber: r.parent_contact_number,
        departmentId: r.department_id,
        departmentName: r.department_name,
        academicYear: r.academic_year,
        year: r.year,
        section: r.section,
        admissionYear: r.admission_year,
        accountStatus: r.account_status,
        isClassRepresentative: r.is_class_representative,
        authorizedForCR: r.authorized_for_cr,
        attendancePercentage: r.attendance_percentage,
        totalClasses: r.total_classes,
        attendedClasses: r.attended_classes,
      }));

      res.json(mapped);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  getById: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { id } = req.params;
      const result = await pool.query(
        'SELECT * FROM students WHERE id = $1 OR LOWER(roll_number) = $2',
        [id, id.toLowerCase()]
      );
      if (result.rows.length === 0) {
        res.status(404).json({ error: 'Student not found' });
        return;
      }
      const r = result.rows[0];
      res.json({
        id: r.id,
        fullName: r.full_name,
        rollNumber: r.roll_number,
        email: r.email,
        phoneNumber: r.phone_number,
        parentName: r.parent_name,
        parentContactNumber: r.parent_contact_number,
        departmentId: r.department_id,
        departmentName: r.department_name,
        academicYear: r.academic_year,
        year: r.year,
        section: r.section,
        admissionYear: r.admission_year,
        accountStatus: r.account_status,
        isClassRepresentative: r.is_class_representative,
        authorizedForCR: r.authorized_for_cr,
        attendancePercentage: r.attendance_percentage,
        totalClasses: r.total_classes,
        attendedClasses: r.attended_classes,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  create: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const d = req.body;
      const id = `std-${Date.now()}`;
      const rollNumber = d.rollNumber.toUpperCase();
      const userId = `acc-${rollNumber.toLowerCase()}`;
      const defaultHash = bcrypt.hashSync('pragati2026', 10);

      // 1. Create student profile
      await pool.query(
        `INSERT INTO students (id, user_id, full_name, roll_number, email, phone_number, parent_name, parent_contact_number, department_id, department_name, academic_year, year, section, admission_year, account_status, is_class_representative, authorized_for_cr, attendance_percentage, total_classes, attended_classes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)`,
        [
          id,
          userId,
          d.fullName,
          rollNumber,
          d.email,
          d.phoneNumber || '',
          d.parentName || '',
          d.parentContactNumber || '',
          d.departmentId,
          d.departmentName,
          d.academicYear || '2026-2027',
          d.year,
          d.section.toUpperCase(),
          d.admissionYear || 2024,
          d.accountStatus || 'active',
          d.isClassRepresentative || false,
          d.authorizedForCR || false,
          0.0,
          0,
          0,
        ]
      );

      // 2. Automatically create credentials with default password pragati2026 and is_first_login = true
      await pool.query(
        `INSERT INTO users (id, username, password_hash, role, name, email, is_active, is_first_login, must_change_password, department_id)
         VALUES ($1, $2, $3, 'student', $4, $5, true, true, true, $6)
         ON CONFLICT (username) DO NOTHING`,
        [userId, rollNumber, defaultHash, d.fullName, d.email, d.departmentId]
      );

      await persistDatabaseToDisk();
      res.status(201).json({ id, ...d, rollNumber });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  bulkCreate: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { students } = req.body;
      if (!Array.isArray(students)) {
        res.status(400).json({ error: 'Students array required' });
        return;
      }

      const defaultHash = bcrypt.hashSync('pragati2026', 10);

      for (const s of students) {
        const rollNumber = s.rollNumber.toUpperCase();
        const id = `std-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const userId = `acc-${rollNumber.toLowerCase()}`;

        // Insert student record
        await pool.query(
          `INSERT INTO students (id, user_id, full_name, roll_number, email, phone_number, parent_name, parent_contact_number, department_id, department_name, academic_year, year, section, admission_year, account_status, is_class_representative, authorized_for_cr, attendance_percentage, total_classes, attended_classes)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
           ON CONFLICT (roll_number) DO NOTHING`,
          [
            id,
            userId,
            s.fullName,
            rollNumber,
            s.email,
            s.phoneNumber || '',
            s.parentName || '',
            s.parentContactNumber || '',
            s.departmentId,
            s.departmentName,
            s.academicYear || '2026-2027',
            s.year,
            s.section.toUpperCase(),
            s.admissionYear || 2024,
            s.accountStatus || 'active',
            s.isClassRepresentative || false,
            s.authorizedForCR || false,
            0.0,
            0,
            0,
          ]
        );

        // Insert user credentials with default password pragati2026
        await pool.query(
          `INSERT INTO users (id, username, password_hash, role, name, email, is_active, is_first_login, must_change_password, department_id)
           VALUES ($1, $2, $3, 'student', $4, $5, true, true, true, $6)
           ON CONFLICT (username) DO NOTHING`,
          [userId, rollNumber, defaultHash, s.fullName, s.email, s.departmentId]
        );
      }

      await persistDatabaseToDisk();
      res.status(201).json({ message: `Successfully imported ${students.length} students with default credentials (pragati2026)` });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  update: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { id } = req.params;
      const updates = req.body;

      const keys = Object.keys(updates);
      if (keys.length === 0) {
        res.json({ message: 'No updates provided' });
        return;
      }

      // Convert camelCase to snake_case for column names
      const setClauses: string[] = [];
      const values: any[] = [];
      let idx = 1;

      for (const k of keys) {
        let col = k;
        if (k === 'fullName') col = 'full_name';
        else if (k === 'rollNumber') col = 'roll_number';
        else if (k === 'phoneNumber') col = 'phone_number';
        else if (k === 'parentName') col = 'parent_name';
        else if (k === 'parentContactNumber') col = 'parent_contact_number';
        else if (k === 'departmentId') col = 'department_id';
        else if (k === 'departmentName') col = 'department_name';
        else if (k === 'academicYear') col = 'academic_year';
        else if (k === 'admissionYear') col = 'admission_year';
        else if (k === 'accountStatus') col = 'account_status';
        else if (k === 'isClassRepresentative') col = 'is_class_representative';
        else if (k === 'authorizedForCR') col = 'authorized_for_cr';
        else if (k === 'attendancePercentage') col = 'attendance_percentage';
        else if (k === 'totalClasses') col = 'total_classes';
        else if (k === 'attendedClasses') col = 'attended_classes';

        setClauses.push(`${col} = $${idx++}`);
        values.push(updates[k]);
      }

      values.push(id);
      await pool.query(
        `UPDATE students SET ${setClauses.join(', ')} WHERE id = $${idx} OR LOWER(roll_number) = LOWER($${idx})`,
        values
      );

      // Synchronize core profile changes to users table so login & profile stay consistent
      if (updates.fullName || updates.email || updates.departmentId || updates.accountStatus || updates.rollNumber) {
        const stdRes = await pool.query(
          'SELECT user_id, roll_number, full_name, email, department_id, account_status FROM students WHERE id = $1 OR LOWER(roll_number) = LOWER($1)',
          [id]
        );
        if (stdRes.rows.length > 0) {
          const s = stdRes.rows[0];
          const isActive = s.account_status === 'active';
          await pool.query(
            `UPDATE users
             SET name = $1, email = $2, department_id = $3, is_active = $4, username = $5
             WHERE id = $6 OR LOWER(username) = LOWER($5)`,
            [s.full_name, s.email, s.department_id, isActive, s.roll_number, s.user_id || `acc-${s.roll_number.toLowerCase()}`]
          );
        }
      }

      await persistDatabaseToDisk();
      res.json({ message: 'Student updated successfully' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  delete: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { id } = req.params;
      await pool.query('DELETE FROM students WHERE id = $1 OR LOWER(roll_number) = LOWER($1)', [id]);
      await pool.query('DELETE FROM users WHERE id = $1 OR LOWER(username) = LOWER($1)', [id]);
      await persistDatabaseToDisk();
      res.json({ message: 'Student deleted successfully' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },
};
