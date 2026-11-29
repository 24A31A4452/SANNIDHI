import { Request, Response } from 'express';
import { getPool } from '../config/db';

const DEFAULT_SETTINGS = {
  college: {
    collegeName: 'National Institute of Engineering & Technology',
    collegeCode: 'NIET-5001',
    affiliation: 'Autonomous Institution, Affiliated to State University & AICTE',
    address: 'Academic Enclave, Campus Road, Bengaluru, Karnataka - 560064',
    email: 'info@SANNIDHI -institution.edu',
    phone: '+91 80 2345 6789',
    website: 'https://SANNIDHI -institution.edu',
    principalName: 'Dr. S. K. Narayan, Ph.D.',
  },
  academicYears: [
    {
      id: 'ay-24-25',
      yearLabel: '2024-2025',
      isCurrent: true,
      term: 'Odd Semester',
      startDate: '2024-08-01',
      endDate: '2024-12-20',
    },
  ],
  attendanceRules: {
    minimumThresholdPercentage: 75.0,
    shortageWarningThresholdPercentage: 65.0,
    presentDeltaPercentage: 0.8,
    absentDeltaPercentage: -2.5,
    calculationMode: 'percentage_weighted',
    allowLateMarkingDays: 2,
    crMarkingAllowed: true,
  },
  periods: [
    { periodNumber: 1, name: 'Period 1', startTime: '09:00 AM', endTime: '09:50 AM', isBreak: false },
    { periodNumber: 2, name: 'Period 2', startTime: '09:55 AM', endTime: '10:45 AM', isBreak: false },
    { periodNumber: 3, name: 'Tea Break', startTime: '10:45 AM', endTime: '11:00 AM', isBreak: true },
    { periodNumber: 4, name: 'Period 3', startTime: '11:00 AM', endTime: '11:50 AM', isBreak: false },
    { periodNumber: 5, name: 'Period 4', startTime: '11:55 AM', endTime: '12:45 PM', isBreak: false },
    { periodNumber: 6, name: 'Lunch Break', startTime: '12:45 PM', endTime: '01:30 PM', isBreak: true },
    { periodNumber: 7, name: 'Period 5', startTime: '01:30 PM', endTime: '02:20 PM', isBreak: false },
  ],
};

export const settingsController = {
  getSettings: async (_req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const result = await pool.query("SELECT value FROM settings WHERE key = 'system_settings'");
      if (result.rows.length === 0) {
        res.json(DEFAULT_SETTINGS);
        return;
      }
      res.json(JSON.parse(result.rows[0].value));
    } catch (err: any) {
      res.json(DEFAULT_SETTINGS);
    }
  },

  updateSettings: async (req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const updates = req.body;
      const jsonStr = JSON.stringify(updates);

      await pool.query(
        `INSERT INTO settings (key, value) VALUES ('system_settings', $1)
         ON CONFLICT (key) DO UPDATE SET value = $1`,
        [jsonStr]
      );

      res.json(updates);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },
};
