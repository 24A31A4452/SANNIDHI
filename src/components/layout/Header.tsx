import React from 'react';
import { Menu, Bell, Shield, User, GraduationCap, ChevronDown, Check, Search, Calendar } from 'lucide-react';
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
    { id: 'student', label: 'Student Portal', desc: 'Roll No: 24A31A4452', icon: GraduationCap },
  ];

  // Dynamic formatted date matching reference: Mon, 1 Dec 2026
  const todayFormatted = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 md:px-6 backdrop-blur">
      {/* Left: Mobile hamburger & Global Search Bar */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition"
          aria-label="Toggle Navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Search Bar matching reference */}
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Search students, faculty..."
            className="w-52 sm:w-64 md:w-80 pl-9 pr-4 py-2 text-xs rounded-full border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition shadow-inner-sm text-slate-700"
          />
        </div>
      </div>

      {/* Right: Date, Notifications, Role Switcher & Profile */}
      <div className="flex items-center gap-2.5 md:gap-4">
        {/* Date Display matching reference */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 rounded-lg">
          <Calendar className="w-4 h-4 text-slate-500" />
          <span>{todayFormatted}</span>
        </div>

        <div className="hidden sm:block h-5 w-px bg-slate-200" />

        {/* Demo Role Switcher */}
        <div className="relative">
          <button
            onClick={() => setRoleMenuOpen(!roleMenuOpen)}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100/70 text-blue-900 text-xs font-medium transition shadow-soft-sm"
          >
            <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
            <span className="hidden md:inline text-blue-600 font-semibold">Demo:</span>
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

        {/* Notifications with Badge matching reference */}
        <button
          className="relative p-2 rounded-full text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition"
          title="Notifications"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white rounded-full text-[9px] font-bold flex items-center justify-center">
            1
          </span>
        </button>

        {/* User Avatar Circle matching reference */}
        <div className="flex items-center gap-2 pl-1 border-l border-slate-200">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-700 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-md border-2 border-white ring-2 ring-blue-500/20">
            {user?.name?.slice(0, 2).toUpperCase() || 'AD'}
          </div>
        </div>
      </div>
    </header>
  );
};
