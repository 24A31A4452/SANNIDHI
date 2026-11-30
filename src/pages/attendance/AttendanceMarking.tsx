import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  Save,
  AlertTriangle,
  RotateCcw,
  Users,
  Building2,
  BookOpen,
  ShieldCheck,
  Check,
  X,
} from 'lucide-react';
import { Department } from '../../types/department';
import { Subject } from '../../types/subject';
import { ClassSection } from '../../types/class';
import { Student } from '../../types/student';
import { AttendanceRecord, MarkAttendancePayload } from '../../types/attendance';
import { departmentApi } from '../../services/api/departmentApi';
import { subjectApi } from '../../services/api/subjectApi';
import { classApi } from '../../services/api/classApi';
import { studentApi } from '../../services/api/studentApi';
import { attendanceApi } from '../../services/api/attendanceApi';
import { useAuth } from '../../contexts/AuthContext';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';

export const AttendanceMarking: React.FC = () => {
  const { user, role } = useAuth();

  // Selections
  const [departments, setDepartments] = useState<Department[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classes, setClasses] = useState<ClassSection[]>([]);
  const [students, setStudents] = useState<Student[]>([]);

  const [selectedDeptId, setSelectedDeptId] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<number>(3);
  const [selectedSection, setSelectedSection] = useState<string>('A');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [selectedPeriod, setSelectedPeriod] = useState<number>(1);
  const isFullDay = selectedPeriod === 0;
  const [academicYear, setAcademicYear] = useState<string>('2024-2025');

  // Attendance state for students: map studentId -> 'present' | 'absent'
  const [attendanceMap, setAttendanceMap] = useState<Record<string, 'present' | 'absent'>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [existingRecord, setExistingRecord] = useState<AttendanceRecord | null>(null);

  // Modals
  const [confirmModalOpen, setConfirmModalOpen] = useState<boolean>(false);
  const [successModalOpen, setSuccessModalOpen] = useState<boolean>(false);

  // 1. Initial Load of Departments & Classes
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const [deptData, classData] = await Promise.all([
          departmentApi.getAll(),
          classApi.getAll(),
        ]);
        setDepartments(deptData);
        setClasses(classData);

        // Pre-select faculty's assigned department or default to first
        const defaultDept =
          role === 'faculty' && user?.departmentId
            ? user.departmentId
            : deptData[0]?.id || '';
        setSelectedDeptId(defaultDept);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [role, user]);

  // 2. Load Subjects when department changes
  useEffect(() => {
    if (!selectedDeptId) return;
    const fetchSubjects = async () => {
      const subs = await subjectApi.getAll(selectedDeptId);
      setSubjects(subs);
      if (subs.length > 0) {
        setSelectedSubjectId(subs[0].id);
      } else {
        setSelectedSubjectId('');
      }
    };
    fetchSubjects();
  }, [selectedDeptId]);

  // 3. Load Students & Check for Existing Record when filters change
  useEffect(() => {
    if (!selectedDeptId || (!isFullDay && !selectedSubjectId)) return;

    const fetchClassStudentsAndRecord = async () => {
      setLoading(true);
      try {
        // Fetch enrolled students for this department, year, and section
        const enrolled = await studentApi.getAll({
          departmentId: selectedDeptId,
          year: selectedYear,
          section: selectedSection,
          status: 'active',
        });
        setStudents(enrolled);

        // Check if attendance is already recorded for this combination
        const duplicate = await attendanceApi.checkDuplicate({
          departmentId: selectedDeptId,
          year: selectedYear,
          section: selectedSection,
          subjectId: isFullDay ? 'sub-fullday' : selectedSubjectId,
          date: selectedDate,
          period: selectedPeriod,
        });

        if (duplicate) {
          setExistingRecord(duplicate);
          const map: Record<string, 'present' | 'absent'> = {};
          duplicate.entries.forEach((e) => {
            map[e.studentId] = e.status;
          });
          // For any student enrolled but not in record, default present
          enrolled.forEach((s) => {
            if (!map[s.id]) map[s.id] = 'present';
          });
          setAttendanceMap(map);
        } else {
          setExistingRecord(null);
          // Default all to Present for convenient bulk marking
          const map: Record<string, 'present' | 'absent'> = {};
          enrolled.forEach((s) => {
            map[s.id] = 'present';
          });
          setAttendanceMap(map);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchClassStudentsAndRecord();
  }, [selectedDeptId, selectedYear, selectedSection, selectedSubjectId, selectedDate, selectedPeriod]);

  // Status Toggles
  const handleToggleStudent = (studentId: string, status: 'present' | 'absent') => {
    setAttendanceMap((prev) => ({
      ...prev,
      [studentId]: status,
    }));
  };

  const handleMarkAll = (status: 'present' | 'absent') => {
    const updated: Record<string, 'present' | 'absent'> = {};
    students.forEach((s) => {
      updated[s.id] = status;
    });
    setAttendanceMap(updated);
  };

  // Summary Calculations
  const totalEnrolled = students.length;
  const presentCount = Object.values(attendanceMap).filter((v) => v === 'present').length;
  const absentCount = totalEnrolled - presentCount;
  const currentPercentage =
    totalEnrolled > 0 ? Number(((presentCount / totalEnrolled) * 100).toFixed(1)) : 0;

  // Save handler
  const handleSaveAttendance = async () => {
    if (!selectedDeptId || (!isFullDay && !selectedSubjectId) || students.length === 0) return;

    setIsSaving(true);
    try {
      const records = students.map((s) => ({
        studentId: s.id,
        status: attendanceMap[s.id] || 'present',
      }));

      const payload: MarkAttendancePayload = {
        departmentId: selectedDeptId,
        academicYear,
        year: selectedYear,
        section: selectedSection,
        subjectId: isFullDay ? 'sub-fullday' : selectedSubjectId,
        date: selectedDate,
        period: selectedPeriod,
        records,
      };

      const markerRole = role === 'admin' ? 'admin' : role === 'faculty' ? 'faculty' : (user?.rollNumber === '24A31A4415' || user?.representativeRole === 'GR' ? 'gr' : 'cr');

      await attendanceApi.saveAttendance(payload, {
        userId: user?.id || 'usr-1',
        name: user?.name || 'Authorized Marker',
        role: markerRole,
      });

      setConfirmModalOpen(false);
      setSuccessModalOpen(true);
      setExistingRecord(await attendanceApi.checkDuplicate(payload));
    } finally {
      setIsSaving(false);
    }
  };

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId);
  const selectedDept = departments.find((d) => d.id === selectedDeptId);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
            Roll Call Attendance Recording
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-0.5">
            Select curriculum subject, period timing, date, and register student attendance.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {role === 'admin' && (
            <Badge variant="primary" size="md">
              Administrator Master Access
            </Badge>
          )}
          {existingRecord && (
            <Badge variant="warning" size="md">
              Editing Existing Session (ID: {existingRecord.id.slice(-6)})
            </Badge>
          )}
        </div>
      </div>

      {/* Filter / Session Selector Panel */}
      <Card padding="md" className="border-t-4 border-t-blue-700 bg-white shadow-soft">
        <div className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 ${isFullDay ? 'lg:grid-cols-5' : 'lg:grid-cols-7'} gap-3`}>
          {/* Department */}
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Department *
            </label>
            <select
              value={selectedDeptId}
              onChange={(e) => setSelectedDeptId(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-blue-600 font-medium"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} - {d.name}
                </option>
              ))}
            </select>
          </div>

          {/* Subject (Hidden in Full Day Attendance mode) */}
          {!isFullDay && (
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                Course / Subject *
              </label>
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 bg-white focus:outline-none focus:ring-1 focus:ring-blue-600 font-medium"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.subjectCode} - {s.subjectName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Year & Section */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Year & Section *
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="w-full text-xs rounded-lg border border-slate-300 px-2 py-2 bg-white"
              >
                <option value={1}>Yr 1</option>
                <option value={2}>Yr 2</option>
                <option value={3}>Yr 3</option>
                <option value={4}>Yr 4</option>
              </select>
              <select
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-300 px-2 py-2 bg-white uppercase"
              >
                <option value="A">Sec A</option>
                <option value="B">Sec B</option>
                <option value="C">Sec C</option>
              </select>
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Session Date *
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-600 font-medium"
            />
          </div>

          {/* Period */}
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              Period / Session Type *
            </label>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(Number(e.target.value))}
              className="w-full text-xs rounded-lg border border-slate-300 px-2.5 py-2 bg-white font-medium"
            >
              <option value={0}>✓ Full Day Attendance (All Periods)</option>
              <option value={1}>Period 1</option>
              <option value={2}>Period 2</option>
              <option value={3}>Period 3</option>
              <option value={4}>Period 4</option>
              <option value={5}>Period 5</option>
              <option value={6}>Period 6</option>
              <option value={7}>Period 7</option>
            </select>
          </div>
        </div>

        {/* Quick Period & Full Day Selection Tabs */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold text-slate-500 uppercase mr-1">Quick Select:</span>
          <button
            type="button"
            onClick={() => setSelectedPeriod(0)}
            className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
              selectedPeriod === 0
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
              onClick={() => setSelectedPeriod(p)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition ${
                selectedPeriod === p
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Period {p}
            </button>
          ))}
        </div>
      </Card>

      {/* Duplicate Session Notice if applicable */}
      {existingRecord && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-start justify-between gap-3 text-xs text-amber-800">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Existing Attendance Session Detected:</span> Attendance for{' '}
              <strong>{selectedSubject?.subjectCode}</strong> on <strong>{selectedDate}</strong> ({selectedPeriod === 0 ? 'Full Day Attendance' : `Period ${selectedPeriod}`}) was already recorded by{' '}
              <strong>
                {existingRecord.markedByName} ({existingRecord.markedByRole})
              </strong>
              . Modifying values below and saving will overwrite this session record.
            </div>
          </div>
        </div>
      )}

      {/* Live Session Summary Banner & Quick Actions */}
      <div className="bg-slate-900 text-white rounded-xl p-4 md:p-5 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-6 flex-wrap">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Enrolled Students
            </span>
            <p className="text-2xl font-bold text-white">{totalEnrolled}</p>
          </div>
          <div className="h-8 w-px bg-slate-700 hidden sm:block" />
          <div>
            <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider flex items-center gap-1">
              <Check className="w-3 h-3" /> Present
            </span>
            <p className="text-2xl font-bold text-emerald-400">{presentCount}</p>
          </div>
          <div className="h-8 w-px bg-slate-700 hidden sm:block" />
          <div>
            <span className="text-[10px] uppercase font-bold text-rose-400 tracking-wider flex items-center gap-1">
              <X className="w-3 h-3" /> Absent
            </span>
            <p className="text-2xl font-bold text-rose-400">{absentCount}</p>
          </div>
          <div className="h-8 w-px bg-slate-700 hidden sm:block" />
          <div>
            <span className="text-[10px] uppercase font-bold text-blue-300 tracking-wider">
              Session Rate
            </span>
            <p className="text-2xl font-bold text-blue-300">{currentPercentage}%</p>
          </div>
        </div>

        {/* Quick Batch Actions & Save */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleMarkAll('present')}
            className="bg-slate-800 text-emerald-300 border-slate-700 hover:bg-slate-700"
          >
            Mark All Present
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleMarkAll('absent')}
            className="bg-slate-800 text-rose-300 border-slate-700 hover:bg-slate-700"
          >
            Mark All Absent
          </Button>
          <Button
            variant="secondary"
            size="md"
            onClick={() => setConfirmModalOpen(true)}
            disabled={totalEnrolled === 0}
            leftIcon={<Save className="w-4 h-4" />}
            className="font-bold px-5"
          >
            {existingRecord ? 'Update Attendance' : 'Save Attendance'}
          </Button>
        </div>
      </div>

      {/* Student Attendance Marking Table */}
      <Card padding="none" className="overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4 w-16 text-center">S.No</th>
                <th className="py-3 px-4 w-36">Roll Number</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-4 w-36 text-center">Cumulative %</th>
                <th className="py-3 px-4 w-44 text-center">Attendance Toggle</th>
                <th className="py-3 px-4 w-32 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">
                    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Loading class roster...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">
                    No active students enrolled in {selectedDept?.name} (Year {selectedYear} - Section{' '}
                    {selectedSection}).
                  </td>
                </tr>
              ) : (
                students.map((student, idx) => {
                  const status = attendanceMap[student.id] || 'present';
                  const isPresent = status === 'present';

                  return (
                    <tr
                      key={student.id}
                      className={`hover:bg-slate-50/90 transition ${
                        !isPresent ? 'bg-rose-50/20' : ''
                      }`}
                    >
                      <td className="py-3 px-4 text-center text-slate-400 font-mono font-medium">
                        {String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-blue-900">
                        {student.rollNumber}
                        {(student.isClassRepresentative || student.rollNumber === '24A31A4415') && (
                          <span className={`ml-1.5 px-1 py-0.2 text-[9px] rounded font-bold border ${
                            student.rollNumber === '24A31A4415' || student.representativeRole === 'GR'
                              ? 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200'
                              : 'bg-blue-100 text-blue-800 border-blue-200'
                          }`}>
                            {student.rollNumber === '24A31A4415' || student.representativeRole === 'GR' ? 'GR' : 'CR'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">{student.fullName}</td>
                      <td className="py-3 px-4 text-center">
                        <span className="font-semibold text-slate-800">
                          {student.attendancePercentage || 0}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-100/80 shadow-inner">
                          <button
                            type="button"
                            onClick={() => handleToggleStudent(student.id, 'present')}
                            className={`px-3 py-1.5 rounded-md text-xs font-bold transition flex items-center gap-1 ${
                              isPresent
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" /> Present
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStudent(student.id, 'absent')}
                            className={`px-3 py-1.5 rounded-md text-xs font-bold transition flex items-center gap-1 ${
                              !isPresent
                                ? 'bg-rose-600 text-white shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <X className="w-3.5 h-3.5" /> Absent
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Badge
                          variant={isPresent ? 'success' : 'danger'}
                          size="sm"
                          dot
                          className="font-bold uppercase tracking-wider text-[10px]"
                        >
                          {isPresent ? 'Present' : 'Absent'}
                        </Badge>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Confirmation Modal */}
      <Modal
        isOpen={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        title="Confirm Roll Call Submission"
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setConfirmModalOpen(false)}>
              Back to Edit
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={isSaving}
              onClick={handleSaveAttendance}
            >
              Confirm & Save Attendance
            </Button>
          </>
        }
      >
        <div className="space-y-3.5 py-1 text-xs text-slate-700">
          <p className="leading-relaxed">
            Please verify the roll-call session details before committing attendance records to the institutional log:
          </p>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-400">Course / Subject:</span>
              <span className="font-bold text-slate-900">
                {isFullDay
                  ? '✓ Full Day Campus Attendance (All Periods)'
                  : `${selectedSubject?.subjectName || ''} (${selectedSubject?.subjectCode || ''})`}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Class Cohort:</span>
              <span className="font-semibold text-slate-800">
                {selectedDept?.name} • Year {selectedYear} - Section {selectedSection}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Date & Session:</span>
              <span className="font-semibold text-slate-800">
                {selectedDate} ({selectedPeriod === 0 ? 'Full Day Attendance' : `Period ${selectedPeriod}`})
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-200">
              <span className="text-slate-400">Attendance Breakdown:</span>
              <span className="font-bold text-slate-900">
                <span className="text-emerald-700">{presentCount} Present</span> /{' '}
                <span className="text-rose-700">{absentCount} Absent</span> ({currentPercentage}%)
              </span>
            </div>
          </div>
        </div>
      </Modal>

      {/* Success Notification Modal */}
      <Modal
        isOpen={successModalOpen}
        onClose={() => setSuccessModalOpen(false)}
        title="Attendance Session Saved"
        size="sm"
        footer={
          <Button variant="primary" size="sm" onClick={() => setSuccessModalOpen(false)}>
            Close
          </Button>
        }
      >
        <div className="text-center py-4 space-y-3">
          <div className="mx-auto w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-slate-900">Roll Call Successfully Recorded!</h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            Attendance for {selectedSubject?.subjectCode} ({selectedPeriod === 0 ? 'Full Day Attendance' : `Period ${selectedPeriod}`}) has been saved and student attendance statistics have been updated.
          </p>
        </div>
      </Modal>
    </div>
  );
};
