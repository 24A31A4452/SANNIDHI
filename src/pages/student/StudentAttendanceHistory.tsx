import React, { useState, useEffect } from 'react';
import { CalendarCheck2, CheckCircle2, XCircle, Search, Download } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { studentApi } from '../../services/api/studentApi';
import { attendanceApi } from '../../services/api/attendanceApi';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { exportToCSV, formatDate } from '../../utils/helpers';

export const StudentAttendanceHistory: React.FC = () => {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');

  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      try {
        const records = await attendanceApi.getRecords();
        const mySessions: any[] = [];
        const roll = (user?.username || (user as any)?.rollNumber || '').toUpperCase();
        records.forEach((r) => {
          const entry = r.entries.find((e) => e.rollNumber?.toUpperCase() === roll);
          if (entry) {
            mySessions.push({
              id: `${r.id}`,
              date: r.date,
              period: r.period,
              subjectCode: r.subjectCode,
              subjectName: r.subjectName,
              status: entry.status,
              markedBy: r.markedByName,
              markedRole: r.markedByRole,
            });
          }
        });
        setSessions(mySessions);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [user]);

  const handleExportCSV = () => {
    const rows = sessions.map((s) => ({
      Date: s.date,
      Period: s.period === 0 ? 'Full Day (7 Periods)' : `Period ${s.period}`,
      'Course Code': s.subjectCode,
      'Course Title': s.subjectName,
      Status: s.status,
      'Instructor Name': s.markedBy,
    }));
    exportToCSV('SANNIDHI _My_Attendance_Log', rows);
  };

  const filtered = sessions.filter((s) => {
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        s.subjectCode.toLowerCase().includes(q) ||
        s.subjectName.toLowerCase().includes(q) ||
        s.date.includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
            Complete Attendance Session History
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-0.5">
            Full audit log of individual period roll calls recorded for your roll number.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleExportCSV}
          leftIcon={<Download className="w-4 h-4" />}
        >
          Download Attendance History
        </Button>
      </div>

      <Card padding="sm" className="bg-white">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by course code, title, date..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-600"
          />
        </div>
      </Card>

      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Date & Hour</th>
                <th className="py-3 px-4">Course Code & Name</th>
                <th className="py-3 px-4">Instructor</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={4} className="text-center py-10 text-slate-400">
                    Loading your attendance history...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-10 text-slate-400">
                    No matching attendance records found.
                  </td>
                </tr>
              ) : (
                filtered.map((s, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 font-medium text-slate-900">
                      <div>{formatDate(s.date)}</div>
                      <span className="text-[10px] text-blue-700 font-semibold">
                        {s.period === 0 ? 'Full Day (7 Periods)' : `Period ${s.period}`}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-blue-900 block">{s.subjectCode}</span>
                      <span className="text-slate-600 text-[11px]">{s.subjectName}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{s.markedBy}</td>
                    <td className="py-3 px-4 text-center">
                      <Badge
                        variant={s.status === 'present' ? 'success' : 'danger'}
                        size="sm"
                        dot
                        className="font-bold uppercase tracking-wider text-[10px]"
                      >
                        {s.status}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
