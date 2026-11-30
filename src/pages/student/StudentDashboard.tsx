import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  CalendarCheck2,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  TrendingUp,
  BookOpen,
  ArrowRight,
  ClipboardPen,
  Phone,
  Mail,
  Shield,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Student } from '../../types/student';
import { AttendanceRecord } from '../../types/attendance';
import { Subject } from '../../types/subject';
import { studentApi } from '../../services/api/studentApi';
import { subjectApi } from '../../services/api/subjectApi';
import { attendanceApi } from '../../services/api/attendanceApi';
import { settingsApi } from '../../services/api/settingsApi';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { getAttendanceStatusBadge } from '../../utils/attendanceCalculator';
import { formatDate } from '../../utils/helpers';

export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [student, setStudent] = useState<Student | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [historyRecords, setHistoryRecords] = useState<any[]>([]);
  const [allAttendanceRecords, setAllAttendanceRecords] = useState<any[]>([]);
  const [minThreshold, setMinThreshold] = useState<number>(75.0);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchStudentData = async () => {
      setLoading(true);
      try {
        const roll = user?.rollNumber || user?.username;
        const deptId = user?.departmentId || 'dept-cseds';

        // Parallelize queries to fetch live student profile & records
        const [studentProfile, subs, records, settingsData] = await Promise.all([
          studentApi.getById(roll || '24A31A4401').catch(() => null),
          subjectApi.getAll(deptId).catch(() => []),
          attendanceApi
            .getRecords({
              departmentId: deptId,
              year: user?.year || 3,
              section: user?.section || 'A',
            })
            .catch(() => []),
          settingsApi.getSettings().catch(() => null),
        ]);

        if (settingsData?.attendanceRules?.minimumThresholdPercentage) {
          setMinThreshold(Number(settingsData.attendanceRules.minimumThresholdPercentage));
        }

        const me = studentProfile || {
          id: user?.id || 'std-1',
          fullName: user?.name || 'Student',
          rollNumber: roll || '24A31A4401',
          departmentId: deptId,
          departmentName: user?.departmentName || 'Computer Science & Engineering',
          academicYear: '2026-2027',
          year: 3,
          section: 'A',
          isClassRepresentative: !!user?.isClassRepresentative,
          authorizedForCR: !!user?.authorizedForCR,
          attendancePercentage: (user as any)?.attendancePercentage ?? 0.0,
          totalClasses: (user as any)?.totalClasses ?? 0,
          attendedClasses: (user as any)?.attendedClasses ?? 0,
        } as Student;

        setStudent(me);
        if (subs && subs.length > 0) setSubjects(subs);
        setAllAttendanceRecords(records || []);

        // Filter student's entries
        const mySessions: any[] = [];
        records.forEach((r) => {
          const entry = r.entries?.find((e: any) => e.studentId === me.id || e.rollNumber === me.rollNumber);
          if (entry) {
            mySessions.push({
              id: `${r.id}-${me.id}`,
              date: r.date,
              period: r.period,
              subjectCode: r.subjectCode,
              subjectName: r.subjectName,
              status: entry.status,
              markedBy: r.markedByName,
            });
          }
        });

        setHistoryRecords(mySessions.slice(0, 8));
      } finally {
        setLoading(false);
      }
    };

    fetchStudentData();
  }, [user]);

  const percentage = student?.attendancePercentage ?? 0.0;
  const badgeInfo = getAttendanceStatusBadge(percentage, minThreshold);
  const totalClasses = student?.totalClasses ?? 0;
  const attendedClasses = student?.attendedClasses ?? 0;
  const absentClasses = Math.max(0, totalClasses - attendedClasses);

  return (
    <div className="space-y-6">
      {/* Top Profile Hero Card */}
      <div className="bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#1E40AF] text-white rounded-2xl p-6 md:p-8 shadow-soft-md relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur border border-white/20 text-white flex items-center justify-center font-bold text-2xl shadow-inner">
              {student?.fullName.slice(0, 2).toUpperCase() || 'ST'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-500/30 text-blue-200 border border-blue-400/30">
                  Roll No: {student?.rollNumber}
                </span>
                {student?.isClassRepresentative && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-500/30 text-emerald-200 border border-emerald-400/30">
                    Class Representative (CR)
                  </span>
                )}
              </div>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight mt-1">
                {student?.fullName}
              </h1>
              <p className="text-xs text-blue-200 mt-0.5">
                {student?.departmentName} • Year {student?.year} Section {student?.section} • Session {student?.academicYear}
              </p>
            </div>
          </div>

          {/* CR Action shortcut */}
          {student?.authorizedForCR && (
            <Link to="/student/cr-attendance">
              <Button
                variant="secondary"
                size="md"
                leftIcon={<ClipboardPen className="w-4 h-4" />}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-lg"
              >
                CR Roll Call Marking
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Attendance Benchmark Metric Gauges (Requirement 7 & 8) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Overall Percentage Card */}
        <Card padding="md" className="md:col-span-1 border-t-4 border-t-blue-600 bg-white shadow-soft flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Semester Attendance
              </span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${badgeInfo.className}`}
              >
                {badgeInfo.label}
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-slate-900">{percentage}%</span>
              <span className="text-xs text-slate-400 font-medium">Req: {minThreshold}%</span>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              {percentage >= minThreshold
                ? `Attendance satisfies mandatory ${minThreshold}% requirement (Eligible).`
                : `Attendance is below mandatory ${minThreshold}% requirement (Shortage).`}
            </p>
          </div>

          <div className="w-full bg-slate-100 rounded-full h-2.5 mt-4 overflow-hidden">
            <div
              className={`h-2.5 rounded-full transition-all duration-500 ${
                percentage >= minThreshold ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
              style={{ width: `${Math.min(100, percentage)}%` }}
            />
          </div>
        </Card>

        {/* Total Periods Conducted */}
        <Card padding="sm" className="border-l-4 border-l-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Conducted
            </span>
            <div className="p-2 bg-slate-100 text-slate-700 rounded-lg">
              <CalendarCheck2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-2xl font-bold text-slate-900">{totalClasses}</h3>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">Periods Conducted</p>
          </div>
        </Card>

        {/* Periods Attended */}
        <Card padding="sm" className="border-l-4 border-l-emerald-600">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Periods Attended
            </span>
            <div className="p-2 bg-emerald-50 text-emerald-700 rounded-lg">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-2xl font-bold text-slate-900">{attendedClasses}</h3>
            <p className="text-[11px] text-emerald-600 font-medium mt-0.5">Present Periods</p>
          </div>
        </Card>

        {/* Periods Absent */}
        <Card padding="sm" className="border-l-4 border-l-rose-600">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Periods Absent
            </span>
            <div className="p-2 bg-rose-50 text-rose-700 rounded-lg">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-2xl font-bold text-slate-900">{absentClasses}</h3>
            <p className="text-[11px] text-rose-600 font-medium mt-0.5">Absent Periods</p>
          </div>
        </Card>
      </div>

      {/* Subject-Wise Attendance Breakdown (Requirement 4 & 7) */}
      <Card
        title="Course-Wise Attendance Breakdown"
        subtitle="Subject attendance calculated as (Present Periods / Total Conducted Periods) × 100"
        action={
          <Link to="/student/calendar">
            <Button variant="outline" size="sm" leftIcon={<Calendar className="w-3.5 h-3.5" />}>
              Open Calendar View
            </Button>
          </Link>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((sub) => {
            const subRecords = allAttendanceRecords.filter(
              (r) => r.subjectId === sub.id || r.subjectCode === sub.subjectCode
            );
            const subTotal = subRecords.length;
            let subAttended = 0;
            subRecords.forEach((r) => {
              const e = r.entries?.find(
                (entry: any) =>
                  entry.studentId === student?.id ||
                  entry.rollNumber?.toUpperCase() === student?.rollNumber?.toUpperCase()
              );
              if (e?.status === 'present') subAttended++;
            });
            const subPct = subTotal > 0 ? Number(((subAttended / subTotal) * 100).toFixed(1)) : 0.0;
            const subEligible = subPct >= minThreshold;

            return (
              <div
                key={sub.id}
                className="p-4 rounded-xl border border-slate-200 bg-white hover:border-blue-400 transition"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-blue-100 text-blue-900">
                    {sub.subjectCode}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-xs text-slate-800">{subPct}%</span>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                        subEligible
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {subEligible ? 'Eligible' : 'Shortage'}
                    </span>
                  </div>
                </div>
                <h4 className="font-semibold text-xs text-slate-900 line-clamp-1">{sub.subjectName}</h4>
                <p className="text-[11px] text-slate-500 mt-1">
                  Instructor: {sub.assignedFacultyName || 'Department Faculty'}
                </p>

                <div className="w-full bg-slate-100 rounded-full h-2 mt-3 overflow-hidden">
                  <div
                    className={`h-2 rounded-full ${subEligible ? 'bg-emerald-500' : 'bg-rose-500'}`}
                    style={{ width: `${Math.min(100, subPct)}%` }}
                  />
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{subAttended} attended</span>
                  <span>{subTotal} total conducted</span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Attendance History Table */}
      <Card
        title="Personal Attendance Log & History"
        subtitle="Recent roll calls recorded by course instructors"
        action={
          <Link to="/student/attendance">
            <Button variant="outline" size="sm">
              Full History
            </Button>
          </Link>
        }
      >
        <div className="divide-y divide-slate-100">
          {historyRecords.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              No historical session attendance records found.
            </p>
          ) : (
            historyRecords.map((session, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between flex-wrap gap-2 text-xs">
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 rounded-lg ${
                      session.status === 'present'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {session.status === 'present' ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{session.subjectCode}</span>
                      <span className="text-slate-400">•</span>
                      <span className="text-slate-700">{session.subjectName}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {formatDate(session.date)} (Period {session.period}) • Recorded by {session.markedBy}
                    </p>
                  </div>
                </div>

                <Badge
                  variant={session.status === 'present' ? 'success' : 'danger'}
                  size="sm"
                  dot
                  className="font-bold uppercase tracking-wider text-[10px]"
                >
                  {session.status}
                </Badge>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
};
