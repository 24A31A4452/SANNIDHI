import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Building2,
  BookOpen,
  CalendarCheck2,
  FileBarChart,
  UserCheck,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  School,
  Layers,
  CalendarDays,
  UserCircle,
  ClipboardPen,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { cn } from '../../utils/helpers';
import { prefetchRoute } from '../../utils/routePrefetcher';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const adminNavItems = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Mark Attendance', path: '/admin/attendance/mark', icon: ClipboardPen },
    { label: 'Attendance Overview', path: '/admin/attendance', icon: CalendarCheck2 },
    { label: 'Student Management', path: '/admin/students', icon: GraduationCap },
    { label: 'Faculty Management', path: '/admin/faculty', icon: Users },
    { label: 'Department Management', path: '/admin/departments', icon: Building2 },
    { label: 'Subject Management', path: '/admin/subjects', icon: BookOpen },
    { label: 'Class & Section', path: '/admin/classes', icon: Layers },
    { label: 'Reports & Analytics', path: '/admin/reports', icon: FileBarChart },
    { label: 'Account Management', path: '/admin/accounts', icon: UserCheck },
    { label: 'Settings', path: '/admin/settings', icon: Settings },
  ];

  const facultyNavItems = [
    { label: 'Dashboard', path: '/faculty/dashboard', icon: LayoutDashboard },
    { label: 'Mark Attendance', path: '/faculty/attendance/mark', icon: ClipboardPen },
    { label: 'Attendance History', path: '/faculty/attendance/history', icon: CalendarCheck2 },
    { label: 'Student Reports', path: '/faculty/reports', icon: FileBarChart },
    { label: 'Profile & Timetable', path: '/faculty/profile', icon: UserCircle },
  ];

  const studentNavItems = [
    { label: 'Dashboard', path: '/student/dashboard', icon: LayoutDashboard },
    { label: 'Attendance History', path: '/student/attendance', icon: CalendarCheck2 },
    { label: 'Attendance Calendar', path: '/student/calendar', icon: CalendarDays },
    { label: 'My Profile', path: '/student/profile', icon: UserCircle },
  ];

  if (role === 'student' && (user?.authorizedForCR || user?.rollNumber === '24A31A4415')) {
    const isGR = user?.rollNumber === '24A31A4415' || user?.representativeRole === 'GR';
    studentNavItems.splice(2, 0, {
      label: isGR ? 'GR Attendance Marking' : 'CR Attendance Marking',
      path: '/student/cr-attendance',
      icon: ClipboardPen,
    });
  }

  const navItems =
    role === 'admin'
      ? adminNavItems
      : role === 'faculty'
        ? facultyNavItems
        : studentNavItems;

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex flex-col bg-[#0F172A] text-slate-200 transition-all duration-300 shadow-xl border-r border-slate-800',
          collapsed ? 'w-20' : 'w-64',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-800/80">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-700 to-indigo-600 text-white shadow-md shadow-blue-900/40">
              <School className="w-5 h-5 text-white" />
            </div>
            {!collapsed && (
              <div className="flex flex-col">
                <span className="font-bold text-white tracking-tight text-base leading-none">
                  SANNIDHI
                </span>
                <span className="text-[10px] text-slate-400 font-medium tracking-wider uppercase mt-1">
                  Attendance System
                </span>
              </div>
            )}
          </div>
          <button
            onClick={onToggleCollapse}
            className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700 transition"
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* User Role Tag */}
        {!collapsed ? (
          <div className="px-4 py-3 bg-slate-900/70 border-b border-slate-800/60">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Portal Access
              </span>
              <span className="px-2 py-0.5 text-[10px] font-bold rounded uppercase tracking-wider bg-blue-600/20 text-blue-400 border border-blue-500/30">
                {role}
              </span>
            </div>
          </div>
        ) : (
          <div className="py-2 text-center border-b border-slate-800/60">
            <span className="text-[9px] font-extrabold uppercase text-blue-400">
              {role?.slice(0, 3)}
            </span>
          </div>
        )}

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 scrollbar-thin">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onCloseMobile}
                onMouseEnter={() => prefetchRoute(item.path)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors group relative',
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm font-semibold'
                      : 'text-slate-300 hover:bg-slate-800/90 hover:text-white'
                  )
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon className="w-5 h-5 shrink-0 transition-transform group-hover:scale-105" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </div>

        {/* Bottom Profile & Logout */}
        <div className="border-t border-slate-800 p-3 bg-slate-950/40">
          {!collapsed ? (
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="w-9 h-9 rounded-full bg-blue-950 border border-blue-700/50 flex items-center justify-center font-bold text-xs text-blue-300 shrink-0">
                  {user?.name?.slice(0, 2).toUpperCase() || 'U'}
                </div>
                <div className="truncate">
                  <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
                  <p className="text-[11px] text-slate-400 truncate">{user?.username}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 rounded-lg transition"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 rounded-lg transition"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
