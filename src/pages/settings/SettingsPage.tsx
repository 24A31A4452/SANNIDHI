import React, { useState, useEffect } from 'react';
import {
  Building2,
  Calendar,
  Sliders,
  Clock,
  Shield,
  Save,
  CheckCircle2,
  AlertCircle,
  User,
  Key,
  Plus,
  Trash2,
} from 'lucide-react';
import { SystemSettings, PeriodSetting } from '../../types/settings';
import { settingsApi } from '../../services/api/settingsApi';
import { authApi } from '../../services/api/authApi';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';

const DEFAULT_SETTINGS: SystemSettings = {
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
      term: 'Odd Semester',
      startDate: '2026-08-01',
      endDate: '2026-12-20',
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

export const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);
  const [activeTab, setActiveTab] = useState<'college' | 'attendance' | 'academic' | 'periods' | 'profile'>('college');
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Security & Password Form States
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    settingsApi
      .getSettings()
      .then((data) => {
        if (isMounted && data && data.college) {
          setSettings({
            college: { ...DEFAULT_SETTINGS.college, ...data.college },
            academicYears: data.academicYears && data.academicYears.length > 0 ? data.academicYears : DEFAULT_SETTINGS.academicYears,
            attendanceRules: { ...DEFAULT_SETTINGS.attendanceRules, ...data.attendanceRules },
            periods: data.periods && data.periods.length > 0 ? data.periods : DEFAULT_SETTINGS.periods,
          });
        }
      })
      .catch((err) => {
        console.warn('Could not load remote settings, using institutional defaults:', err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    setSaveError(null);
    try {
      await settingsApi.updateSettings(settings);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3500);
    } catch (err: any) {
      setSaveError(err.response?.data?.error || err.message || 'Failed to save settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (!newPassword || newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation password do not match.');
      return;
    }

    setIsChangingPassword(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordSuccess(false), 4000);
    } catch (err: any) {
      setPasswordError(err.response?.data?.error || err.message || 'Failed to update password.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleAddPeriod = () => {
    const nextNum = (settings.periods.length || 0) + 1;
    const newPeriod: PeriodSetting = {
      periodNumber: nextNum,
      name: `Period ${nextNum}`,
      startTime: '03:30 PM',
      endTime: '04:20 PM',
      isBreak: false,
    };
    setSettings({
      ...settings,
      periods: [...settings.periods, newPeriod],
    });
  };

  const handleRemovePeriod = (idx: number) => {
    const updated = settings.periods.filter((_, i) => i !== idx);
    setSettings({
      ...settings,
      periods: updated,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
            Institutional Settings & Parameters
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-0.5">
            Configure campus details, attendance calculation rules, timetables, and system defaults.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {savedSuccess && (
            <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
              <CheckCircle2 className="w-4 h-4" /> Settings updated
            </span>
          )}
          {saveError && (
            <span className="text-xs font-semibold text-rose-600 flex items-center gap-1 bg-rose-50 px-2.5 py-1 rounded-md border border-rose-200">
              <AlertCircle className="w-4 h-4" /> {saveError}
            </span>
          )}
          <Button
            variant="primary"
            size="sm"
            onClick={handleSave}
            isLoading={isSaving}
            leftIcon={<Save className="w-4 h-4" />}
          >
            Save All Changes
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-1">
        {[
          { id: 'college', label: 'College Information', icon: Building2 },
          { id: 'attendance', label: 'Attendance Calculation Rules', icon: Sliders },
          { id: 'academic', label: 'Academic Year & Terms', icon: Calendar },
          { id: 'periods', label: 'Period Timetable Schedule', icon: Clock },
          { id: 'profile', label: 'Security & Passwords', icon: User },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-lg transition whitespace-nowrap border-b-2 ${
                activeTab === tab.id
                  ? 'border-blue-600 text-blue-900 bg-blue-50/50'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab: College Information */}
      {activeTab === 'college' && (
        <Card title="College Master Information" subtitle="Official institution branding and accreditation parameters">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Institution Full Name</label>
              <input
                type="text"
                value={settings.college.collegeName}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    college: { ...settings.college, collegeName: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">College Code / AISHE Code</label>
              <input
                type="text"
                value={settings.college.collegeCode}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    college: { ...settings.college, collegeCode: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono uppercase text-slate-900"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Affiliation & Statutory Recognition</label>
              <input
                type="text"
                value={settings.college.affiliation}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    college: { ...settings.college, affiliation: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Campus Address</label>
              <input
                type="text"
                value={settings.college.address}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    college: { ...settings.college, address: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Official Contact Email</label>
              <input
                type="email"
                value={settings.college.email}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    college: { ...settings.college, email: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Campus Helpdesk Phone</label>
              <input
                type="text"
                value={settings.college.phone}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    college: { ...settings.college, phone: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Principal / Dean Name</label>
              <input
                type="text"
                value={settings.college.principalName}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    college: { ...settings.college, principalName: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 font-medium"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Institution Website</label>
              <input
                type="text"
                value={settings.college.website}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    college: { ...settings.college, website: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 font-mono"
              />
            </div>
          </div>
        </Card>
      )}

      {/* Tab: Attendance Calculation Rules */}
      {activeTab === 'attendance' && (
        <Card
          title="Centralized Attendance Calculation Rules"
          subtitle="Configure statutory percentage thresholds, daily scores, and weighting factors"
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  Configured Scoring System
                </h4>
                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">
                    Present Daily Multiplier (Formula factor per attended period)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={settings.attendanceRules.presentDeltaPercentage}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        attendanceRules: {
                          ...settings.attendanceRules,
                          presentDeltaPercentage: parseFloat(e.target.value) || 0.8,
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono font-bold text-emerald-700"
                  />
                  <p className="text-[11px] text-slate-400 mt-0.5">SANNIDHI  System rule: (Present / Conducted) × 0.8</p>
                </div>

                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">
                    Full-Day Absent Deduction (Points deducted once per absent day)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={settings.attendanceRules.absentDeltaPercentage}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        attendanceRules: {
                          ...settings.attendanceRules,
                          absentDeltaPercentage: parseFloat(e.target.value) || -2.5,
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono font-bold text-rose-700"
                  />
                  <p className="text-[11px] text-slate-400 mt-0.5">Deduct 2.5 percentage points once when absent for all periods</p>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  Statutory Compliance Thresholds
                </h4>
                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">
                    Minimum Attendance Requirement for Exam Hall Ticket (%)
                  </label>
                  <input
                    type="number"
                    value={settings.attendanceRules.minimumThresholdPercentage}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        attendanceRules: {
                          ...settings.attendanceRules,
                          minimumThresholdPercentage: parseFloat(e.target.value) || 75.0,
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono font-bold text-blue-900"
                  />
                  <p className="text-[11px] text-slate-400 mt-0.5">Statutory standard: 75.0%</p>
                </div>

                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">
                    Critical Shortage Warning Line (%)
                  </label>
                  <input
                    type="number"
                    value={settings.attendanceRules.shortageWarningThresholdPercentage}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        attendanceRules: {
                          ...settings.attendanceRules,
                          shortageWarningThresholdPercentage: parseFloat(e.target.value) || 65.0,
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono font-bold text-amber-700"
                  />
                  <p className="text-[11px] text-slate-400 mt-0.5">Warning alert standard: 65.0%</p>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.attendanceRules.crMarkingAllowed}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      attendanceRules: {
                        ...settings.attendanceRules,
                        crMarkingAllowed: e.target.checked,
                      },
                    })
                  }
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                />
                <span className="font-semibold text-slate-700">
                  Allow Class Representative (CR) roll call recording when explicitly authorized by Department Admin
                </span>
              </label>
            </div>
          </div>
        </Card>
      )}

      {/* Tab: Academic Year */}
      {activeTab === 'academic' && (
        <Card title="Academic Calendars & Semesters" subtitle="Active terms and semester cycles">
          <div className="space-y-3">
            {settings.academicYears.map((ay, idx) => (
              <div
                key={ay.id || idx}
                className="p-3.5 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-900 text-sm">{ay.yearLabel}</span>
                  <span className="text-slate-500 ml-2">({ay.term})</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {ay.startDate} to {ay.endDate}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {ay.isCurrent ? (
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      Active Session
                    </span>
                  ) : (
                    <span className="text-slate-400 text-xs">Archived</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Tab: Periods */}
      {activeTab === 'periods' && (
        <Card
          title="Timetable Period Specifications"
          subtitle="College bell timings and lecture intervals"
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={handleAddPeriod}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Add Period
            </Button>
          }
        >
          <div className="divide-y divide-slate-100 text-xs">
            {settings.periods.map((p, idx) => (
              <div key={idx} className="py-2.5 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-3">
                  <span className="w-8 font-mono font-bold text-slate-400">P{p.periodNumber}</span>
                  <input
                    type="text"
                    value={p.name}
                    onChange={(e) => {
                      const updated = [...settings.periods];
                      updated[idx].name = e.target.value;
                      setSettings({ ...settings, periods: updated });
                    }}
                    className={`font-semibold border border-transparent hover:border-slate-300 focus:border-blue-500 rounded px-1.5 py-0.5 ${
                      p.isBreak ? 'text-amber-700 bg-amber-50/50' : 'text-slate-800'
                    }`}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={p.startTime}
                    onChange={(e) => {
                      const updated = [...settings.periods];
                      updated[idx].startTime = e.target.value;
                      setSettings({ ...settings, periods: updated });
                    }}
                    className="w-24 text-center font-mono text-slate-700 border border-slate-200 rounded px-1 py-0.5 text-xs"
                  />
                  <span className="text-slate-400">-</span>
                  <input
                    type="text"
                    value={p.endTime}
                    onChange={(e) => {
                      const updated = [...settings.periods];
                      updated[idx].endTime = e.target.value;
                      setSettings({ ...settings, periods: updated });
                    }}
                    className="w-24 text-center font-mono text-slate-700 border border-slate-200 rounded px-1 py-0.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemovePeriod(idx)}
                    className="p-1 text-slate-400 hover:text-rose-600 transition"
                    title="Remove period"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Tab: Profile & Security */}
      {activeTab === 'profile' && (
        <Card title="Security & Personal Credentials" subtitle="Update portal credentials and master administrative password">
          <form onSubmit={handlePasswordUpdate} className="space-y-4 max-w-md text-xs">
            {passwordSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                Password updated successfully!
              </div>
            )}
            {passwordError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                {passwordError}
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Current Password</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Confirm New Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={isChangingPassword}
              leftIcon={<Key className="w-4 h-4" />}
            >
              Update Password
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
};
