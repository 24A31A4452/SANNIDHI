import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Filter,
  Search,
  Eye,
  Plus,
  Edit,
  Download,
  CalendarCheck2,
  Clock,
  UserCheck,
} from 'lucide-react';
import { AttendanceRecord, AttendanceFilter } from '../../types/attendance';
import { Department } from '../../types/department';
import { attendanceApi } from '../../services/api/attendanceApi';
import { departmentApi } from '../../services/api/departmentApi';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { exportToCSV, formatDate } from '../../utils/helpers';

export const AttendanceOverview: React.FC = () => {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [viewingRecord, setViewingRecord] = useState<AttendanceRecord | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const filter: AttendanceFilter = {
        departmentId: selectedDept !== 'all' ? selectedDept : undefined,
        date: selectedDate || undefined,
      };
      const [recordsData, deptData] = await Promise.all([
        attendanceApi.getRecords(filter),
        departmentApi.getAll(),
      ]);
      setRecords(recordsData);
      setDepartments(deptData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedDept, selectedDate]);

  const handleExportCSV = () => {
    const rows = records.map((r) => ({
      'Session ID': r.id,
      'Date': r.date,
      'Period': r.period === 0 ? 'Full Day (7 Periods)' : `Period ${r.period}`,
      'Department': r.departmentName,
      'Year & Sec': `Yr ${r.year} - ${r.section}`,
      'Subject Code': r.subjectCode,
      'Subject Name': r.subjectName,
      'Total Students': r.totalStudents,
      'Present Count': r.presentCount,
      'Absent Count': r.absentCount,
      'Attendance %': `${r.attendancePercentage}%`,
      'Marked By': `${r.markedByName} (${r.markedByRole})`,
      'Timestamp': r.timestamp,
    }));
    exportToCSV('SANNIDHI _Attendance_Sessions', rows);
  };

  const filteredRecords = records.filter((r) => {
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        r.subjectName.toLowerCase().includes(q) ||
        r.subjectCode.toLowerCase().includes(q) ||
        r.markedByName.toLowerCase().includes(q) ||
        r.departmentName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
            Attendance Log & Session Archive
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-0.5">
            Audit historical roll calls, period session records, and class turnout rates.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Export Log
          </Button>
          <Link to="/admin/attendance/mark">
            <Button variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
              Mark New Session
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter Toolbar */}
      <Card padding="sm" className="bg-white">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subject, faculty, code..."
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
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
              title="Filter by Session Date"
            />
          </div>
        </div>
      </Card>

      {/* Attendance Session Archive Table */}
      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Session Date & Hour</th>
                <th className="py-3 px-4">Course Code & Title</th>
                <th className="py-3 px-4">Class Cohort</th>
                <th className="py-3 px-4">Turnout Ratio</th>
                <th className="py-3 px-4">Attendance Rate</th>
                <th className="py-3 px-4">Marked By</th>
                <th className="py-3 px-4 text-right">View Roll</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-400">
                    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Loading historical sessions...
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-400">
                    No attendance sessions found for selected filters.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 font-medium text-slate-900">
                      <div>{formatDate(record.date)}</div>
                      <div className="text-[10px] text-blue-700 font-semibold uppercase">
                        {record.period === 0 ? 'Full Day Attendance (7 Periods)' : `Period ${record.period}`}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-blue-900 block">
                        {record.subjectCode}
                      </span>
                      <span className="text-[11px] text-slate-600 truncate block max-w-xs">
                        {record.subjectName}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <span className="font-semibold text-slate-800">
                        {record.departmentName.split(' ')[0]}
                      </span>
                      <span className="text-slate-400"> • </span>
                      <span>Yr {record.year} - {record.section}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-emerald-700 font-bold">{record.presentCount} P</span>
                      <span className="text-slate-400"> / </span>
                      <span className="text-rose-700 font-bold">{record.absentCount} A</span>
                      <span className="text-slate-400 text-[10px] block">
                        out of {record.totalStudents} enrolled
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        variant={
                          record.attendancePercentage >= 75
                            ? 'success'
                            : record.attendancePercentage >= 65
                              ? 'warning'
                              : 'danger'
                        }
                        size="sm"
                      >
                        {record.attendancePercentage}%
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <div>{record.markedByName}</div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">
                        Role: {record.markedByRole}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setViewingRecord(record)}
                        className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                        title="View Full Student Roster"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* View Roll Call Details Modal */}
      <Modal
        isOpen={!!viewingRecord}
        onClose={() => setViewingRecord(null)}
        title="Session Roll Call Breakdown"
        size="lg"
        footer={
          <Button variant="primary" size="sm" onClick={() => setViewingRecord(null)}>
            Close
          </Button>
        }
      >
        {viewingRecord && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Course</span>
                <span className="font-bold text-slate-900">{viewingRecord.subjectCode}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Class</span>
                <span className="font-semibold text-slate-800">
                  Yr {viewingRecord.year} - {viewingRecord.section}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Date & Hour</span>
                <span className="font-semibold text-slate-800">
                  {viewingRecord.date} ({viewingRecord.period === 0 ? 'Full Day (7 Periods)' : `P${viewingRecord.period}`})
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Turnout</span>
                <span className="font-bold text-emerald-700">{viewingRecord.attendancePercentage}%</span>
              </div>
            </div>

            <div className="border border-slate-200 rounded-lg max-h-60 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 sticky top-0">
                  <tr>
                    <th className="py-2 px-3">Roll No</th>
                    <th className="py-2 px-3">Student Name</th>
                    <th className="py-2 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {viewingRecord.entries.map((e, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-mono font-bold text-blue-900">{e.rollNumber}</td>
                      <td className="py-2 px-3 text-slate-800">{e.studentName}</td>
                      <td className="py-2 px-3 text-center">
                        <Badge variant={e.status === 'present' ? 'success' : 'danger'} size="sm" dot>
                          {e.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
