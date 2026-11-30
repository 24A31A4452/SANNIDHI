/**
 * Route-Based Dynamic Chunk Pre-fetcher
 * Triggers lazy module downloads on navigation link hover for 0ms instantaneous route transitions.
 */

const routeLoaders: Record<string, () => Promise<any>> = {
  '/admin/dashboard': () => import('../pages/admin/AdminDashboard'),
  '/admin/students': () => import('../pages/admin/StudentManagement'),
  '/admin/faculty': () => import('../pages/admin/FacultyManagement'),
  '/admin/departments': () => import('../pages/admin/DepartmentManagement'),
  '/admin/subjects': () => import('../pages/admin/SubjectManagement'),
  '/admin/classes': () => import('../pages/admin/ClassManagement'),
  '/admin/attendance': () => import('../pages/attendance/AttendanceOverview'),
  '/admin/attendance/mark': () => import('../pages/attendance/AttendanceMarking'),
  '/admin/reports': () => import('../pages/reports/ReportsAndAnalytics'),
  '/admin/accounts': () => import('../pages/admin/AccountManagement'),
  '/admin/settings': () => import('../pages/settings/SettingsPage'),
  '/faculty/dashboard': () => import('../pages/faculty/FacultyDashboard'),
  '/faculty/attendance/mark': () => import('../pages/attendance/AttendanceMarking'),
  '/faculty/attendance/history': () => import('../pages/attendance/AttendanceOverview'),
  '/faculty/reports': () => import('../pages/reports/ReportsAndAnalytics'),
  '/faculty/profile': () => import('../pages/faculty/FacultyProfilePage'),
  '/student/dashboard': () => import('../pages/student/StudentDashboard'),
  '/student/attendance': () => import('../pages/student/StudentAttendanceHistory'),
  '/student/calendar': () => import('../pages/student/StudentCalendar'),
  '/student/profile': () => import('../pages/student/StudentProfilePage'),
};

const prefetchedSet = new Set<string>();

export function prefetchRoute(path: string): void {
  if (prefetchedSet.has(path)) return;
  const loader = routeLoaders[path];
  if (loader) {
    prefetchedSet.add(path);
    loader().catch(() => {
      prefetchedSet.delete(path);
    });
  }
}
