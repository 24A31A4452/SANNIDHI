import React, { useState, useEffect } from 'react';
import { User, Mail, Phone, Building2, BookOpen, Award, Calendar, CheckCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Faculty } from '../../types/faculty';
import { facultyApi } from '../../services/api/facultyApi';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';

export const FacultyProfilePage: React.FC = () => {
  const { user } = useAuth();
  const [faculty, setFaculty] = useState<Faculty | null>(null);

  useEffect(() => {
    facultyApi.getAll().then((list) => {
      const me = list.find((f) => f.facultyId === user?.username || f.id === user?.id) || list[0];
      setFaculty(me);
    });
  }, [user]);

  if (!faculty) return <div className="p-8 text-center text-xs text-slate-500">Loading profile...</div>;

  return (
    <div className="space-y-6">
      <div className="pb-2 border-b border-slate-200">
        <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
          Faculty Academic Profile
        </h1>
        <p className="text-xs md:text-sm text-slate-500 mt-0.5">
          Curriculum allocations, departmental standing, and teaching credentials.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card padding="md" className="md:col-span-1 text-center bg-white shadow-soft">
          <div className="w-20 h-20 rounded-full bg-blue-900 text-white text-2xl font-bold flex items-center justify-center mx-auto shadow-md">
            {faculty.fullName.slice(0, 2).toUpperCase()}
          </div>
          <h2 className="text-base font-bold text-slate-900 mt-3">{faculty.fullName}</h2>
          <p className="text-xs font-mono font-semibold text-blue-700">{faculty.facultyId}</p>
          <Badge variant="success" size="sm" dot className="mt-2">
            Active Academician
          </Badge>

          <div className="mt-6 pt-6 border-t border-slate-100 text-left text-xs space-y-2.5">
            <div className="flex items-center gap-2 text-slate-600">
              <Building2 className="w-4 h-4 text-slate-400" />
              <span>{faculty.departmentName}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <Mail className="w-4 h-4 text-slate-400" />
              <span>{faculty.email}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <Phone className="w-4 h-4 text-slate-400" />
              <span>{faculty.phoneNumber}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span>Joined: {faculty.joiningDate}</span>
            </div>
          </div>
        </Card>

        <div className="md:col-span-2 space-y-6">
          <Card title="Qualifications & Academic Rank" subtitle="Faculty rank and recognized degrees">
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Designation</span>
                <span className="font-bold text-slate-900 text-sm mt-0.5 block">{faculty.designation}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Highest Degree</span>
                <span className="font-bold text-slate-900 text-sm mt-0.5 block">{faculty.qualification}</span>
              </div>
            </div>
          </Card>

          <Card title="Curricular Load & Timetable Allocation" subtitle="Class sections assigned for regular attendance marking">
            <div className="space-y-2">
              {faculty.assignedClasses?.map((cls, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg border border-slate-200 bg-white flex items-center justify-between text-xs hover:border-blue-300 transition"
                >
                  <div className="flex items-center gap-3">
                    <span className="px-2 py-1 rounded font-mono font-bold text-blue-900 bg-blue-50 border border-blue-200">
                      {cls.subjectCode}
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900">{cls.subjectName}</p>
                      <p className="text-[11px] text-slate-500">{cls.departmentName}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 font-bold text-[11px]">
                    Year {cls.year} • Sec {cls.section}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
