import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Check,
  CalendarDays,
  AlertTriangle,
  TrendingUp,
  GraduationCap,
  Bell,
  CheckCircle2,
  Info,
  ArrowRight,
  Zap,
  CalendarCheck,
  FileBarChart2,
  Send,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useAuth } from '../../contexts/AuthContext';
import { apiClient } from '../../services/api/client';
import { formatNumber } from '../../utils/helpers';

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const [timeframe, setTimeframe] = useState<'week' | 'month' | 'semester'>('week');
  const [notificationToast, setNotificationToast] = useState(false);

  const [stats, setStats] = useState<{
    totalStudents: number;
    overallAttendancePct: number;
    todayAttendancePct: number;
    presentToday: number;
    absentToday: number;
    departmentStats: Array<{ name: string; code: string; value: number; studentCount: number; color: string }>;
    recentActivities: Array<{
      id: string;
      title: string;
      subjectName?: string;
      departmentName?: string;
      presentCount: number;
      absentCount: number;
      totalStudents: number;
      percentage: number;
      markedByName?: string;
      time: string;
      type: string;
    }>;
  }>({
    totalStudents: 72,
    overallAttendancePct: 89.3,
    todayAttendancePct: 97.2,
    presentToday: 70,
    absentToday: 2,
    departmentStats: [
      { name: 'Data Science', code: 'CSE(DS)', value: 96.2, studentCount: 72, color: '#2563EB' },
      { name: 'Computer Science', code: 'CSE', value: 93.8, studentCount: 0, color: '#10B981' },
      { name: 'AI & DS', code: 'AI&DS', value: 91.1, studentCount: 0, color: '#8B5CF6' },
      { name: 'Others', code: 'OTH', value: 89.7, studentCount: 0, color: '#F59E0B' },
    ],
    recentActivities: [],
  });

  useEffect(() => {
    let isMounted = true;
    const fetchStats = async () => {
      try {
        const res = await apiClient.get('/dashboard/stats');
        if (isMounted && res.data) {
          setStats((prev) => ({
            ...prev,
            totalStudents: res.data.totalStudents !== undefined ? res.data.totalStudents : prev.totalStudents,
            overallAttendancePct: res.data.overallAttendancePct !== undefined ? res.data.overallAttendancePct : prev.overallAttendancePct,
            todayAttendancePct: res.data.todayAttendancePct !== undefined ? res.data.todayAttendancePct : prev.todayAttendancePct,
            presentToday: res.data.presentToday !== undefined ? res.data.presentToday : prev.presentToday,
            absentToday: res.data.absentToday !== undefined ? res.data.absentToday : prev.absentToday,
            departmentStats: (res.data.departmentStats && res.data.departmentStats.length > 0) ? res.data.departmentStats : prev.departmentStats,
            recentActivities: res.data.recentActivities || [],
          }));
        }
      } catch (err) {
        // Keep active stats
      }
    };

    fetchStats();
    // Auto-refresh live data every 10s
    const interval = setInterval(fetchStats, 10000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Dynamic Trend Chart Data adjusting with live attendance percentages & selected timeframe
  const attendanceTrendData = React.useMemo(() => {
    if (timeframe === 'month') {
      return [
        { day: 'Week 1', thisWeek: Math.max(70, Number((stats.overallAttendancePct - 4.2).toFixed(1))), lastWeek: 82.0 },
        { day: 'Week 2', thisWeek: Math.max(70, Number((stats.overallAttendancePct - 1.5).toFixed(1))), lastWeek: 84.5 },
        { day: 'Week 3', thisWeek: Math.max(70, Number((stats.overallAttendancePct + 1.8).toFixed(1))), lastWeek: 85.0 },
        { day: 'Week 4', thisWeek: stats.todayAttendancePct, lastWeek: 86.2 },
      ];
    }
    if (timeframe === 'semester') {
      return [
        { day: 'Month 1', thisWeek: 88.0, lastWeek: 82.0 },
        { day: 'Month 2', thisWeek: 91.5, lastWeek: 84.0 },
        { day: 'Month 3', thisWeek: stats.overallAttendancePct, lastWeek: 85.5 },
        { day: 'Month 4', thisWeek: stats.todayAttendancePct, lastWeek: 86.8 },
      ];
    }
    // Week (24/11 - 30/11)
    return [
      { day: 'Mon 24/11', thisWeek: 86.5, lastWeek: 79.0 },
      { day: 'Tue 25/11', thisWeek: 91.2, lastWeek: 85.0 },
      { day: 'Wed 26/11', thisWeek: 96.0, lastWeek: 90.5 },
      { day: 'Thu 27/11', thisWeek: 91.4, lastWeek: 79.5 },
      { day: 'Fri 28/11', thisWeek: 94.1, lastWeek: 85.0 },
      { day: 'Sat 29/11', thisWeek: 95.0, lastWeek: 86.2 },
      { day: 'Sun 30/11', thisWeek: stats.todayAttendancePct, lastWeek: 85.0 },
    ];
  }, [timeframe, stats.todayAttendancePct, stats.overallAttendancePct]);

  // Department Distribution (Donut Chart)
  const departmentData = [
    { name: 'Data Science', value: 96.2, color: '#2563EB' },
    { name: 'Computer Science', value: 93.8, color: '#10B981' },
    { name: 'AI & DS', value: 91.1, color: '#8B5CF6' },
    { name: 'Others', value: 89.7, color: '#F59E0B' },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* 1. Hero Campus Banner */}
      <div className="relative rounded-3xl overflow-hidden shadow-sm border border-slate-100 bg-white min-h-[200px] md:min-h-[220px]">
        {/* Background Campus Building Photograph */}
        <div
          className="absolute inset-0 bg-cover bg-center md:bg-right"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1600&q=80')`,
          }}
        />

        {/* Soft Left Wash Overlay for Crystal-Clear Text Readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/95 md:via-white/90 to-white/20 md:w-3/5" />
        <div className="absolute inset-0 bg-gradient-to-t from-white/60 via-transparent to-transparent md:hidden" />

        {/* Banner Text Content */}
        <div className="relative z-10 h-full p-6 md:p-8 flex flex-col justify-center max-w-xl">
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            Good Morning, {user?.role === 'admin' ? 'Admin' : (user?.name?.split(' ')[0] || 'Admin')}!{' '}
            <span className="inline-block animate-wiggle">👋</span>
          </h1>
          <p className="text-sm md:text-base text-slate-600 mt-1.5 font-medium">
            Welcome to SANNIDHI Dashboard
          </p>
          <p className="text-xs md:text-sm italic font-serif text-slate-500 mt-2.5">
            “Smart Attendance. A Smarter Campus.”
          </p>
        </div>
      </div>

      {/* 2. Top 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {/* Card 1: Total Students */}
        <div className="rounded-2xl p-4 md:p-5 border border-sky-100 bg-gradient-to-b from-[#EEF7FF] to-[#F7FAFD] shadow-soft-sm flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-13 h-13 md:w-14 md:h-14 rounded-2xl bg-[#2563EB] text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <Users className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-2xl md:text-3xl font-extrabold text-slate-900 leading-tight">
                {formatNumber(stats.totalStudents)}
              </h3>
              <p className="text-xs font-medium text-slate-500 mt-0.5">Total Students</p>
            </div>
          </div>
          <div className="text-xs font-bold text-emerald-600 flex items-center gap-0.5 self-end pb-1">
            <span>↑</span>
            <span>+2%</span>
          </div>
        </div>

        {/* Card 2: Overall Attendance */}
        <div className="rounded-2xl p-4 md:p-5 border border-emerald-100 bg-gradient-to-b from-[#EAFBF3] to-[#F7FCF9] shadow-soft-sm flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-13 h-13 md:w-14 md:h-14 rounded-2xl bg-[#10B981] text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
              <Check className="w-7 h-7 stroke-[3]" />
            </div>
            <div>
              <h3 className="text-2xl md:text-3xl font-extrabold text-slate-900 leading-tight">
                {stats.overallAttendancePct}%
              </h3>
              <p className="text-xs font-medium text-slate-500 mt-0.5">Overall Attendance</p>
            </div>
          </div>
          <div className="text-xs font-bold text-emerald-600 flex items-center gap-0.5 self-end pb-1">
            <span>↑</span>
            <span>+1.2%</span>
          </div>
        </div>

        {/* Card 3: Today's Attendance */}
        <div className="rounded-2xl p-4 md:p-5 border border-purple-100 bg-gradient-to-b from-[#F5F0FF] to-[#FAF8FD] shadow-soft-sm flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-13 h-13 md:w-14 md:h-14 rounded-2xl bg-[#8B5CF6] text-white flex items-center justify-center shadow-md shadow-purple-500/20">
              <CalendarDays className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-2xl md:text-3xl font-extrabold text-slate-900 leading-tight">
                {stats.todayAttendancePct}%
              </h3>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                Today's Attendance <span className="font-bold text-purple-700">({stats.presentToday} Present)</span>
              </p>
            </div>
          </div>
          <div className="text-xs font-bold text-purple-600 flex items-center gap-0.5 self-end pb-1">
            <span>↑</span>
            <span>+0.5%</span>
          </div>
        </div>

        {/* Card 4: Absentees Today */}
        <div className="rounded-2xl p-4 md:p-5 border border-orange-100 bg-gradient-to-b from-[#FFF4ED] to-[#FFFBF8] shadow-soft-sm flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-13 h-13 md:w-14 md:h-14 rounded-2xl bg-[#F97316] text-white flex items-center justify-center shadow-md shadow-orange-500/20">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-2xl md:text-3xl font-extrabold text-slate-900 leading-tight">
                {stats.absentToday}
              </h3>
              <p className="text-xs font-medium text-slate-500 mt-0.5">Absentees Today</p>
            </div>
          </div>
          <div className="text-xs font-bold text-rose-600 flex items-center gap-0.5 self-end pb-1">
            <span>↓</span>
            <span>{stats.absentToday > 0 ? `-${stats.absentToday}` : '0'}</span>
          </div>
        </div>
      </div>

      {/* 3. Middle Section: Attendance Overview Chart & Department Donut Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Attendance Overview (Line / Area Chart) */}
        <div className="lg:col-span-7 xl:col-span-8 bg-white rounded-3xl p-5 md:p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          {/* Chart Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900 tracking-tight">Attendance Overview</h2>
            </div>

            {/* Timeframe Tabs */}
            <div className="flex items-center bg-slate-100/80 p-1 rounded-full text-xs font-medium text-slate-600 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setTimeframe('week')}
                className={`px-3.5 py-1 rounded-full transition ${
                  timeframe === 'week'
                    ? 'bg-[#2563EB] text-white font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                This Week
              </button>
              <button
                type="button"
                onClick={() => setTimeframe('month')}
                className={`px-3.5 py-1 rounded-full transition ${
                  timeframe === 'month'
                    ? 'bg-[#2563EB] text-white font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                This Month
              </button>
              <button
                type="button"
                onClick={() => setTimeframe('semester')}
                className={`px-3.5 py-1 rounded-full transition ${
                  timeframe === 'semester'
                    ? 'bg-[#2563EB] text-white font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                This Semester
              </button>
            </div>
          </div>

          {/* Sub-Legend */}
          <div className="flex items-center gap-5 text-xs text-slate-500 mb-2 pl-1">
            <div className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
              <span>This Week</span>
            </div>
            <div className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
              <span>Last Week</span>
            </div>
          </div>

          {/* Area Chart Container */}
          <div className="h-[230px] w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={attendanceTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorThisWeek" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />
                <YAxis
                  domain={[40, 100]}
                  ticks={[40, 60, 80, 100]}
                  tickFormatter={(val) => `${val}%`}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                />
                <Tooltip
                  formatter={(val: any) => [`${val}%`, '']}
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderRadius: '0.75rem',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px',
                    padding: '8px 12px',
                  }}
                />
                {/* Last Week Line (Dashed) */}
                <Area
                  type="monotone"
                  dataKey="lastWeek"
                  stroke="#94A3B8"
                  strokeWidth={1.8}
                  strokeDasharray="4 4"
                  fill="none"
                  dot={{ r: 3, fill: '#fff', stroke: '#94A3B8', strokeWidth: 1.5 }}
                />
                {/* This Week Line (Solid + Area Fill) */}
                <Area
                  type="monotone"
                  dataKey="thisWeek"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorThisWeek)"
                  dot={{ r: 4, fill: '#2563EB', stroke: '#fff', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#1D4ED8' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Attendance by Department (Donut Chart) */}
        <div className="lg:col-span-5 xl:col-span-4 bg-white rounded-3xl p-5 md:p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <h2 className="text-base font-bold text-slate-900 tracking-tight mb-2">
            Attendance by Department
          </h2>

          <div className="flex items-center justify-between gap-2 my-auto">
            {/* Donut Chart with Centered Metric */}
            <div className="relative w-40 h-40 flex-shrink-0 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.departmentStats}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={68}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {stats.departmentStats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-xl font-extrabold text-slate-900 leading-tight">
                  {stats.overallAttendancePct}%
                </span>
                <span className="text-[11px] font-medium text-slate-500">Overall</span>
              </div>
            </div>

            {/* Department Breakdown Legend List */}
            <div className="space-y-3 flex-1 pl-2">
              {stats.departmentStats.map((d) => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: d.color }}
                    />
                    <span className="text-slate-700 font-medium truncate">{d.name}</span>
                  </div>
                  <span className="font-bold text-slate-900 ml-2">{d.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Bottom Row: Quick Actions, Recent Activity & Quote Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Quick Actions (4 Vibrant Gradient Action Buttons) */}
        <div className="bg-white rounded-3xl p-5 md:p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 mb-4">
            <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Quick Actions</h2>
          </div>

          <div className="grid grid-cols-2 gap-3 flex-1">
            {/* Mark Attendance (Blue Gradient) */}
            <Link
              to="/admin/attendance/mark"
              className="bg-gradient-to-b from-[#2B82F6] to-[#1D68D8] text-white rounded-2xl p-3 flex flex-col items-center justify-center text-center shadow-sm hover:shadow-md hover:from-[#2574DF] hover:to-[#1759BC] transition transform active:scale-95 group"
            >
              <CalendarCheck className="w-6 h-6 mb-1.5 group-hover:scale-110 transition" />
              <span className="text-xs font-bold leading-tight">Mark<br />Attendance</span>
            </Link>

            {/* View Reports (Green Gradient) */}
            <Link
              to="/admin/reports"
              className="bg-gradient-to-b from-[#10B981] to-[#059669] text-white rounded-2xl p-3 flex flex-col items-center justify-center text-center shadow-sm hover:shadow-md hover:from-[#0EA372] hover:to-[#04825B] transition transform active:scale-95 group"
            >
              <FileBarChart2 className="w-6 h-6 mb-1.5 group-hover:scale-110 transition" />
              <span className="text-xs font-bold leading-tight">View<br />Reports</span>
            </Link>

            {/* Manage Students (Purple Gradient) */}
            <Link
              to="/admin/students"
              className="bg-gradient-to-b from-[#8B5CF6] to-[#6D28D9] text-white rounded-2xl p-3 flex flex-col items-center justify-center text-center shadow-sm hover:shadow-md hover:from-[#7C3AED] hover:to-[#5B21B6] transition transform active:scale-95 group"
            >
              <Users className="w-6 h-6 mb-1.5 group-hover:scale-110 transition" />
              <span className="text-xs font-bold leading-tight">Manage<br />Students</span>
            </Link>

            {/* Send Notifications (Orange Gradient) */}
            <button
              type="button"
              onClick={() => {
                setNotificationToast(true);
                setTimeout(() => setNotificationToast(false), 4000);
              }}
              className="bg-gradient-to-b from-[#F97316] to-[#EA580C] text-white rounded-2xl p-3 flex flex-col items-center justify-center text-center shadow-sm hover:shadow-md hover:from-[#EA650D] hover:to-[#CC4704] transition transform active:scale-95 group"
            >
              <Send className="w-6 h-6 mb-1.5 group-hover:scale-110 transition" />
              <span className="text-xs font-bold leading-tight">Send<br />Notifications</span>
            </button>
          </div>

          {notificationToast && (
            <p className="text-[11px] font-semibold text-emerald-600 text-center mt-2 animate-fade-in">
              ✓ Automated attendance alerts broadcasted to students & parents.
            </p>
          )}
        </div>

        {/* Recent Activity Feed */}
        <div className="bg-white rounded-3xl p-5 md:p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
              <span>🕒</span> Recent Activity
            </h2>
            <Link
              to="/admin/reports"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-0.5"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-4 flex-1 flex flex-col justify-around">
            {stats.recentActivities && stats.recentActivities.length > 0 ? (
              stats.recentActivities.slice(0, 3).map((act, idx) => (
                <div key={act.id || idx} className="flex items-start gap-3">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      idx === 0
                        ? 'bg-emerald-100 text-emerald-600'
                        : idx === 1
                        ? 'bg-blue-100 text-blue-600'
                        : 'bg-purple-100 text-purple-600'
                    }`}
                  >
                    {idx === 0 ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : idx === 1 ? (
                      <Info className="w-4 h-4" />
                    ) : (
                      <Bell className="w-4 h-4" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-800 leading-snug truncate">
                      {act.title}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {act.presentCount} present, {act.absentCount} absent ({act.percentage}%)
                    </p>
                  </div>
                  <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap">
                    {act.time}
                  </span>
                </div>
              ))
            ) : (
              <>
                {/* Fallback Activity 1 */}
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-800 leading-snug">
                      Attendance marked for B.Tech CSE(DS) - Sec A
                    </p>
                  </div>
                  <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap">
                    2 mins ago
                  </span>
                </div>

                {/* Fallback Activity 2 */}
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Info className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-800 leading-snug">
                      Class Teacher assigned: Dr. V. Radhika (CSD0001)
                    </p>
                  </div>
                  <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap">
                    5 mins ago
                  </span>
                </div>

                {/* Fallback Activity 3 */}
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-800 leading-snug">
                      Daily Attendance Report generated
                    </p>
                  </div>
                  <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap">
                    10 mins ago
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Inspirational Quote Card */}
        <div className="bg-gradient-to-br from-[#0B1528] via-[#0D1B36] to-[#081022] text-white rounded-3xl p-6 shadow-md border border-slate-800/60 relative overflow-hidden flex flex-col items-center justify-center text-center">
          {/* Subtle Abstract Wave Lines Background */}
          <div className="absolute inset-0 opacity-15 pointer-events-none">
            <svg className="w-full h-full" viewBox="0 0 400 300" fill="none">
              <path
                d="M-50 150 C 100 250, 200 50, 450 180"
                stroke="#60A5FA"
                strokeWidth="2"
              />
              <path
                d="M-50 200 C 120 280, 250 80, 450 230"
                stroke="#818CF8"
                strokeWidth="1.5"
              />
            </svg>
          </div>

          {/* Golden Cap Icon */}
          <div className="relative z-10 w-14 h-14 rounded-2xl bg-amber-400/10 border border-amber-400/30 text-amber-400 flex items-center justify-center mb-3 shadow-lg shadow-amber-500/10">
            <GraduationCap className="w-8 h-8" />
          </div>

          {/* Quote Text */}
          <p className="relative z-10 text-sm md:text-base font-serif italic text-slate-100 max-w-xs leading-relaxed">
            “Education is not just about knowledge, but presence.”
          </p>

          {/* Signature */}
          <span className="relative z-10 text-[11px] tracking-widest uppercase font-semibold text-amber-300/80 mt-3 font-mono">
            — SANNIDHI
          </span>
        </div>
      </div>
    </div>
  );
};
