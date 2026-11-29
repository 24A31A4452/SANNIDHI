import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { RoleGuard } from './routes/RoleGuard';
import { AppLayout } from './components/layout/AppLayout';

// Fast Loading Spinner Fallback
const PageLoader: React.FC = () => (
  <div className="flex h-64 w-full items-center justify-center">
    <div className="flex flex-col items-center gap-2">
      <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
      <span className="text-xs text-slate-500 font-medium">Loading view...</span>
    </div>
  </div>
);

// Code-split Page Components for Maximum Speed & Small Initial Bundle
const LoginPage = lazy(() => import('./pages/auth/LoginPage').then(m => ({ default: m.LoginPage })));
const FirstTimeChangePasswordPage = lazy(() => import('./pages/auth/FirstTimeChangePasswordPage').then(m => ({ default: m.FirstTimeChangePasswordPage })));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const StudentManagement = lazy(() => import('./pages/admin/StudentManagement').then(m => ({ default: m.StudentManagement })));
const FacultyManagement = lazy(() => import('./pages/admin/FacultyManagement').then(m => ({ default: m.FacultyManagement })));
const DepartmentManagement = lazy(() => import('./pages/admin/DepartmentManagement').then(m => ({ default: m.DepartmentManagement })));
const SubjectManagement = lazy(() => import('./pages/admin/SubjectManagement').then(m => ({ default: m.SubjectManagement })));
const ClassManagement = lazy(() => import('./pages/admin/ClassManagement').then(m => ({ default: m.ClassManagement })));
const AccountManagement = lazy(() => import('./pages/admin/AccountManagement').then(m => ({ default: m.AccountManagement })));
const AttendanceMarking = lazy(() => import('./pages/attendance/AttendanceMarking').then(m => ({ default: m.AttendanceMarking })));
const AttendanceOverview = lazy(() => import('./pages/attendance/AttendanceOverview').then(m => ({ default: m.AttendanceOverview })));
const ReportsAndAnalytics = lazy(() => import('./pages/reports/ReportsAndAnalytics').then(m => ({ default: m.ReportsAndAnalytics })));
const SettingsPage = lazy(() => import('./pages/settings/SettingsPage').then(m => ({ default: m.SettingsPage })));
const FacultyDashboard = lazy(() => import('./pages/faculty/FacultyDashboard').then(m => ({ default: m.FacultyDashboard })));
const FacultyProfilePage = lazy(() => import('./pages/faculty/FacultyProfilePage').then(m => ({ default: m.FacultyProfilePage })));
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard').then(m => ({ default: m.StudentDashboard })));
const StudentCalendar = lazy(() => import('./pages/student/StudentCalendar').then(m => ({ default: m.StudentCalendar })));
const StudentProfilePage = lazy(() => import('./pages/student/StudentProfilePage').then(m => ({ default: m.StudentProfilePage })));
const StudentAttendanceHistory = lazy(() => import('./pages/student/StudentAttendanceHistory').then(m => ({ default: m.StudentAttendanceHistory })));

// Root Redirection Component
const RootRedirect: React.FC = () => {
  const { role, isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  if (user?.isFirstLogin) return <Navigate to="/change-password" replace />;

  if (role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  if (role === 'faculty') return <Navigate to="/faculty/dashboard" replace />;
  if (role === 'student') return <Navigate to="/student/dashboard" replace />;

  return <Navigate to="/login" replace />;
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<LoginPage />} />

            {/* Mandatory First-Time Change Password Flow */}
            <Route
              path="/change-password"
              element={
                <ProtectedRoute>
                  <FirstTimeChangePasswordPage />
                </ProtectedRoute>
              }
            />

            {/* Root Redirect */}
            <Route path="/" element={<RootRedirect />} />

            {/* Protected Application Layout */}
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              {/* Admin Routes */}
              <Route
                path="/admin/dashboard"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <AdminDashboard />
                  </RoleGuard>
                }
              />
              <Route
                path="/admin/students"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <StudentManagement />
                  </RoleGuard>
                }
              />
              <Route
                path="/admin/faculty"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <FacultyManagement />
                  </RoleGuard>
                }
              />
              <Route
                path="/admin/departments"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <DepartmentManagement />
                  </RoleGuard>
                }
              />
              <Route
                path="/admin/subjects"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <SubjectManagement />
                  </RoleGuard>
                }
              />
              <Route
                path="/admin/classes"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <ClassManagement />
                  </RoleGuard>
                }
              />
              <Route
                path="/admin/attendance"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <AttendanceOverview />
                  </RoleGuard>
                }
              />
              <Route
                path="/admin/attendance/mark"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <AttendanceMarking />
                  </RoleGuard>
                }
              />
              <Route
                path="/admin/reports"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <ReportsAndAnalytics />
                  </RoleGuard>
                }
              />
              <Route
                path="/admin/accounts"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <AccountManagement />
                  </RoleGuard>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <RoleGuard allowedRoles={['admin']}>
                    <SettingsPage />
                  </RoleGuard>
                }
              />

              {/* Faculty Routes */}
              <Route
                path="/faculty/dashboard"
                element={
                  <RoleGuard allowedRoles={['faculty', 'admin']}>
                    <FacultyDashboard />
                  </RoleGuard>
                }
              />
              <Route
                path="/faculty/attendance/mark"
                element={
                  <RoleGuard allowedRoles={['faculty', 'admin']}>
                    <AttendanceMarking />
                  </RoleGuard>
                }
              />
              <Route
                path="/faculty/attendance/history"
                element={
                  <RoleGuard allowedRoles={['faculty', 'admin']}>
                    <AttendanceOverview />
                  </RoleGuard>
                }
              />
              <Route
                path="/faculty/reports"
                element={
                  <RoleGuard allowedRoles={['faculty', 'admin']}>
                    <ReportsAndAnalytics />
                  </RoleGuard>
                }
              />
              <Route
                path="/faculty/profile"
                element={
                  <RoleGuard allowedRoles={['faculty', 'admin']}>
                    <FacultyProfilePage />
                  </RoleGuard>
                }
              />

              {/* Student Routes */}
              <Route
                path="/student/dashboard"
                element={
                  <RoleGuard allowedRoles={['student']}>
                    <StudentDashboard />
                  </RoleGuard>
                }
              />
              <Route
                path="/student/attendance"
                element={
                  <RoleGuard allowedRoles={['student']}>
                    <StudentAttendanceHistory />
                  </RoleGuard>
                }
              />
              <Route
                path="/student/calendar"
                element={
                  <RoleGuard allowedRoles={['student']}>
                    <StudentCalendar />
                  </RoleGuard>
                }
              />
              <Route
                path="/student/profile"
                element={
                  <RoleGuard allowedRoles={['student']}>
                    <StudentProfilePage />
                  </RoleGuard>
                }
              />
              <Route
                path="/student/cr-attendance"
                element={
                  <RoleGuard allowedRoles={['student']}>
                    <AttendanceMarking />
                  </RoleGuard>
                }
              />
            </Route>

            {/* Catch-all fallback */}
            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
