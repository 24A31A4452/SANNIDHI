import React, { useState, Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { PageSkeleton } from '../common/PageSkeleton';
import { cn } from '../../utils/helpers';

export const AppLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col antialiased">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div
        className={cn(
          'flex-1 flex flex-col transition-all duration-300',
          collapsed ? 'lg:pl-20' : 'lg:pl-64'
        )}
      >
        <Header onOpenMobileSidebar={() => setMobileOpen(true)} />

        {/* Main page content area with instant skeleton fallback */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>

        {/* Professional Campus System Footer */}
        <footer className="border-t border-slate-200/80 bg-white py-3 px-6 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>&copy; {new Date().getFullYear()} SANNIDHI – Smart Attendance System (SANNIDHI) • All Rights Reserved</span>
          <span className="text-[11px] text-slate-400">Campus Attendance Edition v1.0.0</span>
        </footer>
      </div>
    </div>
  );
};
