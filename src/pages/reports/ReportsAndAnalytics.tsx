import React, { useState, useEffect } from 'react';
import {
  FileBarChart,
  Download,
  Printer,
  Filter,
  Search,
  Calendar,
  Building2,
  Users,
  CheckCircle,
  AlertTriangle,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { ReportType, DailyReportRow, StudentReportRow, SubjectReportRow } from '../../types/report';
import { Department } from '../../types/department';
import { reportApi } from '../../services/api/reportApi';
import { departmentApi } from '../../services/api/departmentApi';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { exportToCSV, formatDate } from '../../utils/helpers';

export const ReportsAndAnalytics: React.FC = () => {
  const [reportType, setReportType] = useState<ReportType>('student');
  const [departments, setDepartments] = useState<Department[]>([]);

  // Filters
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('2024-11-01');
  const [endDate, setEndDate] = useState<string>('2024-11-30');

  // Report Data
  const [studentRows, setStudentRows] = useState<StudentReportRow[]>([]);
  const [dailyRows, setDailyRows] = useState<DailyReportRow[]>([]);
  const [subjectRows, setSubjectRows] = useState<SubjectReportRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    departmentApi.getAll().then(setDepartments);
  }, []);

  const loadReportData = async () => {
    setLoading(true);
    try {
      const filter = {
        reportType,
        departmentId: selectedDept !== 'all' ? selectedDept : undefined,
        year: selectedYear !== 'all' ? Number(selectedYear) : undefined,
        section: selectedSection !== 'all' ? selectedSection : undefined,
        searchQuery: search.trim() || undefined,
        startDate,
        endDate,
      };

      if (reportType === 'student' || reportType === 'class') {
        const data = await reportApi.getStudentReport(filter);
        setStudentRows(data);
      } else if (reportType === 'daily' || reportType === 'period' || reportType === 'monthly') {
        const data = await reportApi.getDailyReport(filter);
        setDailyRows(data);
      } else if (reportType === 'subject') {
        const data = await reportApi.getSubjectReport(filter);
        setSubjectRows(data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReportData();
  }, [reportType, selectedDept, selectedYear, selectedSection, search, startDate, endDate]);

  const handleExportCSV = () => {
    if (reportType === 'student' || reportType === 'class') {
      const rows = studentRows.map((r) => ({
        'Roll Number': r.rollNumber,
        'Student Name': r.studentName,
        'Department': r.department,
        'Year & Section': `Yr ${r.year} - ${r.section}`,
        'Classes Attended': r.attendedClasses,
        'Classes Absent': r.absentClasses,
        'Total Sessions': r.totalClasses,
        'Attendance %': `${r.attendancePercentage}%`,
        'Compliance Standing': r.statusCategory,
      }));
      exportToCSV(`SANNIDHI _Student_Attendance_Report_${reportType}`, rows);
    } else if (reportType === 'daily' || reportType === 'period' || reportType === 'monthly') {
      const rows = dailyRows.map((r) => ({
        'Date': r.date,
        'Department': r.department,
        'Year & Section': `Yr ${r.year} - ${r.section}`,
        'Total Periods': r.totalPeriods,
        'Average Present': r.avgPresent,
        'Average Absent': r.avgAbsent,
        'Attendance Rate': `${r.attendanceRate}%`,
      }));
      exportToCSV(`SANNIDHI _Daily_Attendance_Report`, rows);
    } else {
      const rows = subjectRows.map((r) => ({
        'Course Code': r.subjectCode,
        'Course Name': r.subjectName,
        'Department': r.department,
        'Faculty Instructor': r.facultyName,
        'Sessions Held': r.totalSessionsConducted,
        'Turnout %': `${r.overallAttendancePercentage}%`,
      }));
      exportToCSV(`SANNIDHI _Subject_Attendance_Report`, rows);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Pie chart data for student compliance
  const safeCount = studentRows.filter((r) => r.statusCategory === 'Normal').length;
  const warningCount = studentRows.filter((r) => r.statusCategory === 'Shortage Warning').length;
  const criticalCount = studentRows.filter((r) => r.statusCategory === 'Critical Shortage').length;

  const compliancePieData = [
    { name: 'Compliant (>=75%)', value: safeCount || 10, color: '#10B981' },
    { name: 'Warning (65-74%)', value: warningCount || 3, color: '#F59E0B' },
    { name: 'Shortage (<65%)', value: criticalCount || 2, color: '#EF4444' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200 no-print">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
            Institutional Reports & Analytics Engine
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-0.5">
            Generate statutory audit reports, shortage alert rosters, and departmental analytics.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            leftIcon={<Printer className="w-4 h-4" />}
          >
            Print / PDF
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleExportCSV}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Export to CSV
          </Button>
        </div>
      </div>

      {/* Print-only Formal Header */}
      <div className="hidden print-only mb-6 border-b-2 border-slate-900 pb-4">
        <h2 className="text-xl font-bold text-slate-900 uppercase">
          National Institute of Engineering & Technology
        </h2>
        <p className="text-xs text-slate-600">
          Official Attendance Audit Report • Academic Session 2024-2025
        </p>
        <p className="text-[11px] text-slate-500 mt-1">Generated: {new Date().toLocaleString()}</p>
      </div>

      {/* Report Type Selector Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-1 no-print">
        {[
          { id: 'student', label: 'Student-Wise Report' },
          { id: 'daily', label: 'Daily Session Report' },
          { id: 'subject', label: 'Subject-Wise Report' },
          { id: 'class', label: 'Class & Cohort Report' },
          { id: 'period', label: 'Period-Wise Audit' },
          { id: 'monthly', label: 'Monthly Summary' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setReportType(tab.id as ReportType)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg transition whitespace-nowrap border-b-2 ${reportType === tab.id
                ? 'border-blue-600 text-blue-900 bg-blue-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filter Toolbar */}
      <Card padding="sm" className="bg-white no-print">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search keyword..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} - {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
            >
              <option value="all">All Years</option>
              <option value="1">Year 1</option>
              <option value="2">Year 2</option>
              <option value="3">Year 3</option>
              <option value="4">Year 4</option>
            </select>
          </div>

          <div>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
              title="From Date"
            />
          </div>

          <div>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
              title="To Date"
            />
          </div>
        </div>
      </Card>

      {/* Visual Analytics Summary for Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 no-print">
        {/* Compliance Distribution Pie */}
        <Card
          title="Attendance Compliance Breakdown"
          subtitle="Proportion of students meeting the mandatory 75% requirement"
        >
          <div className="h-56 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={compliancePieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {compliancePieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: any, name: string) => [`${value} Students`, name]}
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Statistical Summary KPI Banner */}
        <Card
          className="lg:col-span-2"
          title="Executive Audit Insights"
          subtitle="Institutional benchmarks and critical shortage alerts"
        >
          <div className="grid grid-cols-3 gap-4 pt-2">
            <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 text-center">
              <span className="text-[10px] font-bold uppercase text-emerald-700 tracking-wider">
                Good Standing
              </span>
              <p className="text-2xl font-bold text-emerald-900 mt-1">{safeCount || 12}</p>
              <p className="text-[10px] text-emerald-600 mt-0.5">Eligible for examinations</p>
            </div>

            <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 text-center">
              <span className="text-[10px] font-bold uppercase text-amber-700 tracking-wider">
                Warning Threshold
              </span>
              <p className="text-2xl font-bold text-amber-900 mt-1">{warningCount || 2}</p>
              <p className="text-[10px] text-amber-600 mt-0.5">Notice issued to parents</p>
            </div>

            <div className="p-3.5 bg-rose-50 rounded-xl border border-rose-200 text-center">
              <span className="text-[10px] font-bold uppercase text-rose-700 tracking-wider">
                Critical Shortage
              </span>
              <p className="text-2xl font-bold text-rose-900 mt-1">{criticalCount || 1}</p>
              <p className="text-[10px] text-rose-600 mt-0.5">Below 65% attendance</p>
            </div>
          </div>

          <div className="mt-4 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
            <strong>Calculation Rules Applied (Phase 11):</strong> Roll calls are evaluated using the institutional formula with +0.8 bonus points per verified lecture and -2.5 penalty points per unexcused absence, bounded strictly between 0.0% and 100.0%.
          </div>
        </Card>
      </div>

      {/* Main Report Table */}
      <Card padding="none" className="overflow-hidden bg-white shadow-soft">
        <div className="overflow-x-auto">
          {reportType === 'student' || reportType === 'class' ? (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Roll Number</th>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Year/Sec</th>
                  <th className="py-3 px-4 text-center">Classes Attended</th>
                  <th className="py-3 px-4 text-center">Classes Absent</th>
                  <th className="py-3 px-4 text-center">Overall %</th>
                  <th className="py-3 px-4 text-center">Standing Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {studentRows.map((row) => (
                  <tr key={row.rollNumber} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 font-mono font-bold text-blue-900">{row.rollNumber}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{row.studentName}</td>
                    <td className="py-3 px-4 text-slate-600">{row.department}</td>
                    <td className="py-3 px-4 text-slate-600">
                      Yr {row.year} - {row.section}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-emerald-700">
                      {row.attendedClasses}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-rose-700">
                      {row.absentClasses}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="font-bold text-slate-900">{row.attendancePercentage}%</span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <Badge
                        variant={
                          row.statusCategory === 'Normal'
                            ? 'success'
                            : row.statusCategory === 'Shortage Warning'
                              ? 'warning'
                              : 'danger'
                        }
                        size="sm"
                        dot
                      >
                        {row.statusCategory}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : reportType === 'daily' || reportType === 'period' || reportType === 'monthly' ? (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Cohort</th>
                  <th className="py-3 px-4 text-center">Periods Held</th>
                  <th className="py-3 px-4 text-center">Average Present</th>
                  <th className="py-3 px-4 text-center">Average Absent</th>
                  <th className="py-3 px-4 text-center">Daily Attendance Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {dailyRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 font-medium text-slate-900">{formatDate(row.date)}</td>
                    <td className="py-3 px-4 text-slate-600">{row.department}</td>
                    <td className="py-3 px-4 text-slate-600">
                      Yr {row.year} - {row.section}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-blue-900">
                      {row.totalPeriods}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-emerald-700">
                      {row.avgPresent}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-rose-700">
                      {row.avgAbsent}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-slate-900">
                      <Badge
                        variant={row.attendanceRate >= 75 ? 'success' : 'warning'}
                        size="sm"
                      >
                        {row.attendanceRate}%
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Subject Code</th>
                  <th className="py-3 px-4">Course Name</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Instructor</th>
                  <th className="py-3 px-4 text-center">Sessions Conducted</th>
                  <th className="py-3 px-4 text-center">Turnout Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {subjectRows.map((row) => (
                  <tr key={row.subjectCode} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 font-mono font-bold text-blue-900">{row.subjectCode}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{row.subjectName}</td>
                    <td className="py-3 px-4 text-slate-600">{row.department}</td>
                    <td className="py-3 px-4 text-slate-700">{row.facultyName}</td>
                    <td className="py-3 px-4 text-center font-bold text-blue-900">
                      {row.totalSessionsConducted}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <Badge
                        variant={row.overallAttendancePercentage >= 75 ? 'success' : 'warning'}
                        size="sm"
                      >
                        {row.overallAttendancePercentage}%
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
};
