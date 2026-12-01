import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { getPool, persistDatabaseToDisk } from '../config/db';

export const accountController = {
  getAll: async (_req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const result = await pool.query('SELECT * FROM users ORDER BY created_at DESC');
      const mapped = result.rows.map((r: any) => ({
        id: r.id,
        username: r.username,
        name: r.name,
        email: r.email,
        role: r.role,
        status: r.is_active ? 'active' : 'inactive',
        isFirstLogin: r.is_first_login,
        mustChangePassword: r.must_change_password,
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
      const id = `acc-${Date.now()}`;
      const defaultPassword = d.role === 'student' ? 'pragati2026' : (d.temporaryPassword || 'password123');
      const hashedPassword = bcrypt.hashSync(defaultPassword, 10);

      await pool.query(
        `INSERT INTO users (id, username, password_hash, role, name, email, is_active, is_first_login, must_change_password)
         VALUES ($1, $2, $3, $4, $5, $6, true, true, true)`,
        [id, d.username.toLowerCase(), hashedPassword, d.role, d.name, d.email]
      );

      await persistDatabaseToDisk();
      res.status(201).json({ id, ...d, status: 'active', isFirstLogin: true, mustChangePassword: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  updateStatus: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { id } = req.params;
      const { status } = req.body;
      const isActive = status === 'active';

      await pool.query(
        'UPDATE users SET is_active = $1 WHERE id = $2 OR LOWER(username) = LOWER($2) OR id = $3',
        [isActive, id, `acc-${id.toLowerCase()}`]
      );
      await persistDatabaseToDisk();
      res.json({ message: 'Account status updated' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },

  resetPassword: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const { id } = req.params;

      // Find user role to determine default password
      const userRes = await pool.query(
        'SELECT id, role, username FROM users WHERE id = $1 OR LOWER(username) = LOWER($1) OR id = $2',
        [id, `acc-${id.toLowerCase()}`]
      );
      if (userRes.rows.length === 0) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      const targetUser = userRes.rows[0];
      const role = targetUser.role;
      const defaultPassword = role === 'student' ? 'pragati2026' : role === 'faculty' ? 'DS@PRAG' : 'PEC@1234!';
      const hashedPassword = bcrypt.hashSync(defaultPassword, 10);

      // Reset password and reset first-login status to TRUE
      await pool.query(
        'UPDATE users SET password_hash = $1, is_first_login = true, must_change_password = true WHERE id = $2',
        [hashedPassword, targetUser.id]
      );
      await persistDatabaseToDisk();

      res.json({
        message: `Password successfully reset to default (${defaultPassword}). Mandatory first-time password setup enabled.`,
        isFirstLogin: true,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },
};
