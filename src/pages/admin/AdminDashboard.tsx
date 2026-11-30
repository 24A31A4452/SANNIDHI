import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  TrendingUp,
  RefreshCw,
  Calendar,
  ArrowRight,
  AlertTriangle,
  CalendarCheck,
  FileBarChart2,
  BookOpen,
  Sliders,
  Building2,
  ShieldAlert,
  ChevronRight,
  Filter,
  GraduationCap,
  Sparkles,
  UserCheck,
  Trash2,
  CalendarDays,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useAuth } from '../../contexts/AuthContext';
import { dashboardApi, DashboardFilterParams } from '../../services/api/dashboardApi';
import { attendanceApi } from '../../services/api/attendanceApi';
import { DashboardResponse } from '../../types/dashboard';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { formatNumber, formatDate } from '../../utils/helpers';

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Active Filters
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>('2026-11-30');
  const [viewMode, setViewMode] = useState<'day' | 'semester'>('day');
  const [timeframe, setTimeframe] = useState<'today' | 'week' | 'month' | 'semester' | 'custom'>('week');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [showCustomDates, setShowCustomDates] = useState<boolean>(false);

  // Reset Clean Slate State
  const [showResetModal, setShowResetModal] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [resetSuccessMsg, setResetSuccessMsg] = useState<string | null>(null);

  // Live Data State
  const [dashboardData, setDashboardData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [apiError, setApiError] = useState<string | null>(null);

  // Dynamic greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  // Fetch Live Statistics from PostgreSQL Backend
  const fetchDashboardStats = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setRefreshing(true);
      }
      try {
        setApiError(null);
        const params: DashboardFilterParams = {
          departmentId: selectedDept !== 'all' ? selectedDept : undefined,
          timeframe,
          date: selectedDate,
          viewMode,
          startDate: timeframe === 'custom' && customStartDate ? customStartDate : undefined,
          endDate: timeframe === 'custom' && customEndDate ? customEndDate : undefined,
        };

        const data = await dashboardApi.getStats(params);
        if (data) {
          setDashboardData(data);
          setLastUpdated(new Date());
        }
      } catch (err: any) {
        console.warn('Failed to load dashboard statistics:', err);
        setApiError(err.message || 'Unable to connect to database. Please check server status.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedDept, timeframe, selectedDate, viewMode, customStartDate, customEndDate]
  );

  const handleResetAttendance = async () => {
    try {
      setIsResetting(true);
      await attendanceApi.resetAllAttendance();
      setShowResetModal(false);
      setResetSuccessMsg('All semester attendance records have been reset to 0.0% clean slate.');
      await fetchDashboardStats(true);
      setTimeout(() => setResetSuccessMsg(null), 6000);
    } catch (err: any) {
      alert('Failed to reset attendance: ' + err.message);
    } finally {
      setIsResetting(false);
    }
  };

  // Initial fetch and on filter changes
  useEffect(() => {
    fetchDashboardStats();
  }, [fetchDashboardStats]);

  // Sensible automatic polling every 30 seconds for live data sync (Requirement 11)
  useEffect(() => {
    const pollTimer = setInterval(() => {
      fetchDashboardStats(false);
    }, 30000);
    return () => clearInterval(pollTimer);
  }, [fetchDashboardStats]);

  // Formatted last updated time string
  const formattedUpdatedTime = new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(lastUpdated);

  const summary = dashboardData?.summary || {
    totalStudents: 72,
    activeStudents: 72,
    totalConductedPeriods: 0,
    presentRecords: 0,
    absentRecords: 0,
    overallAttendancePct: 0.0,
    eligibilityStatus: 'Shortage' as const,
    minThreshold: 75.0,
    totalDepartments: 2,
  };

  const academicContext = dashboardData?.academicContext || {
    academicYear: '2026-2027',
    semester: 'Even Semester',
    currentDateFormatted: new Intl.DateTimeFormat('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date()),
    departments: [
      { id: 'all', name: 'All Departments', code: 'ALL' },
      { id: 'dept-cse-ds', name: 'CSE - Data Science', code: 'CSE(DS)' },
      { id: 'dept-cse', name: 'Computer Science', code: 'CSE' },
    ],
  };

  const trendData = dashboardData?.trend || [];
  const departmentStats = dashboardData?.departmentStats || [];
  const recentActivities = dashboardData?.recentActivities || [];
  const attendanceAlerts = dashboardData?.attendanceAlerts || [];
  const totalShortageCount = dashboardData?.totalShortageCount || 0;

  return (
    <div className="space-y-6 pb-12">
      {/* ---------------- 1. COMPACT WELCOME SECTION (Requirement 4) ---------------- */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 md:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl md:text-2xl font-extrabold text-[#142B4A] tracking-tight">
                {getGreeting()},{' '}
                {user?.name ? user.name.split(' ')[0] : 'Admin'}!
              </h1>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                Live Overview
              </span>
            </div>
            <p className="text-xs md:text-sm text-slate-500 mt-1 font-medium">
              Welcome back to SANNIDHI. Here's your campus attendance overview.
            </p>

            {/* Academic Context Badges */}
            <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-semibold">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                <span>{academicContext.currentDateFormatted}</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-medium">
                <span className="text-slate-400 font-normal">AY:</span>
                <strong className="text-slate-900">{academicContext.academicYear}</strong>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-medium">
                <span className="text-slate-400 font-normal">Term:</span>
                <strong className="text-slate-900">{academicContext.semester}</strong>
              </div>
            </div>
          </div>

          {/* Department Filter & Live Sync Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center flex-wrap gap-2.5 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
            {/* View Mode Toggle: Day-Wise vs Semester */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setViewMode('day')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  viewMode === 'day'
                    ? 'bg-white text-blue-900 font-bold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Day-Wise ({selectedDate.slice(8)})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('semester')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  viewMode === 'semester'
                    ? 'bg-white text-blue-900 font-bold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semester Total
              </button>
            </div>

            {/* Date Selector (for Day-Wise mode) */}
            {viewMode === 'day' && (
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-800 shadow-sm">
                <CalendarDays className="w-4 h-4 text-blue-600" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="bg-transparent font-bold text-slate-900 focus:outline-none cursor-pointer text-xs"
                />
              </div>
            )}

            {/* Department Filter Dropdown */}
            <div className="flex items-center gap-1.5">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition shadow-inner-sm"
              >
                {academicContext.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} {d.code !== 'ALL' ? `(${d.code})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Live Refresh Button & Timestamp */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fetchDashboardStats(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 active:bg-slate-100 transition shadow-sm disabled:opacity-50"
                title="Synchronize live attendance data from database"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-blue-600 ${refreshing ? 'animate-spin' : ''}`} />
                <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
              </button>

              {/* Clean Slate Reset to 0% Button */}
              <button
                type="button"
                onClick={() => setShowResetModal(true)}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition shadow-sm"
                title="Reset all semester attendances to 0.0% clean initial slate"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span>Reset to 0%</span>
              </button>
            </div>
          </div>
        </div>

        {/* Reset Success Message */}
        {resetSuccessMsg && (
          <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-800 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{resetSuccessMsg}</span>
          </div>
        )}

        {/* API Error Notification */}
        {apiError && (
          <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between text-xs text-rose-800 animate-fadeIn">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{apiError}</span>
            </div>
            <button
              onClick={() => fetchDashboardStats(true)}
              className="font-bold underline text-rose-700 hover:text-rose-900"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {/* ---------------- 2. MAIN 5 STATISTICS CARDS ---------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Card 1: Total Students */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Students</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-[#142B4A] tracking-tight">
              {formatNumber(summary.totalStudents)}
            </div>
            <p className="text-[11px] font-medium text-slate-400 mt-1 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <span>{formatNumber(summary.activeStudents)} active enrolled</span>
            </p>
          </div>
        </div>

        {/* Card 2: Conducted Periods */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {viewMode === 'day' ? 'Day Conducted Periods' : 'Conducted Periods'}
            </span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-[#142B4A] tracking-tight">
              {summary.totalConductedPeriods}
            </div>
            <p className="text-[11px] font-medium text-slate-400 mt-1">
              {viewMode === 'day' ? `Sessions for ${selectedDate}` : 'Verified sessions submitted'}
            </p>
          </div>
        </div>

        {/* Card 3: Present Records */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {viewMode === 'day' ? 'Day Present Records' : 'Present Records'}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-emerald-600 tracking-tight">
              {formatNumber(summary.presentRecords)}
            </div>
            <p className="text-[11px] font-medium text-slate-400 mt-1">
              {viewMode === 'day' ? `Day presents on ${selectedDate}` : 'Student-period presents'}
            </p>
          </div>
        </div>

        {/* Card 4: Absent Records */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {viewMode === 'day' ? 'Day Absent Records' : 'Absent Records'}
            </span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-rose-600 tracking-tight">
              {formatNumber(summary.absentRecords)}
            </div>
            <p className="text-[11px] font-medium text-slate-400 mt-1">
              {viewMode === 'day' ? `Day absences on ${selectedDate}` : 'Student-period absences'}
            </p>
          </div>
        </div>

        {/* Card 5: Overall Attendance */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              {viewMode === 'day' ? 'Day Attendance Rate' : 'Overall Attendance'}
            </span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                summary.totalConductedPeriods === 0
                  ? 'bg-slate-100 text-slate-600 border-slate-200'
                  : summary.overallAttendancePct >= summary.minThreshold
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              {summary.totalConductedPeriods === 0
                ? 'Not Started'
                : summary.overallAttendancePct >= summary.minThreshold
                ? 'Eligible'
                : 'Shortage'}
            </span>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-black text-[#142B4A] tracking-tight">
              {summary.overallAttendancePct}%
            </div>
            <p className="text-[11px] font-medium text-slate-400 mt-1">
              {viewMode === 'day' ? `Rate for ${selectedDate}` : `Threshold: ≥ ${summary.minThreshold}%`}
            </p>
          </div>
        </div>
      </div>

      {/* ---------------- 3. ATTENDANCE TREND CHART (Requirement 6) ---------------- */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 md:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              <h2 className="text-base font-bold text-[#142B4A]">Attendance Analytics Trend</h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live attendance turnout based on verified PostgreSQL period records
            </p>
          </div>

          {/* Timeframe Filters (Today, This Week, This Month, This Semester, Custom) */}
          <div className="flex flex-wrap items-center bg-slate-100/80 p-1 rounded-xl text-xs font-semibold text-slate-600 gap-1 self-start sm:self-auto">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: 'week', label: 'This Week' },
                { id: 'month', label: 'This Month' },
                { id: 'semester', label: 'This Semester' },
                { id: 'custom', label: 'Custom' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTimeframe(t.id);
                  if (t.id === 'custom') {
                    setShowCustomDates(true);
                  } else {
                    setShowCustomDates(false);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg transition ${
                  timeframe === t.id
                    ? 'bg-[#2563EB] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Date Inputs if selected */}
        {showCustomDates && (
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200 mb-4 text-xs animate-fadeIn">
            <span className="font-semibold text-slate-700">From:</span>
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="border border-slate-200 rounded-lg px-2.5 py-1 text-slate-800 bg-white"
            />
            <span className="font-semibold text-slate-700">To:</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="border border-slate-200 rounded-lg px-2.5 py-1 text-slate-800 bg-white"
            />
            <Button
              size="sm"
              variant="primary"
              onClick={() => fetchDashboardStats(true)}
              disabled={!customStartDate || !customEndDate}
            >
              Apply Filter
            </Button>
          </div>
        )}

        {/* Real-time Trend Area Chart */}
        <div className="h-64 w-full">
          {trendData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="attendanceGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tickFormatter={(val) => `${val}%`}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />
                <Tooltip
                  formatter={(val: any, name: any) => [`${val}%`, 'Turnout']}
                  labelFormatter={(lbl: any) => `Date / Period: ${lbl}`}
                  contentStyle={{
                    backgroundColor: '#142B4A',
                    borderRadius: '0.75rem',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px',
                    padding: '8px 12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="attendancePct"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#attendanceGradient)"
                  dot={{ r: 4, fill: '#2563EB', stroke: '#fff', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#1E40AF' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs">
              <Clock className="w-6 h-6 mb-1 text-slate-300" />
              <span>No attendance sessions conducted in this timeframe yet.</span>
            </div>
          )}
        </div>
      </div>

      {/* ---------------- 4. DEPARTMENT-WISE ATTENDANCE (Requirement 7) ---------------- */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 md:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600" />
              <h2 className="text-base font-bold text-[#142B4A]">Department-wise Attendance Comparison</h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live turnout and enrollment metrics dynamically across all academic departments
            </p>
          </div>
          <Link
            to="/admin/departments"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 self-start sm:self-auto"
          >
            <span>Manage Departments</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Department Comparison Table & Progress Bars */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-600 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Total Students</th>
                <th className="py-3 px-4">Conducted Periods</th>
                <th className="py-3 px-4 text-emerald-700">Present Records</th>
                <th className="py-3 px-4 text-rose-700">Absent Records</th>
                <th className="py-3 px-4">Attendance %</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {departmentStats.map((dept) => (
                <tr key={dept.id} className="hover:bg-slate-50/60 transition">
                  <td className="py-3 px-4 font-bold text-slate-900">{dept.name}</td>
                  <td className="py-3 px-4 font-mono font-semibold text-blue-700">{dept.code}</td>
                  <td className="py-3 px-4 text-slate-700 font-semibold">{dept.totalStudents}</td>
                  <td className="py-3 px-4 text-slate-700">{dept.conductedPeriods}</td>
                  <td className="py-3 px-4 font-bold text-emerald-600">{dept.presentRecords}</td>
                  <td className="py-3 px-4 font-bold text-rose-600">{dept.absentRecords}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(100, dept.attendancePct)}%`,
                            backgroundColor: dept.attendancePct >= summary.minThreshold ? '#10B981' : '#F43F5E',
                          }}
                        />
                      </div>
                      <span className="font-extrabold text-slate-900">{dept.attendancePct}%</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <span
                      className={`font-bold text-[10px] px-2.5 py-0.5 rounded-full border inline-block ${
                        dept.status === 'Eligible'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {dept.status}
                    </span>
                  </td>
                </tr>
              ))}
              {departmentStats.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-slate-400">
                    No departments registered in database.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------- 5. TWO-COLUMN ROW: RECENT ACTIVITY & ATTENDANCE ALERTS ---------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Recent Attendance Activity (Requirement 8) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 md:p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-[#142B4A] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-600" />
                  Recent Attendance Activity
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Latest sessions submitted by faculty instructors
                </p>
              </div>
              <Link
                to="/admin/reports"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-0.5"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* List of Recent Submitted Sessions */}
            <div className="space-y-3">
              {recentActivities.map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-xl bg-slate-50/70 border border-slate-100 hover:bg-blue-50/30 transition flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-100/80 text-blue-700 font-bold flex items-center justify-center shrink-0 text-[11px]">
                      {act.period === 0 ? 'FD' : `P${act.period}`}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="text-slate-900 font-bold">{act.subjectCode}</strong>
                        <span className="text-slate-400">•</span>
                        <span className="text-slate-600 font-medium">{act.subjectName}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Faculty: <span className="font-semibold text-slate-700">{act.facultyName}</span> •{' '}
                        <span>Year {act.year} - Sec {act.section}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 pl-11 sm:pl-0">
                    <div className="text-right">
                      <div className="font-extrabold text-slate-900">{act.attendancePct}% Turnout</div>
                      <span className="text-[10px] text-slate-400">
                        {act.presentCount}P / {act.absentCount}A ({act.totalStudents} total)
                      </span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                      {act.timestamp}
                    </span>
                  </div>
                </div>
              ))}

              {recentActivities.length === 0 && (
                <div className="py-8 flex flex-col items-center justify-center text-center text-slate-400 text-xs">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-2" />
                  <strong className="text-slate-800 text-sm">Clean Slate Ready</strong>
                  <p className="text-slate-500 mt-0.5 max-w-xs">
                    No attendance sessions recorded yet. Active sessions will populate here in real time.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Students Requiring Attention ("Attendance Alerts" - Requirement 9) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 md:p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-[#142B4A] flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  Attendance Alerts
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Students below statutory minimum {summary.minThreshold}% requirement
                </p>
              </div>
              <Link
                to="/admin/reports"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-0.5"
              >
                <span>View All ({totalShortageCount})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* List of Shortage Students */}
            <div className="space-y-3">
              {attendanceAlerts.map((std) => (
                <div
                  key={std.id}
                  className="p-3 rounded-xl bg-rose-50/40 border border-rose-100 hover:bg-rose-50/80 transition flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-blue-700">{std.rollNumber}</span>
                      <span className="text-slate-400">•</span>
                      <strong className="text-slate-900">{std.studentName}</strong>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {std.department} • Yr {std.year} Sec {std.section}
                    </p>
                  </div>

                  <div className="text-right">
                    <span
                      className={`font-mono font-extrabold text-xs px-2 py-0.5 rounded-full inline-block ${
                        std.status === 'Critical Shortage'
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {std.attendancePct}%
                    </span>
                    <p className="text-[10px] font-semibold text-rose-600 mt-0.5">
                      -{std.shortagePct}% shortage
                    </p>
                  </div>
                </div>
              ))}

              {attendanceAlerts.length === 0 && (
                <div className="py-8 flex flex-col items-center justify-center text-center text-slate-400 text-xs">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-2" />
                  <strong className="text-slate-800 text-sm">All Students in Good Standing</strong>
                  <p className="text-slate-500 mt-0.5 max-w-xs">
                    No students currently below the {summary.minThreshold}% attendance requirement.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ---------------- 6. DAY-WISE ATTENDANCE REGISTER ---------------- */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 md:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 pb-2 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-blue-600" />
              <h2 className="text-base font-bold text-[#142B4A]">Day-Wise Attendance Register</h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Daily presents, absents, conducted sessions, and percentage turnout for each college date
            </p>
          </div>
          <Link
            to="/admin/reports"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 self-start sm:self-auto"
          >
            <span>Full Daily Reports & Roll Sheets</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-600 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Conducted Periods</th>
                <th className="py-3 px-4 text-emerald-700">Present Records</th>
                <th className="py-3 px-4 text-rose-700">Absent Records</th>
                <th className="py-3 px-4">Day Attendance %</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(dashboardData?.dayWiseBreakdown || []).map((day) => (
                <tr key={day.date} className="hover:bg-slate-50/60 transition">
                  <td className="py-3 px-4 font-bold text-slate-900">
                    <div>{formatDate(day.date)}</div>
                    <span className="text-[10px] font-mono text-slate-400">{day.date}</span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-700">
                    {day.conductedPeriods} sessions
                  </td>
                  <td className="py-3 px-4 font-bold text-emerald-600">
                    {formatNumber(day.presentRecords)}
                  </td>
                  <td className="py-3 px-4 font-bold text-rose-600">
                    {formatNumber(day.absentRecords)}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-20 bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(100, day.attendancePct)}%`,
                            backgroundColor: day.attendancePct >= summary.minThreshold ? '#10B981' : '#F43F5E',
                          }}
                        />
                      </div>
                      <span className="font-extrabold text-slate-900">{day.attendancePct}%</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(day.date);
                        setViewMode('day');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition inline-flex items-center gap-1"
                    >
                      <span>Show on Dashboard</span>
                    </button>
                  </td>
                </tr>
              ))}
              {(!dashboardData?.dayWiseBreakdown || dashboardData.dayWiseBreakdown.length === 0) && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    <Clock className="w-6 h-6 mx-auto mb-1 text-slate-300" />
                    <strong>Initial Clean Slate (0.0%)</strong>
                    <p className="text-[11px] mt-0.5">All attendances are zero for this semester. Attendance will start counting once roll calls are submitted.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------- 7. QUICK ACTIONS ---------------- */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 md:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-[#142B4A] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              Administrative Quick Actions
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Direct access to institutional management workflows
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* Action 1: Mark Attendance */}
          <Link
            to="/admin/attendance/mark"
            className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-blue-50/60 hover:border-blue-200 transition text-center flex flex-col items-center justify-center group"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-2 group-hover:scale-105 transition">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 group-hover:text-blue-700 transition">
              Mark Attendance
            </span>
            <span className="text-[10px] text-slate-400 mt-0.5">Session recording</span>
          </Link>

          {/* Action 2: Manage Students */}
          <Link
            to="/admin/students"
            className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-purple-50/60 hover:border-purple-200 transition text-center flex flex-col items-center justify-center group"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center mb-2 group-hover:scale-105 transition">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 group-hover:text-purple-700 transition">
              Manage Students
            </span>
            <span className="text-[10px] text-slate-400 mt-0.5">Enrollment & roster</span>
          </Link>

          {/* Action 3: Manage Faculty */}
          <Link
            to="/admin/faculty"
            className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-emerald-50/60 hover:border-emerald-200 transition text-center flex flex-col items-center justify-center group"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-2 group-hover:scale-105 transition">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 group-hover:text-emerald-700 transition">
              Manage Faculty
            </span>
            <span className="text-[10px] text-slate-400 mt-0.5">Instructors & staff</span>
          </Link>

          {/* Action 4: View Attendance Reports */}
          <Link
            to="/admin/reports"
            className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-sky-50/60 hover:border-sky-200 transition text-center flex flex-col items-center justify-center group"
          >
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center mb-2 group-hover:scale-105 transition">
              <FileBarChart2 className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 group-hover:text-sky-700 transition">
              Attendance Reports
            </span>
            <span className="text-[10px] text-slate-400 mt-0.5">PDF & Excel exports</span>
          </Link>

          {/* Action 5: Manage Subjects */}
          <Link
            to="/admin/subjects"
            className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-amber-50/60 hover:border-amber-200 transition text-center flex flex-col items-center justify-center group"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-2 group-hover:scale-105 transition">
              <BookOpen className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 group-hover:text-amber-700 transition">
              Manage Subjects
            </span>
            <span className="text-[10px] text-slate-400 mt-0.5">Courses & curriculum</span>
          </Link>

          {/* Action 6: Manage Academic Settings */}
          <Link
            to="/admin/settings"
            className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-100/80 hover:border-slate-300 transition text-center flex flex-col items-center justify-center group"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-200 text-slate-800 flex items-center justify-center mb-2 group-hover:scale-105 transition">
              <Sliders className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 group-hover:text-slate-900 transition">
              Academic Settings
            </span>
            <span className="text-[10px] text-slate-400 mt-0.5">Rules & thresholds</span>
          </Link>
        </div>
      </div>

      {/* Reset Confirmation Modal */}
      <Modal
        isOpen={showResetModal}
        onClose={() => setShowResetModal(false)}
        title="Reset All Attendance to 0.0% Initial Clean Slate?"
        size="sm"
      >
        <div className="space-y-4 text-xs text-slate-600">
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-rose-800">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">Irreversible Initial Reset</strong>
              <span>This will delete all period attendance records, daily scores, and reset all student counters back to 0.0% clean slate for this semester.</span>
            </div>
          </div>
          <p>
            Are you sure you want to start attendance from initial zero (0%)?
          </p>
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowResetModal(false)}
              disabled={isResetting}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleResetAttendance}
              isLoading={isResetting}
            >
              Confirm Reset to 0%
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
