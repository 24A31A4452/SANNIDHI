import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  CalendarDays,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  BarChart2,
  Download,
  FileSpreadsheet,
  FileText,
  Search,
  Filter,
  RotateCcw,
  Eye,
  Clock,
  BookOpen,
  GraduationCap,
  Calendar,
  Layers,
  ChevronDown,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  AnalyticsResponse,
  DayWiseRow,
  DayStudentEntry,
  PeriodWiseRow,
  StudentWiseRow,
  PeriodStudentEntry,
  StudentAttendanceHistoryEntry,
} from '../../types/report';
import { Department } from '../../types/department';
import { Subject } from '../../types/subject';
import { reportApi } from '../../services/api/reportApi';
import { departmentApi } from '../../services/api/departmentApi';
import { subjectApi } from '../../services/api/subjectApi';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { formatNumber, formatDate, exportToExcel, exportToPDF } from '../../utils/helpers';

export const ReportsAndAnalytics: React.FC = () => {
  // Navigation Section / Tab
  const [activeTab, setActiveTab] = useState<'overview' | 'daywise' | 'periodwise' | 'studentwise'>('overview');

  // Filters State
  const [academicYear, setAcademicYear] = useState<string>('all');
  const [departmentId, setDepartmentId] = useState<string>('all');
  const [year, setYear] = useState<string>('all');
  const [section, setSection] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [specificDate, setSpecificDate] = useState<string>('');
  const [period, setPeriod] = useState<string>('all');
  const [subjectId, setSubjectId] = useState<string>('all');
  const [search, setSearch] = useState<string>('');

  // Dropdown Master Data (Real-time from PostgreSQL)
  const [departments, setDepartments] = useState<Department[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Analytics Response Data
  const [analytics, setAnalytics] = useState<AnalyticsResponse>({
    summary: {
      totalStudents: 72,
      totalPeriodsConducted: 0,
      totalPresent: 0,
      totalAbsent: 0,
      overallAttendancePct: 0.0,
    },
    dayWise: [],
    periodWise: [],
    periodComparison: [],
    subjectComparison: [],
    studentWise: [],
  });

  // Modal inspection states
  const [selectedDayRecord, setSelectedDayRecord] = useState<DayWiseRow | null>(null);
  const [dayModalSearch, setDayModalSearch] = useState<string>('');
  const [dayModalFilter, setDayModalFilter] = useState<'all' | 'present' | 'absent'>('all');

  const [selectedPeriodRecord, setSelectedPeriodRecord] = useState<PeriodWiseRow | null>(null);
  const [periodModalSearch, setPeriodModalSearch] = useState<string>('');
  const [selectedStudentReport, setSelectedStudentReport] = useState<StudentWiseRow | null>(null);
  const [studentModalSearch, setStudentModalSearch] = useState<string>('');
  const [studentModalTab, setStudentModalTab] = useState<'daily' | 'subjects' | 'periods'>('daily');
  const [exportMenuOpen, setExportMenuOpen] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date>(new Date());
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Load Departments & Real-Time Subjects for dropdowns
  const fetchLiveSubjects = React.useCallback(async () => {
    try {
      const data = await subjectApi.getAll(departmentId !== 'all' ? departmentId : undefined);
      setSubjects(data);
    } catch (err) {
      console.warn('Failed to load real-time subjects:', err);
    }
  }, [departmentId]);

  useEffect(() => {
    departmentApi.getAll().then(setDepartments).catch(() => {});
    fetchLiveSubjects();
  }, [fetchLiveSubjects]);

  // Fetch Analytics matching all active filters with Live Sync support
  const fetchAnalytics = async (isBackgroundSync = false) => {
    if (isBackgroundSync) {
      setIsSyncing(true);
    } else {
      setLoading(true);
    }
    try {
      const data = await reportApi.getAnalytics({
        academicYear: academicYear !== 'all' ? academicYear : undefined,
        departmentId: departmentId !== 'all' ? departmentId : undefined,
        year: year !== 'all' ? Number(year) : undefined,
        section: section !== 'all' ? section : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        specificDate: specificDate || undefined,
        period: period !== 'all' ? Number(period) : undefined,
        subjectId: subjectId !== 'all' ? subjectId : undefined,
        search: search.trim() || undefined,
      });
      if (data) {
        setAnalytics(data);
        setLastSyncTime(new Date());
      }
    } catch (err) {
      console.warn('Analytics fetch error:', err);
    } finally {
      setLoading(false);
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [academicYear, departmentId, year, section, startDate, endDate, specificDate, period, subjectId, search]);

  // Live Auto-Sync every 10 seconds for real-time live attendance sync
  useEffect(() => {
    const timer = setInterval(() => {
      fetchAnalytics(true);
    }, 10000);
    return () => clearInterval(timer);
  }, [academicYear, departmentId, year, section, startDate, endDate, specificDate, period, subjectId, search]);

  const handleResetFilters = () => {
    setAcademicYear('all');
    setDepartmentId('all');
    setYear('all');
    setSection('all');
    setStartDate('');
    setEndDate('');
    setSpecificDate('');
    setPeriod('all');
    setSubjectId('all');
    setSearch('');
  };

  // Filtered day student list in Day Roll Sheet modal
  const filteredDayModalEntries = useMemo(() => {
    if (!selectedDayRecord?.entries) return [];
    let list = selectedDayRecord.entries;
    if (dayModalFilter === 'present') {
      list = list.filter((e) => e.status === 'present');
    } else if (dayModalFilter === 'absent') {
      list = list.filter((e) => e.status === 'absent');
    }
    if (!dayModalSearch.trim()) return list;
    const q = dayModalSearch.toLowerCase();
    return list.filter(
      (e) => e.studentName.toLowerCase().includes(q) || e.rollNumber.toLowerCase().includes(q)
    );
  }, [selectedDayRecord, dayModalFilter, dayModalSearch]);

  // Filtered period student list in modal
  const filteredModalEntries = useMemo(() => {
    if (!selectedPeriodRecord?.entries) return [];
    if (!periodModalSearch.trim()) return selectedPeriodRecord.entries;
    const q = periodModalSearch.toLowerCase();
    return selectedPeriodRecord.entries.filter(
      (e) => e.studentName.toLowerCase().includes(q) || e.rollNumber.toLowerCase().includes(q)
    );
  }, [selectedPeriodRecord, periodModalSearch]);

  // Filtered student history entries in modal
  const filteredStudentHistory = useMemo(() => {
    if (!selectedStudentReport?.history) return [];
    if (!studentModalSearch.trim()) return selectedStudentReport.history;
    const q = studentModalSearch.toLowerCase();
    return selectedStudentReport.history.filter(
      (h) =>
        h.subjectCode.toLowerCase().includes(q) ||
        h.subjectName.toLowerCase().includes(q) ||
        h.facultyName.toLowerCase().includes(q) ||
        h.date.includes(q)
    );
  }, [selectedStudentReport, studentModalSearch]);

  // ---------------- EXPORT HANDLERS (Requirement 7) ---------------- //

  // 1. Daily Attendance Report Export
  const handleExportDailyExcel = () => {
    const rows = analytics.dayWise.map((d) => ({
      Date: d.date,
      Day: d.day,
      'Total Students': d.totalStudents,
      'Present Students': d.presentStudents,
      'Absent Students': d.absentStudents,
      'Total Periods': d.totalPeriods,
      'Daily Attendance %': `${d.attendancePct}%`,
      Department: d.department,
      Class: `Year ${d.year} - Sec ${d.section}`,
    }));
    exportToExcel('SANNIDHI_Daily_Attendance_Report', rows);
  };

  const handleExportDailyPDF = () => {
    const headers = ['Date', 'Day', 'Total Students', 'Present', 'Absent', 'Periods', 'Daily %', 'Department'];
    const rows = analytics.dayWise.map((d) => [
      d.date,
      d.day,
      d.totalStudents,
      d.presentStudents,
      d.absentStudents,
      d.totalPeriods,
      `${d.attendancePct}%`,
      d.department,
    ]);
    exportToPDF('Daily Attendance Analytics Report', 'Day-wise institutional attendance records', headers, rows, {
      'Academic Year': academicYear !== 'all' ? academicYear : 'All',
      Department: departmentId !== 'all' ? departmentId : 'All Departments',
      Generated: new Date().toLocaleDateString('en-IN'),
    });
  };

  // 2. Period-wise Attendance Report Export
  const handleExportPeriodExcel = () => {
    const rows = analytics.periodWise.map((p) => ({
      Date: p.date,
      Day: p.day,
      Period: `Period ${p.period}`,
      'Subject Code': p.subjectCode,
      'Subject Name': p.subjectName,
      'Faculty Instructor': p.facultyName,
      'Total Students': p.totalStudents,
      'Present Count': p.presentCount,
      'Absent Count': p.absentCount,
      'Attendance %': `${p.attendancePct}%`,
      Class: `Yr ${p.year} - Sec ${p.section}`,
    }));
    exportToExcel('SANNIDHI_Period_Attendance_Report', rows);
  };

  const handleExportPeriodPDF = () => {
    const headers = ['Date', 'Period', 'Course Code', 'Subject Name', 'Faculty', 'Present', 'Absent', 'Turnout %'];
    const rows = analytics.periodWise.map((p) => [
      p.date,
      `P${p.period}`,
      p.subjectCode,
      p.subjectName,
      p.facultyName,
      p.presentCount,
      p.absentCount,
      `${p.attendancePct}%`,
    ]);
    exportToPDF('Period-wise Attendance Analytics Report', 'Session-level attendance breakdown', headers, rows, {
      Department: departmentId !== 'all' ? departmentId : 'All Departments',
      'Total Sessions': analytics.periodWise.length.toString(),
      Generated: new Date().toLocaleDateString('en-IN'),
    });
  };

  // 3. Student-wise Attendance Report Export (Standard Percentage & Eligibility)
  const handleExportStudentExcel = () => {
    const minThresh = analytics.summary.minThreshold || 75;
    const rows = analytics.studentWise.map((s) => ({
      'Roll Number': s.rollNumber,
      'Student Name': s.studentName,
      Department: s.department,
      'Academic Year': s.academicYear,
      'Class & Section': `Year ${s.year} - Sec ${s.section}`,
      'Total Periods Conducted': s.totalConducted,
      'Present Periods': s.presentPeriods,
      'Absent Periods': s.absentPeriods,
      'Daily Attendance %': s.latestDailyAdjustmentFormatted || `${s.latestDailyAdjustment ?? 0}%`,
      'Overall Attendance %': `${s.attendancePct}%`,
      'Eligibility Status': s.attendancePct >= minThresh ? 'Eligible' : 'Shortage',
    }));
    exportToExcel('SANNIDHI_Student_Attendance_Report', rows);
  };

  const handleExportStudentPDF = () => {
    const minThresh = analytics.summary.minThreshold || 75;
    const headers = ['Roll No', 'Student Name', 'Conducted', 'Present', 'Absent', 'Daily %', 'Attendance %', 'Status'];
    const rows = analytics.studentWise.map((s) => [
      s.rollNumber,
      s.studentName,
      s.totalConducted,
      s.presentPeriods,
      s.absentPeriods,
      s.latestDailyAdjustmentFormatted || '—',
      `${s.attendancePct}%`,
      s.attendancePct >= minThresh ? 'Eligible' : 'Shortage',
    ]);
    exportToPDF('Student-wise Attendance Report', 'Individual student semester attendance records and eligibility standing', headers, rows, {
      'Total Students': analytics.studentWise.length.toString(),
      Department: departmentId !== 'all' ? departmentId : 'All Departments',
      'Min Requirement': `${minThresh}%`,
      Generated: new Date().toLocaleDateString('en-IN'),
    });
  };

  // 4. Monthly Attendance Summary Export
  const handleExportMonthlyExcel = () => {
    // Group dayWise rows by Month
    const monthMap: Record<string, { month: string; days: number; totalStudents: number; totalPresent: number; totalAbsent: number }> = {};
    analytics.dayWise.forEach((d) => {
      const monthKey = d.date.slice(0, 7); // YYYY-MM
      if (!monthMap[monthKey]) {
        const dObj = new Date(d.date);
        const mName = dObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        monthMap[monthKey] = { month: mName, days: 0, totalStudents: d.totalStudents, totalPresent: 0, totalAbsent: 0 };
      }
      monthMap[monthKey].days += 1;
      monthMap[monthKey].totalPresent += d.presentStudents;
      monthMap[monthKey].totalAbsent += d.absentStudents;
    });

    const rows = Object.values(monthMap).map((m) => {
      const tot = m.totalPresent + m.totalAbsent;
      const pct = tot > 0 ? Number(((m.totalPresent / tot) * 100).toFixed(1)) : 0;
      return {
        Month: m.month,
        'Working Days': m.days,
        'Average Present': Math.round(m.totalPresent / m.days),
        'Average Absent': Math.round(m.totalAbsent / m.days),
        'Monthly Attendance %': `${pct}%`,
      };
    });
    exportToExcel('SANNIDHI_Monthly_Attendance_Summary', rows);
  };

  const handleExportMonthlyPDF = () => {
    const monthMap: Record<string, { month: string; days: number; totalStudents: number; totalPresent: number; totalAbsent: number }> = {};
    analytics.dayWise.forEach((d) => {
      const monthKey = d.date.slice(0, 7);
      if (!monthMap[monthKey]) {
        const dObj = new Date(d.date);
        const mName = dObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        monthMap[monthKey] = { month: mName, days: 0, totalStudents: d.totalStudents, totalPresent: 0, totalAbsent: 0 };
      }
      monthMap[monthKey].days += 1;
      monthMap[monthKey].totalPresent += d.presentStudents;
      monthMap[monthKey].totalAbsent += d.absentStudents;
    });

    const headers = ['Month', 'Working Days Recorded', 'Average Present', 'Average Absent', 'Monthly %'];
    const rows = Object.values(monthMap).map((m) => {
      const tot = m.totalPresent + m.totalAbsent;
      const pct = tot > 0 ? Number(((m.totalPresent / tot) * 100).toFixed(1)) : 0;
      return [m.month, m.days, Math.round(m.totalPresent / m.days), Math.round(m.totalAbsent / m.days), `${pct}%`];
    });

    exportToPDF('Monthly Attendance Summary', 'Consolidated monthly attendance overview', headers, rows, {
      Department: departmentId !== 'all' ? departmentId : 'All Departments',
      Generated: new Date().toLocaleDateString('en-IN'),
    });
  };

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Header & Institutional Branding */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
              Attendance Analytics & Reports
            </h1>
            <Badge variant="primary" className="text-xs font-bold px-2.5 py-0.5 uppercase tracking-wider">
              SANNIDHI Live
            </Badge>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Day-wise, period-wise, and student-level institutional attendance analytics for Pragati Engineering College.
          </p>
        </div>

        {/* Global Export Menu (Requirement 7) */}
        <div className="relative">
          <Button
            variant="primary"
            size="md"
            leftIcon={<Download className="w-4 h-4" />}
            rightIcon={<ChevronDown className="w-4 h-4" />}
            onClick={() => setExportMenuOpen(!exportMenuOpen)}
            className="shadow-sm font-semibold"
          >
            Export Reports
          </Button>

          {exportMenuOpen && (
            <div
              className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-fadeIn"
              onMouseLeave={() => setExportMenuOpen(false)}
            >
              <div className="px-4 py-2 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Download Official Reports (PDF / Excel)
              </div>

              {/* 1. Daily Report */}
              <div className="px-3 py-1.5 hover:bg-slate-50">
                <p className="text-xs font-bold text-slate-800">1. Daily Attendance Report</p>
                <div className="flex items-center gap-2 mt-1">
                  <button
                    onClick={() => {
                      handleExportDailyPDF();
                      setExportMenuOpen(false);
                    }}
                    className="flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:text-rose-700 bg-rose-50 px-2 py-1 rounded"
                  >
                    <FileText className="w-3.5 h-3.5" /> PDF
                  </button>
                  <button
                    onClick={() => {
                      handleExportDailyExcel();
                      setExportMenuOpen(false);
                    }}
                    className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-2 py-1 rounded"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
                  </button>
                </div>
              </div>

              {/* 2. Period-wise Report */}
              <div className="px-3 py-1.5 hover:bg-slate-50 border-t border-slate-50">
                <p className="text-xs font-bold text-slate-800">2. Period-wise Report</p>
                <div className="flex items-center gap-2 mt-1">
                  <button
                    onClick={() => {
                      handleExportPeriodPDF();
                      setExportMenuOpen(false);
                    }}
                    className="flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:text-rose-700 bg-rose-50 px-2 py-1 rounded"
                  >
                    <FileText className="w-3.5 h-3.5" /> PDF
                  </button>
                  <button
                    onClick={() => {
                      handleExportPeriodExcel();
                      setExportMenuOpen(false);
                    }}
                    className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-2 py-1 rounded"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
                  </button>
                </div>
              </div>

              {/* 3. Student-wise Report */}
              <div className="px-3 py-1.5 hover:bg-slate-50 border-t border-slate-50">
                <p className="text-xs font-bold text-slate-800">3. Student-wise Report</p>
                <div className="flex items-center gap-2 mt-1">
                  <button
                    onClick={() => {
                      handleExportStudentPDF();
                      setExportMenuOpen(false);
                    }}
                    className="flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:text-rose-700 bg-rose-50 px-2 py-1 rounded"
                  >
                    <FileText className="w-3.5 h-3.5" /> PDF
                  </button>
                  <button
                    onClick={() => {
                      handleExportStudentExcel();
                      setExportMenuOpen(false);
                    }}
                    className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-2 py-1 rounded"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
                  </button>
                </div>
              </div>

              {/* 4. Monthly Summary */}
              <div className="px-3 py-1.5 hover:bg-slate-50 border-t border-slate-50">
                <p className="text-xs font-bold text-slate-800">4. Monthly Summary</p>
                <div className="flex items-center gap-2 mt-1">
                  <button
                    onClick={() => {
                      handleExportMonthlyPDF();
                      setExportMenuOpen(false);
                    }}
                    className="flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:text-rose-700 bg-rose-50 px-2 py-1 rounded"
                  >
                    <FileText className="w-3.5 h-3.5" /> PDF
                  </button>
                  <button
                    onClick={() => {
                      handleExportMonthlyExcel();
                      setExportMenuOpen(false);
                    }}
                    className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-2 py-1 rounded"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. Top Summary KPI Cards (Requirement 5) */}
      {/* "At the top, display only these summary cards: Total Students, Total Periods Conducted, Total Present, Total Absent, Overall Attendance Percentage" */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5 md:gap-4">
        {/* Card 1: Total Students */}
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-soft-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Students</p>
            <h3 className="text-2xl font-extrabold text-slate-900 mt-1">
              {formatNumber(analytics.summary.totalStudents)}
            </h3>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* Card 2: Total Periods Conducted */}
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-soft-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Periods Conducted</p>
            <h3 className="text-2xl font-extrabold text-slate-900 mt-1">
              {formatNumber(analytics.summary.totalPeriodsConducted)}
            </h3>
          </div>
          <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        {/* Card 3: Total Present */}
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-soft-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Present</p>
            <h3 className="text-2xl font-extrabold text-emerald-600 mt-1">
              {formatNumber(analytics.summary.totalPresent)}
            </h3>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* Card 4: Total Absent */}
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-soft-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Absent</p>
            <h3 className="text-2xl font-extrabold text-rose-600 mt-1">
              {formatNumber(analytics.summary.totalAbsent)}
            </h3>
          </div>
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        {/* Card 5: Overall Attendance Percentage */}
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-soft-sm flex items-center justify-between col-span-2 md:col-span-1">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Overall Attendance</p>
            <h3 className="text-2xl font-extrabold text-slate-900 mt-1">
              {analytics.summary.overallAttendancePct}%
            </h3>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 3. Global Filters Bar (Requirement 6) */}
      {/* Academic year, Department, Class / Section, Date range, Specific date, Period number, Subject, Search */}
      <Card className="p-4 md:p-5 bg-white border-slate-100 shadow-soft-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 mb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">Analytics Filters & Search</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live Sync Active</span>
              <span className="text-slate-400 font-normal">
                ({lastSyncTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })})
              </span>
            </div>
            <button
              type="button"
              onClick={() => fetchAnalytics(true)}
              disabled={isSyncing}
              className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 px-2.5 py-1 rounded-lg border border-blue-200 hover:bg-blue-50 transition"
              title="Force live data sync from PostgreSQL"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
            </button>
            <button
              onClick={handleResetFilters}
              className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-1 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
          {/* 1. Academic Year */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Academic Year</label>
            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full text-xs font-medium border border-slate-200 rounded-xl px-2.5 py-2 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Years</option>
              <option value="2026-2027">2026-2027</option>
              <option value="2024-2025">2024-2025</option>
            </select>
          </div>

          {/* 2. Department */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Department</label>
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="w-full text-xs font-medium border border-slate-200 rounded-xl px-2.5 py-2 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Departments</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.code || dept.name}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Class (Year) */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Class (Year)</label>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full text-xs font-medium border border-slate-200 rounded-xl px-2.5 py-2 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Years</option>
              <option value="1">Year 1</option>
              <option value="2">Year 2</option>
              <option value="3">Year 3</option>
              <option value="4">Year 4</option>
            </select>
          </div>

          {/* 4. Section */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Section</label>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className="w-full text-xs font-medium border border-slate-200 rounded-xl px-2.5 py-2 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Sections</option>
              <option value="A">Section A</option>
              <option value="B">Section B</option>
              <option value="C">Section C</option>
            </select>
          </div>

          {/* 5. Period Number */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Period</label>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="w-full text-xs font-medium border border-slate-200 rounded-xl px-2.5 py-2 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Periods</option>
              <option value="0">✓ Full Day Attendance</option>
              <option value="1">Period 1</option>
              <option value="2">Period 2</option>
              <option value="3">Period 3</option>
              <option value="4">Period 4</option>
              <option value="5">Period 5</option>
              <option value="6">Period 6</option>
              <option value="7">Period 7</option>
            </select>
          </div>

          {/* 6. Real-Time Subject Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
              Subject {subjects.length > 0 ? `(${subjects.length})` : ''}
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full text-xs font-semibold border border-slate-200 rounded-xl px-2.5 py-2 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Subjects ({subjects.length})</option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.subjectCode} - {sub.subjectName} ({sub.departmentName || sub.departmentId})
                </option>
              ))}
            </select>
          </div>

          {/* 7. Specific Date Picker */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Specific Date</label>
            <input
              type="date"
              value={specificDate}
              onChange={(e) => setSpecificDate(e.target.value)}
              className="w-full text-xs font-medium border border-slate-200 rounded-xl px-2.5 py-2 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* 8. Search Roll or Name */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">Search Student</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
              <input
                type="text"
                placeholder="Roll / Name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full text-xs font-medium border border-slate-200 rounded-xl pl-8 pr-2.5 py-2 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Quick Period & Full Day Selection Pills */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold text-slate-500 uppercase mr-1">Period Selection:</span>
          <button
            type="button"
            onClick={() => setPeriod('all')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition ${
              period === 'all' ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Periods
          </button>
          <button
            type="button"
            onClick={() => setPeriod('0')}
            className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
              period === '0'
                ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-400/30'
                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
            }`}
          >
            ✓ Full Day Attendance
          </button>
          {[1, 2, 3, 4, 5, 6, 7].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p.toString())}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition ${
                period === p.toString()
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Period {p}
            </button>
          ))}
        </div>
      </Card>

      {/* 4. Navigation Section Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition ${
            activeTab === 'overview'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Simple Dashboard Analytics</span>
        </button>

        <button
          onClick={() => setActiveTab('daywise')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition ${
            activeTab === 'daywise'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          <span>2. Day-wise Attendance Analytics</span>
        </button>

        <button
          onClick={() => setActiveTab('periodwise')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition ${
            activeTab === 'periodwise'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>3. Period-wise Attendance Analytics</span>
        </button>

        <button
          onClick={() => setActiveTab('studentwise')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition ${
            activeTab === 'studentwise'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>4. Student-wise Attendance Reports</span>
        </button>
      </div>

      {/* ---------------- SECTION 5: SIMPLE DASHBOARD ANALYTICS ---------------- */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Below the cards: Day-wise trend line chart & Period-wise comparison bar chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Day-wise attendance trend */}
            <Card className="p-5 bg-white border-slate-100 shadow-soft-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-600" />
                  <h3 className="text-sm font-bold text-slate-900">Day-wise Attendance Trend</h3>
                </div>
                <span className="text-[11px] font-semibold text-slate-500">Daily % over time</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={analytics.dayWise.slice(0, 10).reverse()}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis domain={[60, 100]} tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(v) => `${v}%`} />
                    <Tooltip
                      formatter={(val: any) => [`${val}%`, 'Daily Attendance']}
                      labelFormatter={(l) => `Date: ${l}`}
                    />
                    <Line
                      type="monotone"
                      dataKey="attendancePct"
                      name="Attendance %"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#2563EB' }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Period-wise attendance comparison */}
            <Card className="p-5 bg-white border-slate-100 shadow-soft-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-purple-600" />
                  <h3 className="text-sm font-bold text-slate-900">Period-wise Attendance Comparison</h3>
                </div>
                <span className="text-[11px] font-semibold text-slate-500">Turnout by Period</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.periodComparison} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="periodLabel" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis domain={[60, 100]} tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(v) => `${v}%`} />
                    <Tooltip formatter={(val: any) => [`${val}%`, 'Period Turnout']} />
                    <Bar dataKey="attendancePct" name="Attendance %" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Daily attendance summary & Period-wise breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Daily Attendance Summary */}
            <Card className="p-5 bg-white border-slate-100 shadow-soft-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-slate-900">Daily Attendance Summary</h3>
                  <button
                    onClick={() => setActiveTab('daywise')}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    View All Days →
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-500 font-semibold">
                        <th className="pb-2">Date / Day</th>
                        <th className="pb-2">Students</th>
                        <th className="pb-2">Present</th>
                        <th className="pb-2">Absent</th>
                        <th className="pb-2 text-right">Daily %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {analytics.dayWise.slice(0, 5).map((d) => (
                        <tr key={d.date} className="hover:bg-slate-50">
                          <td className="py-2.5 font-semibold text-slate-800">
                            {d.date} <span className="text-[11px] text-slate-400 font-normal">({d.day})</span>
                          </td>
                          <td className="py-2.5 text-slate-600">{d.totalStudents}</td>
                          <td className="py-2.5 text-emerald-600 font-bold">{d.presentStudents}</td>
                          <td className="py-2.5 text-rose-600 font-bold">{d.absentStudents}</td>
                          <td className="py-2.5 text-right font-extrabold text-blue-600">{d.attendancePct}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Card>

            {/* Period-wise attendance breakdown */}
            <Card className="p-5 bg-white border-slate-100 shadow-soft-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-slate-900">Period-wise Attendance Breakdown</h3>
                  <button
                    onClick={() => setActiveTab('periodwise')}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    View Period Records →
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-500 font-semibold">
                        <th className="pb-2">Subject / Code</th>
                        <th className="pb-2">Faculty Instructor</th>
                        <th className="pb-2">Sessions</th>
                        <th className="pb-2 text-right">Turnout %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {analytics.subjectComparison.map((s) => (
                        <tr key={s.subjectCode} className="hover:bg-slate-50">
                          <td className="py-2.5 font-semibold text-slate-800">
                            {s.subjectCode} <span className="text-[11px] text-slate-500 font-normal">({s.subjectName})</span>
                          </td>
                          <td className="py-2.5 text-slate-600">{s.facultyName}</td>
                          <td className="py-2.5 text-slate-700 font-medium">{s.totalSessions}</td>
                          <td className="py-2.5 text-right font-extrabold text-purple-600">{s.attendancePct}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ---------------- SECTION 2: DAY-WISE ATTENDANCE ANALYTICS ---------------- */}
      {activeTab === 'daywise' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Daily Trend Line Chart */}
          <Card className="p-5 bg-white border-slate-100 shadow-soft-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Daily Attendance Trend Line Chart</h3>
                <p className="text-xs text-slate-500">Day-by-day institutional turnout across all conducted sessions</p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handleExportDailyPDF} leftIcon={<FileText className="w-3.5 h-3.5" />}>
                  Export Daily PDF
                </Button>
                <Button variant="outline" size="sm" onClick={handleExportDailyExcel} leftIcon={<FileSpreadsheet className="w-3.5 h-3.5" />}>
                  Export Daily Excel
                </Button>
              </div>
            </div>

            <div className="h-72 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={[...analytics.dayWise].reverse()} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis domain={[60, 100]} tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(v) => `${v}%`} />
                  <Tooltip formatter={(v: any) => [`${v}%`, 'Attendance Rate']} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="attendancePct"
                    name="Daily Attendance %"
                    stroke="#2563EB"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#2563EB' }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Date-wise Attendance Summary Table (Requirement 2) */}
          <Card className="bg-white border-slate-100 shadow-soft-sm overflow-hidden">
            <div className="p-4 md:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Date-wise Attendance Summary Table</h3>
                <p className="text-xs text-slate-500">
                  Showing {analytics.dayWise.length} institutional academic days recorded
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-600 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Day</th>
                    <th className="py-3 px-4">Total Students</th>
                    <th className="py-3 px-4 text-emerald-700">Present Students</th>
                    <th className="py-3 px-4 text-rose-700">Absent Students</th>
                    <th className="py-3 px-4">Session Type</th>
                    <th className="py-3 px-4">Daily Attendance %</th>
                    <th className="py-3 px-4 text-right">Student Roll Sheet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analytics.dayWise.map((d) => (
                    <tr
                      key={d.date}
                      onClick={() => {
                        setSelectedDayRecord(d);
                        setDayModalSearch('');
                        setDayModalFilter('all');
                      }}
                      className="hover:bg-blue-50/50 transition cursor-pointer group"
                    >
                      <td className="py-3 px-4 font-bold text-blue-700 font-mono">{d.date}</td>
                      <td className="py-3 px-4 font-semibold text-slate-700">{d.day}</td>
                      <td className="py-3 px-4 text-slate-700 font-semibold">{d.totalStudents}</td>
                      <td className="py-3 px-4 font-bold text-emerald-600">
                        {d.presentStudents} Present
                      </td>
                      <td className="py-3 px-4 font-bold text-rose-600">
                        {d.absentStudents} Absent
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {d.isFullDayOnly || (d.entries && d.entries.some((e) => e.isFullDay)) ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px] inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Full Day Session
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 font-bold text-[11px] text-slate-700">
                            {d.totalPeriods} {d.totalPeriods === 1 ? 'Period' : 'Periods'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-extrabold text-xs px-2.5 py-1 rounded-full ${
                            d.attendancePct >= 90
                              ? 'bg-emerald-100 text-emerald-800'
                              : d.attendancePct >= 75
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {d.attendancePct}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDayRecord(d);
                            setDayModalSearch('');
                            setDayModalFilter('all');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 group-hover:bg-blue-600 group-hover:text-white font-bold text-xs transition shadow-sm"
                        >
                          <Eye className="w-3.5 h-3.5" /> View Students
                        </button>
                      </td>
                    </tr>
                  ))}
                  {analytics.dayWise.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400 font-medium">
                        No day-wise records found for the selected filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ---------------- SECTION 3: PERIOD-WISE ATTENDANCE ANALYTICS ---------------- */}
      {activeTab === 'periodwise' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Charts: Period Bar Chart & Subject Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Period-wise Bar Chart */}
            <Card className="p-5 bg-white border-slate-100 shadow-soft-sm">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-slate-900">Period-wise Attendance Bar Chart</h3>
                <span className="text-xs text-slate-500 font-medium">Periods 1 through 7</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.periodComparison} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="periodLabel" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis domain={[60, 100]} tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(v) => `${v}%`} />
                    <Tooltip formatter={(v: any) => [`${v}%`, 'Average Turnout']} />
                    <Bar dataKey="attendancePct" name="Attendance %" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Subject-wise Comparison */}
            <Card className="p-5 bg-white border-slate-100 shadow-soft-sm">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-slate-900">Subject-wise Comparison</h3>
                <span className="text-xs text-slate-500 font-medium">Turnout by Curriculum Subject</span>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.subjectComparison} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="subjectCode" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis domain={[60, 100]} tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(v) => `${v}%`} />
                    <Tooltip formatter={(v: any) => [`${v}%`, 'Attendance Rate']} />
                    <Bar dataKey="attendancePct" name="Attendance %" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Period Records Table (Requirement 3) */}
          <Card className="bg-white border-slate-100 shadow-soft-sm overflow-hidden">
            <div className="p-4 md:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Period-wise Session Records</h3>
                <p className="text-xs text-slate-500">
                  Displaying period number, subject, faculty, present/absent count. Click "View Students" for detailed roll sheet.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handleExportPeriodPDF} leftIcon={<FileText className="w-3.5 h-3.5" />}>
                  Export PDF
                </Button>
                <Button variant="outline" size="sm" onClick={handleExportPeriodExcel} leftIcon={<FileSpreadsheet className="w-3.5 h-3.5" />}>
                  Export Excel
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-600 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Period</th>
                    <th className="py-3 px-4">Subject Name & Code</th>
                    <th className="py-3 px-4">Faculty Instructor</th>
                    <th className="py-3 px-4 text-emerald-700">Present Count</th>
                    <th className="py-3 px-4 text-rose-700">Absent Count</th>
                    <th className="py-3 px-4">Attendance %</th>
                    <th className="py-3 px-4 text-right">Student Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analytics.periodWise.map((p) => (
                    <tr key={p.id} className="hover:bg-blue-50/40 transition">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {p.date} <span className="text-[11px] text-slate-400 font-normal">({p.day})</span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-extrabold px-2.5 py-1 rounded-lg ${
                            p.period === 0
                              ? 'bg-emerald-50 text-emerald-700 font-bold'
                              : 'text-blue-700 bg-blue-50'
                          }`}
                        >
                          {p.period === 0 ? 'Full Day' : `P${p.period}`}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-900 block">{p.subjectCode}</span>
                        <span className="text-[11px] text-slate-500">{p.subjectName}</span>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-700">{p.facultyName}</td>
                      <td className="py-3 px-4 font-extrabold text-emerald-600">{p.presentCount}</td>
                      <td className="py-3 px-4 font-extrabold text-rose-600">{p.absentCount}</td>
                      <td className="py-3 px-4">
                        <span className="font-extrabold text-xs text-slate-900">{p.attendancePct}%</span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedPeriodRecord(p);
                            setPeriodModalSearch('');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold transition"
                        >
                          <Eye className="w-3.5 h-3.5" /> View Students ({p.entries?.length || 0})
                        </button>
                      </td>
                    </tr>
                  ))}
                  {analytics.periodWise.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-400 font-medium">
                        No period records found for the selected filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ---------------- SECTION 4: STUDENT-WISE ATTENDANCE REPORTS ---------------- */}
      {activeTab === 'studentwise' && (
        <div className="space-y-6 animate-fadeIn">
          <Card className="bg-white border-slate-100 shadow-soft-sm overflow-hidden">
            <div className="p-4 md:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Student-wise Individual Attendance Reports</h3>
                <p className="text-xs text-slate-500">
                  Comprehensive reports for each student. Click "View History" to inspect date-wise & period-wise attendance.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handleExportStudentPDF} leftIcon={<FileText className="w-3.5 h-3.5" />}>
                  Export PDF
                </Button>
                <Button variant="outline" size="sm" onClick={handleExportStudentExcel} leftIcon={<FileSpreadsheet className="w-3.5 h-3.5" />}>
                  Export Excel
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-600 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Roll Number</th>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Academic Year</th>
                    <th className="py-3 px-4">Conducted Periods</th>
                    <th className="py-3 px-4 text-emerald-700">Present Periods</th>
                    <th className="py-3 px-4 text-rose-700">Absent Periods</th>
                    <th className="py-3 px-4 text-center">Daily Attendance %</th>
                    <th className="py-3 px-4">Overall %</th>
                    <th className="py-3 px-4">Eligibility</th>
                    <th className="py-3 px-4 text-right">Attendance History</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analytics.studentWise.map((std) => (
                    <tr key={std.studentId || std.rollNumber} className="hover:bg-blue-50/40 transition">
                      <td className="py-3 px-4 font-mono font-bold text-blue-700">{std.rollNumber}</td>
                      <td className="py-3 px-4 font-bold text-slate-900">{std.studentName}</td>
                      <td className="py-3 px-4 text-slate-600 font-medium">{std.department}</td>
                      <td className="py-3 px-4 text-slate-500">{std.academicYear}</td>
                      <td className="py-3 px-4 font-semibold text-slate-700">{std.totalConducted}</td>
                      <td className="py-3 px-4 font-bold text-emerald-600">{std.presentPeriods}</td>
                      <td className="py-3 px-4 font-bold text-rose-600">{std.absentPeriods}</td>
                      <td className="py-3 px-4 text-center">
                        {std.latestDailyAdjustmentFormatted && std.latestDailyAdjustmentFormatted !== '—' ? (
                          <span className="font-mono font-bold text-xs px-2.5 py-0.5 rounded-full inline-block bg-slate-100 text-slate-800 border border-slate-200">
                            {std.latestDailyAdjustmentFormatted}
                          </span>
                        ) : std.latestDailyAdjustment !== null && std.latestDailyAdjustment !== undefined ? (
                          <span className="font-mono font-bold text-xs px-2.5 py-0.5 rounded-full inline-block bg-slate-100 text-slate-800 border border-slate-200">
                            {std.latestDailyAdjustment}%
                          </span>
                        ) : (
                          <span className="text-slate-400 font-mono text-xs">0.00%</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-extrabold text-xs px-2.5 py-1 rounded-full ${
                            std.attendancePct >= (analytics.summary.minThreshold || 75)
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {std.attendancePct}%
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {std.attendancePct >= (analytics.summary.minThreshold || 75) ? (
                          <span className="font-bold text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 inline-block">
                            Eligible
                          </span>
                        ) : (
                          <span className="font-bold text-[11px] px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 inline-block">
                            Shortage
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedStudentReport(std);
                            setStudentModalSearch('');
                            setStudentModalTab('daily');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold transition"
                        >
                          <Eye className="w-3.5 h-3.5" /> View History
                        </button>
                      </td>
                    </tr>
                  ))}
                  {analytics.studentWise.length === 0 && (
                    <tr>
                      <td colSpan={11} className="py-8 text-center text-slate-400 font-medium">
                        No student reports found for the selected criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ---------------- MODAL 0: DAY-WISE ATTENDANCE ROLL SHEET ---------------- */}
      {selectedDayRecord && (
        <Modal
          isOpen={!!selectedDayRecord}
          onClose={() => setSelectedDayRecord(null)}
          title={`Day Attendance Details: ${selectedDayRecord.date} (${selectedDayRecord.day})`}
        >
          <div className="space-y-4">
            {/* Day Summary KPI Banner */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block">Date & Class:</span>
                <strong className="text-slate-900 font-bold">
                  {selectedDayRecord.date} ({selectedDayRecord.day})
                </strong>
                <span className="block text-[11px] text-slate-500">{selectedDayRecord.department}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Turnout:</span>
                <strong className="text-blue-700 font-extrabold text-sm">{selectedDayRecord.attendancePct}%</strong>
                <span className="block text-[11px] text-slate-500">
                  {selectedDayRecord.isFullDayOnly ? '✓ Full Day Attendance' : `${selectedDayRecord.totalPeriods} Sessions`}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Present Count:</span>
                <span className="text-emerald-700 font-extrabold text-sm flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" />
                  {selectedDayRecord.presentStudents} Present
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Absent Count:</span>
                <span className="text-rose-700 font-extrabold text-sm flex items-center gap-1">
                  <AlertTriangle className="w-4 h-4 text-rose-600 inline" />
                  {selectedDayRecord.absentStudents} Absent
                </span>
              </div>
            </div>

            {/* Filter Tabs & Search Box */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold text-slate-600">
                <button
                  type="button"
                  onClick={() => setDayModalFilter('all')}
                  className={`px-3 py-1 rounded-lg transition ${
                    dayModalFilter === 'all'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Students ({(selectedDayRecord.entries || []).length})
                </button>
                <button
                  type="button"
                  onClick={() => setDayModalFilter('present')}
                  className={`px-3 py-1 rounded-lg transition flex items-center gap-1 ${
                    dayModalFilter === 'present'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-emerald-700'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Present Only ({selectedDayRecord.presentStudents})
                </button>
                <button
                  type="button"
                  onClick={() => setDayModalFilter('absent')}
                  className={`px-3 py-1 rounded-lg transition flex items-center gap-1 ${
                    dayModalFilter === 'absent'
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-rose-700'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Absent Only ({selectedDayRecord.absentStudents})
                </button>
              </div>

              <div className="relative flex-1 sm:max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Filter student name or roll..."
                  value={dayModalSearch}
                  onChange={(e) => setDayModalSearch(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-xl pl-8 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                />
              </div>
            </div>

            {/* Students Table */}
            <div className="max-h-80 overflow-y-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 sticky top-0 text-slate-700 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-3">Roll Number</th>
                    <th className="py-2.5 px-3">Student Name</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Details / Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDayModalEntries.map((entry) => (
                    <tr key={entry.rollNumber} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-mono font-bold text-blue-700">{entry.rollNumber}</td>
                      <td className="py-2 px-3 font-semibold text-slate-900">{entry.studentName}</td>
                      <td className="py-2 px-3">
                        <span
                          className={`font-bold text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 ${
                            entry.status === 'present'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-rose-100 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {entry.status === 'present' ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <AlertTriangle className="w-3 h-3 text-rose-600" />}
                          {entry.statusLabel || (entry.status === 'present' ? 'Present' : 'Absent')}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-slate-500 text-[11px]">{entry.remarks || '—'}</td>
                    </tr>
                  ))}
                  {filteredDayModalEntries.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-400">
                        {dayModalFilter === 'absent' && selectedDayRecord.absentStudents === 0
                          ? '🎉 100% Attendance Recorded! No students were absent on this day.'
                          : 'No students found matching your search.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="secondary" size="sm" onClick={() => setSelectedDayRecord(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* ---------------- MODAL 1: DETAILED PERIOD STUDENT LIST (Requirement 3) ---------------- */}
      {selectedPeriodRecord && (
        <Modal
          isOpen={!!selectedPeriodRecord}
          onClose={() => setSelectedPeriodRecord(null)}
          title={`Period Session Details: ${selectedPeriodRecord.subjectCode} (${selectedPeriodRecord.periodLabel})`}
        >
          <div className="space-y-4">
            {/* Session KPI Summary Banner */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block">Date & Day:</span>
                <strong className="text-slate-900 font-bold">
                  {selectedPeriodRecord.date} ({selectedPeriodRecord.day})
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Faculty:</span>
                <strong className="text-slate-900 font-bold">{selectedPeriodRecord.facultyName}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Present / Absent:</span>
                <span className="text-emerald-700 font-bold">{selectedPeriodRecord.presentCount} P</span> /{' '}
                <span className="text-rose-700 font-bold">{selectedPeriodRecord.absentCount} A</span>
              </div>
              <div>
                <span className="text-slate-500 block">Session Turnout:</span>
                <strong className="text-blue-700 font-extrabold">{selectedPeriodRecord.attendancePct}%</strong>
              </div>
            </div>

            {/* Quick Filter Search Box */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Filter student by roll number or name..."
                value={periodModalSearch}
                onChange={(e) => setPeriodModalSearch(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Student List Table */}
            <div className="max-h-80 overflow-y-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 sticky top-0 text-slate-700 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-3">Roll Number</th>
                    <th className="py-2.5 px-3">Student Name</th>
                    <th className="py-2.5 px-3">Attendance Status</th>
                    <th className="py-2.5 px-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredModalEntries.map((entry) => (
                    <tr key={entry.rollNumber} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-mono font-bold text-slate-800">{entry.rollNumber}</td>
                      <td className="py-2 px-3 font-medium text-slate-900">{entry.studentName}</td>
                      <td className="py-2 px-3">
                        <span
                          className={`font-bold text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            entry.status === 'present'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {entry.status}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-slate-500 text-[11px]">{entry.remarks || '—'}</td>
                    </tr>
                  ))}
                  {filteredModalEntries.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-400">
                        No students matched the search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="secondary" size="sm" onClick={() => setSelectedPeriodRecord(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* ---------------- MODAL 2: STUDENT ATTENDANCE HISTORY (Requirement 4) ---------------- */}
      {selectedStudentReport && (
        <Modal
          isOpen={!!selectedStudentReport}
          onClose={() => setSelectedStudentReport(null)}
          title={`Attendance History: ${selectedStudentReport.studentName} (${selectedStudentReport.rollNumber})`}
        >
          <div className="space-y-4">
            {/* Student Profile Overview */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block">Department:</span>
                <strong className="text-slate-900 font-bold">{selectedStudentReport.department}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Class & Sec:</span>
                <strong className="text-slate-900 font-bold">
                  Year {selectedStudentReport.year} - Sec {selectedStudentReport.section}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Periods (P / A / Tot):</span>
                <span className="text-emerald-700 font-bold">{selectedStudentReport.presentPeriods} P</span> /{' '}
                <span className="text-rose-700 font-bold">{selectedStudentReport.absentPeriods} A</span>{' '}
                <span className="text-slate-500 font-semibold">({selectedStudentReport.totalConducted} Conducted)</span>
              </div>
              <div>
                <span className="text-slate-500 block">Latest Daily Turnout:</span>
                <span className="font-mono font-bold text-xs px-2 py-0.5 rounded-full inline-block mt-0.5 bg-slate-100 text-slate-700 border border-slate-200">
                  {selectedStudentReport.latestDailyAdjustmentFormatted || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Overall Attendance:</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <strong
                    className={`text-sm font-extrabold ${
                      selectedStudentReport.attendancePct >= (analytics.summary.minThreshold || 75)
                        ? 'text-emerald-600'
                        : 'text-rose-600'
                    }`}
                  >
                    {selectedStudentReport.attendancePct}%
                  </strong>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      selectedStudentReport.attendancePct >= (analytics.summary.minThreshold || 75)
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {selectedStudentReport.attendancePct >= (analytics.summary.minThreshold || 75)
                      ? 'Eligible'
                      : 'Shortage'}
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Navigation Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
              <button
                type="button"
                onClick={() => setStudentModalTab('daily')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  studentModalTab === 'daily'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                📊 Day-wise Attendance Breakdown
              </button>
              <button
                type="button"
                onClick={() => setStudentModalTab('subjects')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  studentModalTab === 'subjects'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                📚 Subject Breakdown
              </button>
              <button
                type="button"
                onClick={() => setStudentModalTab('periods')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  studentModalTab === 'periods'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                🕒 Period-wise Session Log
              </button>
            </div>

            {studentModalTab === 'daily' && (
              /* Day-wise Attendance Breakdown */
              <div className="max-h-80 overflow-y-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 sticky top-0 text-slate-700 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">Date & Day</th>
                      <th className="py-2.5 px-3">Conducted Periods</th>
                      <th className="py-2.5 px-3 text-emerald-700">Present</th>
                      <th className="py-2.5 px-3 text-rose-700">Absent</th>
                      <th className="py-2.5 px-3">Daily Attendance %</th>
                      <th className="py-2.5 px-3 text-right">Cumulative Attendance %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedStudentReport.dailyBreakdown && selectedStudentReport.dailyBreakdown.length > 0 ? (
                      selectedStudentReport.dailyBreakdown.map((d, idx) => (
                        <tr key={d.date || idx} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-semibold text-slate-800">
                            {d.date} <span className="text-slate-400 font-normal">({d.day})</span>
                          </td>
                          <td className="py-2 px-3 font-semibold text-slate-700">{d.totalPeriods}</td>
                          <td className="py-2 px-3 font-bold text-emerald-600">{d.presentPeriods}</td>
                          <td className="py-2 px-3 font-bold text-rose-600">{d.absentPeriods}</td>
                          <td className="py-2 px-3">
                            <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                              {d.dailyAttendanceFormatted
                                ? `${d.dailyAttendanceFormatted} (${d.presentPeriods}/${d.totalPeriods})`
                                : `${(d.dailyAttendancePct ?? ((d.presentPeriods / (d.totalPeriods || 1)) * 100)).toFixed(1)}% (${d.presentPeriods}/${d.totalPeriods})`}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-extrabold text-blue-900 text-xs">
                            {d.cumulativeScore}%
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-400">
                          No daily attendance records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {studentModalTab === 'subjects' && (
              /* Subject-wise Attendance Breakdown */
              <div className="max-h-80 overflow-y-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 sticky top-0 text-slate-700 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="py-2.5 px-3">Subject Code</th>
                      <th className="py-2.5 px-3">Subject Name</th>
                      <th className="py-2.5 px-3">Conducted</th>
                      <th className="py-2.5 px-3 text-emerald-700">Present</th>
                      <th className="py-2.5 px-3 text-rose-700">Absent</th>
                      <th className="py-2.5 px-3">Subject Attendance %</th>
                      <th className="py-2.5 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedStudentReport.subjectBreakdown && selectedStudentReport.subjectBreakdown.length > 0 ? (
                      selectedStudentReport.subjectBreakdown.map((s, idx) => (
                        <tr key={s.subjectId || s.subjectCode || idx} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-mono font-bold text-blue-700">{s.subjectCode}</td>
                          <td className="py-2 px-3 font-semibold text-slate-800">{s.subjectName}</td>
                          <td className="py-2 px-3 font-semibold text-slate-700">{s.totalConducted}</td>
                          <td className="py-2 px-3 font-bold text-emerald-600">{s.presentPeriods}</td>
                          <td className="py-2 px-3 font-bold text-rose-600">{s.absentPeriods}</td>
                          <td className="py-2 px-3">
                            <span
                              className={`font-mono font-bold text-xs px-2 py-0.5 rounded ${
                                s.attendancePct >= (analytics.summary.minThreshold || 75)
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {s.attendancePct}%
                            </span>
                          </td>
                          <td className="py-2 px-3 text-right">
                            <span
                              className={`font-bold text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                s.status === 'Eligible'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {s.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="py-6 text-center text-slate-400">
                          No subject attendance records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {studentModalTab === 'periods' && (
              /* Period-wise Session Log */
              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Search by subject code, name, or date..."
                    value={studentModalSearch}
                    onChange={(e) => setStudentModalSearch(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="max-h-80 overflow-y-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 sticky top-0 text-slate-700 font-bold uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-3">Date & Day</th>
                        <th className="py-2.5 px-3">Period</th>
                        <th className="py-2.5 px-3">Subject</th>
                        <th className="py-2.5 px-3">Faculty Instructor</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredStudentHistory.map((h, i) => (
                        <tr key={h.recordId || i} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-semibold text-slate-800">
                            {h.date} <span className="text-slate-400 font-normal">({h.day})</span>
                          </td>
                          <td className="py-2 px-3 font-bold text-blue-700">
                            {h.period === 0 ? 'Full Day' : `Period ${h.period}`}
                          </td>
                          <td className="py-2 px-3">
                            <strong className="block text-slate-900">{h.subjectCode}</strong>
                            <span className="text-[11px] text-slate-500">{h.subjectName}</span>
                          </td>
                          <td className="py-2 px-3 text-slate-700">{h.facultyName}</td>
                          <td className="py-2 px-3">
                            <span
                              className={`font-bold text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                h.status === 'present'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {h.status}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-slate-500 text-[11px]">{h.remarks || '—'}</td>
                        </tr>
                      ))}
                      {filteredStudentHistory.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-slate-400">
                            No session history records matched.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button variant="secondary" size="sm" onClick={() => setSelectedStudentReport(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
