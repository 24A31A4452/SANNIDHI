import React from 'react';
import { Menu, Bell, Shield, User, GraduationCap, ChevronDown, Check } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { UserRole } from '../../types/auth';

interface HeaderProps {
  onOpenMobileSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileSidebar }) => {
  const { user, role, quickLoginAs } = useAuth();
  const [roleMenuOpen, setRoleMenuOpen] = React.useState(false);

  const roles: { id: UserRole; label: string; desc: string; icon: any }[] = [
    { id: 'admin', label: 'Admin Portal', desc: 'Academic Management', icon: Shield },
    { id: 'faculty', label: 'Faculty Portal', desc: 'Attendance & Marking', icon: User },
    { id: 'student', label: 'Student Portal', desc: 'Roll No: 21CS001', icon: GraduationCap },
  ];

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 md:px-6 backdrop-blur">
      {/* Left: Mobile hamburger & title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition"
          aria-label="Toggle Navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="hidden sm:block">
          <h1 className="text-sm md:text-base font-semibold text-slate-800">
            SANNIDHI – Smart Attendance System
          </h1>
          <p className="text-[11px] text-slate-500">
            Academic Session 2024-2025 • Odd Semester
          </p>
        </div>
      </div>

      {/* Right: Quick Role Switcher Pill & Profile */}
      <div className="flex items-center gap-3 md:gap-4">
        {/* Demo Role Switcher */}
        <div className="relative">
          <button
            onClick={() => setRoleMenuOpen(!roleMenuOpen)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100/70 text-blue-900 text-xs font-medium transition shadow-soft-sm"
          >
            <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
            <span className="hidden sm:inline text-blue-600 font-semibold">Demo Role:</span>
            <span className="capitalize font-bold text-slate-800">{role}</span>
            <ChevronDown className="w-3.5 h-3.5 text-blue-600" />
          </button>

          {roleMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white py-2 shadow-xl z-50">
              <div className="px-3 py-1.5 border-b border-slate-100">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Switch Demo Account
                </p>
              </div>
              {roles.map((r) => {
                const Icon = r.icon;
                const isSelected = role === r.id;
                return (
                  <button
                    key={r.id}
                    onClick={() => {
                      quickLoginAs(r.id);
                      setRoleMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-slate-50 transition"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-md bg-blue-50 text-blue-700">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-800">{r.label}</p>
                        <p className="text-[10px] text-slate-500">{r.desc}</p>
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-blue-600" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Notifications */}
        <button
          className="relative p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition"
          title="Notifications"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full" />
        </button>

        {/* User Pill */}
        <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
          <div className="w-8 h-8 rounded-full bg-[#1E3A8A] text-white flex items-center justify-center font-bold text-xs shadow-soft-sm">
            {user?.name?.slice(0, 2).toUpperCase() || 'U'}
          </div>
          <div className="hidden md:block text-left">
            <p className="text-xs font-semibold text-slate-800 leading-tight">{user?.name}</p>
            <p className="text-[10px] font-medium text-slate-500 capitalize">{role}</p>
          </div>
        </div>
      </div>
    </header>
  );
};
