import { Request, Response } from 'express';
import { getPool, persistDatabaseToDisk } from '../config/db';

const DEFAULT_SETTINGS = {
  college: {
    collegeName: 'Pragati Engineering College (Autonomous)',
    collegeCode: 'PEC-1304',
    affiliation: 'Approved by AICTE, Permanently Affiliated to JNTUK, NAAC Grade A+',
    address: '1-378, ADB Road, Surampalem, Near Peddapuram, Kakinada District, Andhra Pradesh - 533437',
    email: 'principal@pragati.ac.in',
    phone: '+91 8852 252233',
    website: 'https://pragati.ac.in',
    principalName: 'Dr. K. Satyanarayana',
  },
  academicYears: [
    {
      id: 'ay-26-27',
      yearLabel: '2026-2027',
      isCurrent: true,
      term: 'Even Semester',
      startDate: '2026-12-21',
      endDate: '2027-05-15',
    },
  ],
  attendanceRules: {
    minimumThresholdPercentage: 75.0,
    shortageWarningThresholdPercentage: 65.0,
    calculationMode: 'standard_period_percentage',
    allowLateMarkingDays: 2,
    crMarkingAllowed: true,
  },
  periods: [
    { periodNumber: 1, name: 'Period 1', startTime: '09:30 AM', endTime: '10:20 AM', isBreak: false },
    { periodNumber: 2, name: 'Period 2', startTime: '10:20 AM', endTime: '11:10 AM', isBreak: false },
    { periodNumber: 3, name: 'Tea Break', startTime: '11:10 AM', endTime: '11:20 AM', isBreak: true },
    { periodNumber: 4, name: 'Period 3', startTime: '11:20 AM', endTime: '12:10 PM', isBreak: false },
    { periodNumber: 5, name: 'Period 4', startTime: '12:10 PM', endTime: '01:00 PM', isBreak: false },
    { periodNumber: 6, name: 'Lunch Break', startTime: '01:00 PM', endTime: '01:50 PM', isBreak: true },
    { periodNumber: 7, name: 'Period 5', startTime: '01:50 PM', endTime: '02:40 PM', isBreak: false },
    { periodNumber: 8, name: 'Period 6', startTime: '02:40 PM', endTime: '03:30 PM', isBreak: false },
  ],
};

export const settingsController = {
  getSettings: async (_req: Request, res: Response): Promise<void> => {
    try {
      const pool = getPool();
      const result = await pool.query("SELECT value FROM settings WHERE key = 'system_settings'");
      if (result.rows.length === 0) {
        await pool.query(
          "INSERT INTO settings (key, value) VALUES ('system_settings', $1) ON CONFLICT (key) DO NOTHING",
          [JSON.stringify(DEFAULT_SETTINGS)]
        );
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

      await persistDatabaseToDisk();
      res.json(updates);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  },
};
