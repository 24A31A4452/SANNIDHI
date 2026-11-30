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

  // Derive live counts from allAttendanceRecords for the student:
  const rollUpper = (student?.rollNumber || user?.rollNumber || user?.username || '').toUpperCase();
  const studentId = student?.id || user?.id;

  let liveConducted = 0;
  let liveAttended = 0;

  if (allAttendanceRecords && allAttendanceRecords.length > 0) {
    allAttendanceRecords.forEach((record) => {
      const entry = record.entries?.find(
        (e: any) =>
          (e.rollNumber && e.rollNumber.toUpperCase() === rollUpper) ||
          (e.studentId && e.studentId === studentId)
      );
      if (entry) {
        liveConducted++;
        if (entry.status === 'present') {
          liveAttended++;
        }
      }
    });
  }

  // Authoritative metrics: use live records count if available; otherwise use student profile counts (which default to 0 on Day 1)
  const totalClasses = liveConducted > 0 ? liveConducted : (student?.totalClasses ?? 0);
  const attendedClasses = liveConducted > 0 ? liveAttended : (student?.attendedClasses ?? 0);
  const absentClasses = Math.max(0, totalClasses - attendedClasses);
  const percentage = totalClasses > 0 ? Number(((attendedClasses / totalClasses) * 100).toFixed(1)) : 0.0;
  const badgeInfo = getAttendanceStatusBadge(percentage, minThreshold);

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
                {(student?.isClassRepresentative || student?.rollNumber === '24A31A4415') && (
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    student?.rollNumber === '24A31A4415' || student?.representativeRole === 'GR'
                      ? 'bg-fuchsia-500/30 text-fuchsia-200 border border-fuchsia-400/40'
                      : 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/30'
                  }`}>
                    {student?.rollNumber === '24A31A4415' || student?.representativeRole === 'GR'
                      ? 'Girls Representative (GR)'
                      : 'Class Representative (CR)'}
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

          {/* CR / GR Action shortcut */}
          {(student?.authorizedForCR || student?.rollNumber === '24A31A4415') && (
            <Link to="/student/cr-attendance">
              <Button
                variant="secondary"
                size="md"
                leftIcon={<ClipboardPen className="w-4 h-4" />}
                className={`${
                  student?.rollNumber === '24A31A4415' || student?.representativeRole === 'GR'
                    ? 'bg-fuchsia-600 hover:bg-fuchsia-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                } text-white font-bold shadow-lg`}
              >
                {student?.rollNumber === '24A31A4415' || student?.representativeRole === 'GR' ? 'GR Roll Call Marking' : 'CR Roll Call Marking'}
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Attendance Benchmark Metric Gauges */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Overall Percentage Card */}
        <Card padding="md" className="md:col-span-1 border-t-4 border-t-blue-600 bg-white shadow-soft flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Semester Attendance
              </span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                  totalClasses === 0
                    ? 'bg-slate-100 text-slate-600 border-slate-200'
                    : badgeInfo.className
                }`}
              >
                {totalClasses === 0 ? 'Not Started' : badgeInfo.label}
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-slate-900">{percentage}%</span>
              <span className="text-xs text-slate-400 font-medium">Req: {minThreshold}%</span>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              {totalClasses === 0
                ? 'Academic session starting with a clean slate (0 conducted sessions).'
                : percentage >= minThreshold
                ? `Attendance satisfies mandatory ${minThreshold}% requirement (Eligible).`
                : `Attendance is below mandatory ${minThreshold}% requirement (Shortage).`}
            </p>
          </div>

          <div className="w-full bg-slate-100 rounded-full h-2.5 mt-4 overflow-hidden">
            <div
              className={`h-2.5 rounded-full transition-all duration-500 ${
                totalClasses === 0
                  ? 'bg-slate-300'
                  : percentage >= minThreshold
                  ? 'bg-emerald-500'
                  : 'bg-rose-500'
              }`}
              style={{ width: `${Math.min(100, percentage)}%` }}
            />
          </div>
        </Card>

        {/* PRESENT CLASSES */}
        <Card padding="sm" className="border-l-4 border-l-emerald-600">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              PRESENT CLASSES
            </span>
            <div className="p-2 bg-emerald-50 text-emerald-700 rounded-lg">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-2xl font-bold text-slate-900">{attendedClasses}</h3>
            <p className="text-[11px] text-emerald-600 font-medium mt-0.5">Classes Attended</p>
          </div>
        </Card>

        {/* ABSENT CLASSES */}
        <Card padding="sm" className="border-l-4 border-l-rose-600">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              ABSENT CLASSES
            </span>
            <div className="p-2 bg-rose-50 text-rose-700 rounded-lg">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-2xl font-bold text-slate-900">{absentClasses}</h3>
            <p className="text-[11px] text-rose-600 font-medium mt-0.5">Classes Missed</p>
          </div>
        </Card>

        {/* TOTAL LECTURES */}
        <Card padding="sm" className="border-l-4 border-l-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              TOTAL LECTURES
            </span>
            <div className="p-2 bg-slate-100 text-slate-700 rounded-lg">
              <CalendarCheck2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-2xl font-bold text-slate-900">{totalClasses}</h3>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">Sessions Conducted</p>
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
            const subEligible = subTotal > 0 ? subPct >= minThreshold : true;
            const subBadgeLabel = subTotal === 0 ? 'Not Started' : subEligible ? 'Eligible' : 'Shortage';
            const subBadgeClass = subTotal === 0
              ? 'bg-slate-100 text-slate-600 border-slate-200'
              : subEligible
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200';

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
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${subBadgeClass}`}
                    >
                      {subBadgeLabel}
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
