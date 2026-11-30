import React, { useState, useEffect } from 'react';
import { Calendar, ChevronLeft, ChevronRight, CheckCircle2, XCircle } from 'lucide-react';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { useAuth } from '../../contexts/AuthContext';
import { attendanceApi } from '../../services/api/attendanceApi';
import { studentApi } from '../../services/api/studentApi';

export const StudentCalendar: React.FC = () => {
  const { user } = useAuth();
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [markedDates, setMarkedDates] = useState<Record<string, { status: 'present' | 'absent' | 'partial'; count: number }>>({});

  useEffect(() => {
    // Generate dates mapping from attendance records
    const loadStudentCalendar = async () => {
      const records = await attendanceApi.getRecords();
      const dateStatusMap: Record<string, { present: number; absent: number }> = {};
      const myRoll = (user?.rollNumber || user?.username || '').toUpperCase();

      records.forEach((r) => {
        const myEntry = r.entries.find((e) => e.rollNumber?.toUpperCase() === myRoll);
        if (myEntry) {
          if (!dateStatusMap[r.date]) {
            dateStatusMap[r.date] = { present: 0, absent: 0 };
          }
          if (myEntry.status === 'present') dateStatusMap[r.date].present++;
          else dateStatusMap[r.date].absent++;
        }
      });

      const finalMap: Record<string, { status: 'present' | 'absent' | 'partial'; count: number }> = {};
      Object.entries(dateStatusMap).forEach(([date, counts]) => {
        if (counts.absent === 0) finalMap[date] = { status: 'present', count: counts.present };
        else if (counts.present === 0) finalMap[date] = { status: 'absent', count: counts.absent };
        else finalMap[date] = { status: 'partial', count: counts.present + counts.absent };
      });

      setMarkedDates(finalMap);
    };

    loadStudentCalendar();
  }, [user]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
            Interactive Attendance Calendar
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-0.5">
            Visualize day-by-day attendance compliance, holidays, and recorded class presence.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="w-3 h-3 rounded-full bg-emerald-500" />
            <span className="text-slate-600">Present</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <span className="w-3 h-3 rounded-full bg-rose-500" />
            <span className="text-slate-600">Absent</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <span className="w-3 h-3 rounded-full bg-amber-500" />
            <span className="text-slate-600">Partial</span>
          </div>
        </div>
      </div>

      <Card padding="md" className="bg-white">
        {/* Month Navigation */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-800">
            {monthNames[month]} {year}
          </h2>
          <div className="flex items-center gap-1">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-2 mt-4 text-center">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="text-xs font-bold uppercase text-slate-400 py-1">
              {d}
            </div>
          ))}

          {/* Empty cells before first day */}
          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} className="h-20 bg-slate-50/50 rounded-lg border border-transparent" />
          ))}

          {/* Month Days */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1;
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            const info = markedDates[dateStr];
            const isWeekend = (firstDay + i) % 7 === 0 || (firstDay + i) % 7 === 6;

            return (
              <div
                key={dayNum}
                className={`h-20 p-1.5 rounded-xl border text-left flex flex-col justify-between transition ${info?.status === 'present'
                    ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                    : info?.status === 'absent'
                      ? 'bg-rose-50/60 border-rose-200 text-rose-900'
                      : info?.status === 'partial'
                        ? 'bg-amber-50/60 border-amber-200 text-amber-900'
                        : isWeekend
                          ? 'bg-slate-50/80 border-slate-100 text-slate-400'
                          : 'bg-white border-slate-200 text-slate-700'
                  }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">{dayNum}</span>
                  {info?.status === 'present' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                  {info?.status === 'absent' && <XCircle className="w-3.5 h-3.5 text-rose-600" />}
                </div>

                {info ? (
                  <span className="text-[10px] font-semibold">
                    {info.status === 'present'
                      ? 'Full Turnout'
                      : info.status === 'absent'
                        ? 'Absent'
                        : 'Partial'}
                  </span>
                ) : isWeekend ? (
                  <span className="text-[10px] text-slate-400">Weekend</span>
                ) : (
                  <span className="text-[10px] text-slate-300">No session</span>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};
