import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      'axios',
      'lucide-react',
      'recharts',
      'react-hook-form',
      '@hookform/resolvers/zod',
      'zod',
    ],
  },
  server: {
    port: 3000,
    host: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        secure: false,
        timeout: 30000,
      },
    },
    warmup: {
      clientFiles: [
        './src/App.tsx',
        './src/pages/auth/LoginPage.tsx',
        './src/pages/admin/AdminDashboard.tsx',
        './src/pages/admin/StudentManagement.tsx',
        './src/pages/admin/FacultyManagement.tsx',
        './src/pages/admin/DepartmentManagement.tsx',
        './src/pages/admin/SubjectManagement.tsx',
        './src/pages/admin/ClassManagement.tsx',
        './src/pages/attendance/AttendanceMarking.tsx',
        './src/pages/attendance/AttendanceOverview.tsx',
        './src/pages/reports/ReportsAndAnalytics.tsx',
        './src/pages/settings/SettingsPage.tsx',
        './src/pages/faculty/FacultyDashboard.tsx',
        './src/pages/student/StudentDashboard.tsx',
      ],
    },
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-recharts': ['recharts'],
          'vendor-icons': ['lucide-react'],
          'vendor-forms': ['react-hook-form', '@hookform/resolvers', 'zod'],
        },
      },
    },
  },
});
