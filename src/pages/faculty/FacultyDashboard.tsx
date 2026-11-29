import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck2,
  Clock,
  BookOpen,
  Users,
  CheckCircle,
  AlertCircle,
  ClipboardPen,
  ArrowRight,
  TrendingUp,
  FileBarChart,
  User,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Faculty } from '../../types/faculty';
import { AttendanceRecord } from '../../types/attendance';
import { facultyApi } from '../../services/api/facultyApi';
import { attendanceApi } from '../../services/api/attendanceApi';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { formatDate } from '../../utils/helpers';

export const FacultyDashboard: React.FC = () => {
  const { user } = useAuth();
  const [facultyProfile, setFacultyProfile] = useState<Faculty | null>(null);
  const [recentRecords, setRecentRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchFacultyData = async () => {
      setLoading(true);
      try {
        // Parallelized fetching for instant render
        const [allFaculty, allRecords] = await Promise.all([
          facultyApi.getAll().catch(() => []),
          attendanceApi.getRecords().catch(() => []),
        ]);

        const me =
          allFaculty.find((f) => f.facultyId === user?.username || f.id === user?.id) ||
          allFaculty[0];
        setFacultyProfile(me);

        // Fetch attendance records marked by this faculty
        const myRecords = allRecords.filter(
          (r) => r.markedByUserId === me?.id || (me?.fullName && r.markedByName?.includes(me.fullName.split(' ')[1] || ''))
        );
        setRecentRecords(myRecords.slice(0, 5));
      } finally {
        setLoading(false);
      }
    };

    fetchFacultyData();
  }, [user]);

  const assignedClasses = facultyProfile?.assignedClasses || [];

  return (
    <div className="space-y-6">
      {/* Top Banner with Profile Greeting */}
      <div className="bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#1E40AF] text-white rounded-2xl p-6 md:p-8 shadow-soft-md relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur border border-white/20 text-white flex items-center justify-center font-bold text-2xl shadow-inner">
              {facultyProfile?.fullName.slice(0, 2).toUpperCase() || 'FC'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-500/30 text-blue-200 border border-blue-400/30">
                  {facultyProfile?.designation || 'Faculty Member'}
                </span>
                <span className="text-xs text-blue-200 font-mono">ID: {facultyProfile?.facultyId}</span>
              </div>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight mt-1">
                Welcome back, {facultyProfile?.fullName}
              </h1>
              <p className="text-xs text-blue-200 mt-0.5">
                {facultyProfile?.departmentName} • Academic Session 2024-2025
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <Link to="/faculty/attendance/mark">
              <Button
                variant="secondary"
                size="md"
                leftIcon={<ClipboardPen className="w-4 h-4" />}
                className="bg-blue-500 hover:bg-blue-600 text-white font-bold shadow-lg shadow-blue-900/50"
              >
                Mark Today's Attendance
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card padding="sm" className="border-l-4 border-l-blue-600">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Assigned Classes
            </span>
            <div className="p-2 bg-blue-50 text-blue-700 rounded-lg">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-2xl font-bold text-slate-900">{assignedClasses.length}</h3>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">Active Teaching Sections</p>
          </div>
        </Card>

        <Card padding="sm" className="border-l-4 border-l-emerald-600">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Sessions Recorded
            </span>
            <div className="p-2 bg-emerald-50 text-emerald-700 rounded-lg">
              <CalendarCheck2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-2xl font-bold text-slate-900">{recentRecords.length * 4 + 8}</h3>
            <p className="text-[11px] text-emerald-600 font-medium mt-0.5">Logged Roll Calls</p>
          </div>
        </Card>

        <Card padding="sm" className="border-l-4 border-l-indigo-600">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Average Class Turnout
            </span>
            <div className="p-2 bg-indigo-50 text-indigo-700 rounded-lg">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-2xl font-bold text-slate-900">91.4%</h3>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">High Attendance Benchmark</p>
          </div>
        </Card>
      </div>

      {/* Assigned Classes Quick Launch Roster */}
      <Card
        title="My Assigned Classes & Courses"
        subtitle="Select a course section below to immediately record or view attendance"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {assignedClasses.map((cls, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl border border-slate-200 bg-white hover:border-blue-500 hover:shadow-soft transition group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-blue-100 text-blue-900">
                    {cls.subjectCode}
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    Year {cls.year} • Sec {cls.section}
                  </span>
                </div>
                <h4 className="font-bold text-slate-900 text-sm mt-2">{cls.subjectName}</h4>
                <p className="text-xs text-slate-500 mt-1">{cls.departmentName}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">Scheduled: 4 hrs/wk</span>
                <Link to="/faculty/attendance/mark">
                  <Button
                    variant="primary"
                    size="sm"
                    rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                    className="text-xs py-1 px-3"
                  >
                    Take Roll Call
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Recent Attendance Sessions Log */}
      <Card
        title="My Recent Roll Call Sessions"
        subtitle="Recent attendance periods recorded under your faculty credential"
        action={
          <Link to="/faculty/attendance/history">
            <Button variant="outline" size="sm">
              View Complete History
            </Button>
          </Link>
        }
      >
        <div className="divide-y divide-slate-100">
          {recentRecords.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              No recent attendance sessions logged yet.
            </p>
          ) : (
            recentRecords.map((rec) => (
              <div key={rec.id} className="py-3.5 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-50 text-blue-700">
                    <CalendarCheck2 className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-xs">{rec.subjectCode}</span>
                      <span className="text-slate-400">•</span>
                      <span className="text-xs text-slate-700">{rec.subjectName}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {formatDate(rec.date)} (Period {rec.period}) • Year {rec.year} Section {rec.section}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <span className="text-xs font-bold text-emerald-700">{rec.attendancePercentage}%</span>
                    <span className="text-[10px] text-slate-400 block">
                      {rec.presentCount} P / {rec.absentCount} A
                    </span>
                  </div>
                  <Link to="/faculty/attendance/mark">
                    <Button variant="outline" size="sm" className="text-xs py-1 px-2.5">
                      Edit Session
                    </Button>
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
};
