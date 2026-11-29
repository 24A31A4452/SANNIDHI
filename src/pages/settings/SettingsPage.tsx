import React, { useState, useEffect } from 'react';
import {
  Building2,
  Calendar,
  Sliders,
  Clock,
  Shield,
  Save,
  CheckCircle2,
  User,
  Key,
} from 'lucide-react';
import { SystemSettings } from '../../types/settings';
import { settingsApi } from '../../services/api/settingsApi';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';

export const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [activeTab, setActiveTab] = useState<'college' | 'attendance' | 'academic' | 'periods' | 'profile'>('college');
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    settingsApi.getSettings().then(setSettings);
  }, []);

  const handleSave = async () => {
    if (!settings) return;
    setIsSaving(true);
    try {
      await settingsApi.updateSettings(settings);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  if (!settings) {
    return <div className="p-8 text-center text-xs text-slate-500">Loading settings...</div>;
  }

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
            <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" /> Settings updated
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
          { id: 'profile', label: 'User Profile & Security', icon: User },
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono uppercase"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
          </div>
        </Card>
      )}

      {/* Tab: Attendance Calculation Rules (Phase 11) */}
      {activeTab === 'attendance' && (
        <Card
          title="Centralized Attendance Calculation Rules (Phase 11)"
          subtitle="Configure statutory percentage thresholds and weighting factors"
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  Configured Project Weighting
                </h4>
                <div>
                  <label className="block text-slate-600 mb-1">
                    Present Bonus Point (Points added per present lecture)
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
                          presentDeltaPercentage: parseFloat(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono font-bold text-emerald-700"
                  />
                  <p className="text-[11px] text-slate-400 mt-0.5">Initial project rule: +0.8 points</p>
                </div>

                <div>
                  <label className="block text-slate-600 mb-1">
                    Absent Penalty (Points deducted per absent lecture)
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
                          absentDeltaPercentage: parseFloat(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono font-bold text-rose-700"
                  />
                  <p className="text-[11px] text-slate-400 mt-0.5">Initial project rule: -2.5 points</p>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  Statutory Compliance Thresholds
                </h4>
                <div>
                  <label className="block text-slate-600 mb-1">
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
                          minimumThresholdPercentage: parseFloat(e.target.value),
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono font-bold text-blue-900"
                  />
                  <p className="text-[11px] text-slate-400 mt-0.5">Statutory standard: 75.0%</p>
                </div>

                <div>
                  <label className="block text-slate-600 mb-1">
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
                          shortageWarningThresholdPercentage: parseFloat(e.target.value),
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
            {settings.academicYears.map((ay) => (
              <div
                key={ay.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-slate-900 text-sm">{ay.yearLabel}</span>
                  <span className="text-slate-400 ml-2">({ay.term})</span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {ay.startDate} to {ay.endDate}
                  </p>
                </div>
                {ay.isCurrent ? (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Active Session
                  </span>
                ) : (
                  <span className="text-slate-400 text-xs">Archived</span>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Tab: Periods */}
      {activeTab === 'periods' && (
        <Card title="Timetable Period Specifications" subtitle="College bell timings and lecture intervals">
          <div className="divide-y divide-slate-100 text-xs">
            {settings.periods.map((p) => (
              <div key={p.periodNumber} className="py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-8 font-mono font-bold text-slate-400">P{p.periodNumber}</span>
                  <span className={`font-semibold ${p.isBreak ? 'text-amber-700' : 'text-slate-800'}`}>
                    {p.name}
                  </span>
                </div>
                <span className="font-mono text-slate-600">
                  {p.startTime} - {p.endTime}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Tab: Profile */}
      {activeTab === 'profile' && (
        <Card title="Security & Personal Credentials" subtitle="Update portal credentials and security settings">
          <div className="space-y-4 max-w-md text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Current Password</label>
              <input
                type="password"
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">New Password</label>
              <input
                type="password"
                placeholder="Minimum 8 characters with letters & numbers"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Confirm New Password</label>
              <input
                type="password"
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <Button variant="secondary" size="sm">
              Update Password
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
};
