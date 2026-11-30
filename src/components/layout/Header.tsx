import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Menu,
  Bell,
  Shield,
  User,
  GraduationCap,
  ChevronDown,
  Check,
  Search,
  Calendar,
  LogOut,
  Settings,
  Sliders,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { UserRole } from '../../types/auth';

interface HeaderProps {
  onOpenMobileSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenMobileSidebar }) => {
  const { user, role, logout, quickLoginAs } = useAuth();
  const navigate = useNavigate();

  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotificationOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const roles: { id: UserRole; label: string; desc: string; icon: any }[] = [
    { id: 'admin', label: 'Admin Portal', desc: 'Academic Management', icon: Shield },
    { id: 'faculty', label: 'Faculty Portal', desc: 'Attendance & Marking', icon: User },
    { id: 'student', label: 'Student Portal', desc: 'Roll No: 24A31A4452', icon: GraduationCap },
  ];

  // Dynamic formatted date
  const todayFormatted = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    const q = searchQuery.trim();
    // Default to student search or faculty if role is admin
    if (role === 'admin') {
      navigate(`/admin/students?search=${encodeURIComponent(q)}`);
    }
  };

  const displayName = user?.name || 'Administrator';
  const isGR = user?.rollNumber === '24A31A4415' || user?.representativeRole === 'GR';
  const isCR = (user?.isClassRepresentative || user?.authorizedForCR) && !isGR;
  const displayRole =
    role === 'admin'
      ? 'Administrator'
      : role === 'faculty'
        ? 'Faculty Instructor'
        : isGR
          ? 'Girls Representative (GR)'
          : isCR
            ? 'Class Representative (CR)'
            : 'Student';
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'AD';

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

        {/* Global Search Bar */}
        <form onSubmit={handleSearchSubmit} className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search students, faculty, roll no..."
            className="w-52 sm:w-64 md:w-80 pl-9 pr-4 py-2 text-xs rounded-full border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition text-slate-800 placeholder-slate-400"
          />
        </form>
      </div>

      {/* Right: Date, Notifications & Logged-In User Profile */}
      <div className="flex items-center gap-2.5 md:gap-4">
        {/* Date Display */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-50/80 rounded-lg border border-slate-100">
          <Calendar className="w-3.5 h-3.5 text-blue-600" />
          <span>{todayFormatted}</span>
        </div>

        <div className="hidden sm:block h-5 w-px bg-slate-200" />

        {/* Notifications Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setNotificationOpen(!notificationOpen)}
            className="relative p-2 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-blue-600 rounded-full ring-2 ring-white"></span>
          </button>

          {notificationOpen && (
            <div className="absolute right-0 mt-2 w-72 md:w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl z-50 animate-fadeIn">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-900">Notifications</span>
                <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                  Live Sync
                </span>
              </div>
              <div className="mt-2 space-y-2 text-xs">
                <div className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-50/80 hover:bg-slate-100/80 transition">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-800">Attendance Engine Ready</p>
                    <p className="text-[11px] text-slate-500">PostgreSQL standard percentage calculation active.</p>
                    <span className="text-[10px] text-slate-400">Just now</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 p-2 rounded-xl hover:bg-slate-50 transition">
                  <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-800">Minimum Threshold 75%</p>
                    <p className="text-[11px] text-slate-500">Statutory exam hall ticket eligibility requirement.</p>
                    <span className="text-[10px] text-slate-400">System notice</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Logged-In Administrator Profile Dropdown (Requirement 3) */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
            className="flex items-center gap-2.5 pl-2 pr-1.5 py-1 rounded-xl hover:bg-slate-50 transition border border-transparent hover:border-slate-200"
          >
            <div className="w-8 h-8 rounded-full bg-[#142B4A] text-white flex items-center justify-center font-bold text-xs shadow-sm">
              {initials}
            </div>
            <div className="hidden md:flex flex-col text-left">
              <span className="text-xs font-bold text-slate-900 leading-tight truncate max-w-[140px]">
                {displayName}
              </span>
              <span className="text-[10px] font-medium text-slate-500 leading-tight">
                {displayRole}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {profileDropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white py-2 shadow-2xl z-50 animate-fadeIn">
              {/* User details header */}
              <div className="px-4 py-3 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-900 truncate">{displayName}</p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email || 'admin@pragati.ac.in'}</p>
                <span className="mt-1.5 inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  {displayRole}
                </span>
              </div>

              {/* Quick links */}
              <div className="py-1 border-b border-slate-100 text-xs">
                {role === 'admin' && (
                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      navigate('/admin/settings');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition text-left"
                  >
                    <Settings className="w-4 h-4 text-slate-400" />
                    <span>Account Settings</span>
                  </button>
                )}
                {role === 'admin' && (
                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      navigate('/admin/settings');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition text-left"
                  >
                    <Sliders className="w-4 h-4 text-slate-400" />
                    <span>Attendance Rules</span>
                  </button>
                )}
              </div>

              {/* Portal switcher for development/testing */}
              <div className="py-1 border-b border-slate-100">
                <p className="px-4 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Switch Portal
                </p>
                {roles.map((r) => {
                  const Icon = r.icon;
                  const isSelected = role === r.id;
                  return (
                    <button
                      key={r.id}
                      onClick={() => {
                        quickLoginAs(r.id);
                        setProfileDropdownOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-4 py-1.5 text-left hover:bg-slate-50 transition text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <Icon className="w-3.5 h-3.5 text-slate-400" />
                        <span className={isSelected ? 'font-bold text-blue-700' : 'text-slate-600'}>
                          {r.label}
                        </span>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-blue-600" />}
                    </button>
                  );
                })}
              </div>

              {/* Logout */}
              <div className="pt-1">
                <button
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    logout();
                    navigate('/login');
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-rose-600 hover:bg-rose-50 transition text-xs font-semibold text-left"
                >
                  <LogOut className="w-4 h-4 text-rose-500" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
