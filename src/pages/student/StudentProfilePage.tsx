import React, { useState, useEffect } from 'react';
import { User, Mail, Phone, GraduationCap, Building2, Shield, Calendar, Award } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Student } from '../../types/student';
import { studentApi } from '../../services/api/studentApi';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';

export const StudentProfilePage: React.FC = () => {
  const { user } = useAuth();
  const [student, setStudent] = useState<Student | null>(null);

  useEffect(() => {
    studentApi.getAll().then((list) => {
      const me = list.find((s) => s.rollNumber.toLowerCase() === user?.username?.toLowerCase()) || list[0];
      setStudent(me);
    });
  }, [user]);

  if (!student) return <div className="p-8 text-center text-xs text-slate-500">Loading student profile...</div>;

  return (
    <div className="space-y-6">
      <div className="pb-2 border-b border-slate-200">
        <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
          Student Academic Profile
        </h1>
        <p className="text-xs md:text-sm text-slate-500 mt-0.5">
          Enrollment credentials, departmental cohort, parent contacts, and compliance record.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card padding="md" className="md:col-span-1 text-center bg-white shadow-soft">
          <div className="w-20 h-20 rounded-full bg-blue-900 text-white text-2xl font-bold flex items-center justify-center mx-auto shadow-md">
            {student.fullName.slice(0, 2).toUpperCase()}
          </div>
          <h2 className="text-base font-bold text-slate-900 mt-3">{student.fullName}</h2>
          <p className="text-xs font-mono font-semibold text-blue-700">{student.rollNumber}</p>
          <div className="mt-2 flex items-center justify-center gap-1.5 flex-wrap">
            <Badge variant="success" size="sm" dot>
              {student.accountStatus}
            </Badge>
            {student.isClassRepresentative && (
              <Badge variant="primary" size="sm">
                Class Representative (CR)
              </Badge>
            )}
          </div>

          <div className="mt-6 pt-6 border-t border-slate-100 text-left text-xs space-y-2.5">
            <div className="flex items-center gap-2 text-slate-600">
              <Building2 className="w-4 h-4 text-slate-400" />
              <span>{student.departmentName}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <Mail className="w-4 h-4 text-slate-400" />
              <span>{student.email}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <Phone className="w-4 h-4 text-slate-400" />
              <span>{student.phoneNumber}</span>
            </div>
          </div>
        </Card>

        <div className="md:col-span-2 space-y-6">
          <Card title="Cohort & Academic Standing" subtitle="Enrolled batch and semester parameters">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Academic Year</span>
                <span className="font-bold text-slate-900 mt-0.5 block">{student.academicYear}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Year & Section</span>
                <span className="font-bold text-slate-900 mt-0.5 block">
                  Year {student.year} • Section {student.section}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Admission Year</span>
                <span className="font-bold text-slate-900 mt-0.5 block">{student.admissionYear}</span>
              </div>
            </div>
          </Card>

          <Card title="Attendance Compliance Standing" subtitle="Standard semester attendance calculation">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Attendance Rate</span>
                <span className="font-extrabold text-blue-700 text-lg mt-0.5 block">
                  {student.attendancePercentage ?? 0}%
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Conducted Periods</span>
                <span className="font-bold text-slate-900 text-lg mt-0.5 block">
                  {student.totalClasses ?? 0}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Attended Periods</span>
                <span className="font-bold text-emerald-600 text-lg mt-0.5 block">
                  {student.attendedClasses ?? 0}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Compliance Status</span>
                <span
                  className={`inline-block font-bold text-xs px-2.5 py-1 rounded-full mt-1 border ${
                    (student.totalClasses ?? 0) === 0
                      ? 'bg-slate-100 text-slate-600 border-slate-200'
                      : (student.attendancePercentage ?? 0) >= 75
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  {(student.totalClasses ?? 0) === 0
                    ? 'Not Started'
                    : (student.attendancePercentage ?? 0) >= 75
                    ? 'Eligible'
                    : 'Shortage'}
                </span>
              </div>
            </div>
          </Card>

          <Card title="Parent & Guardian Emergency Contact" subtitle="Official contact records on file">
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Parent / Guardian</span>
                <span className="font-semibold text-slate-800 text-sm mt-0.5 block">{student.parentName}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Emergency Phone</span>
                <span className="font-semibold text-slate-800 text-sm mt-0.5 block font-mono">
                  {student.parentContactNumber}
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
