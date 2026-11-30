import { Router } from 'express';
import { authController } from '../controllers/authController';
import { studentController } from '../controllers/studentController';
import { facultyController } from '../controllers/facultyController';
import { departmentController } from '../controllers/departmentController';
import { subjectController } from '../controllers/subjectController';
import { classController } from '../controllers/classController';
import { attendanceController } from '../controllers/attendanceController';
import { reportController } from '../controllers/reportController';
import { accountController } from '../controllers/accountController';
import { settingsController } from '../controllers/settingsController';
import { dashboardController } from '../controllers/dashboardController';
import { authMiddleware, roleGuard } from '../middleware/authMiddleware';

const router = Router();

// --- Dashboard Fast Aggregate Routes ---
router.get('/dashboard/stats', dashboardController.getStats);

// --- Auth Routes ---
router.post('/auth/login', authController.login);
router.get('/auth/me', authMiddleware, authController.getCurrentUser);
router.get('/auth/masked-email', authController.getMaskedEmail);
router.post('/auth/send-otp', authController.sendOtp);
router.post('/auth/verify-otp-change-password', authController.verifyOtpAndChangePassword);
router.post('/auth/first-time-change-password', authMiddleware, authController.firstTimeChangePassword);
router.post('/auth/logout', authController.logout);
router.post('/auth/change-password', authMiddleware, authController.changePassword);

// --- Students Routes ---
router.get('/students', studentController.getAll);
router.get('/students/:id', studentController.getById);
router.post('/students', authMiddleware, roleGuard(['admin']), studentController.create);
router.post('/students/bulk', authMiddleware, roleGuard(['admin']), studentController.bulkCreate);
router.put('/students/:id', authMiddleware, roleGuard(['admin']), studentController.update);
router.delete('/students/:id', authMiddleware, roleGuard(['admin']), studentController.delete);

// --- Faculty Routes ---
router.get('/faculty', facultyController.getAll);
router.post('/faculty', authMiddleware, roleGuard(['admin']), facultyController.create);
router.put('/faculty/:id', authMiddleware, roleGuard(['admin']), facultyController.update);
router.delete('/faculty/:id', authMiddleware, roleGuard(['admin']), facultyController.delete);

// --- Department Routes ---
router.get('/departments', departmentController.getAll);
router.post('/departments', authMiddleware, roleGuard(['admin']), departmentController.create);
router.put('/departments/:id', authMiddleware, roleGuard(['admin']), departmentController.update);
router.delete('/departments/:id', authMiddleware, roleGuard(['admin']), departmentController.delete);

// --- Subject Routes ---
router.get('/subjects', subjectController.getAll);
router.post('/subjects', authMiddleware, roleGuard(['admin']), subjectController.create);
router.put('/subjects/:id', authMiddleware, roleGuard(['admin']), subjectController.update);
router.delete('/subjects/:id', authMiddleware, roleGuard(['admin']), subjectController.delete);

// --- Class Routes ---
router.get('/classes', classController.getAll);
router.post('/classes', authMiddleware, roleGuard(['admin']), classController.create);
router.put('/classes/:id', authMiddleware, roleGuard(['admin']), classController.update);
router.delete('/classes/:id', authMiddleware, roleGuard(['admin']), classController.delete);

// --- Attendance Routes ---
router.get('/attendance', attendanceController.getRecords);
router.get('/attendance/check-duplicate', attendanceController.checkDuplicate);
router.post('/attendance', authMiddleware, attendanceController.saveAttendance);
router.post('/attendance/reset', attendanceController.resetAllAttendance);
router.get('/attendance/reset', attendanceController.resetAllAttendance);

// --- Reports Routes ---
router.get('/reports/analytics', reportController.getAnalytics);
router.get('/reports/daily', reportController.getDailyReport);
router.get('/reports/students', reportController.getStudentReport);
router.get('/reports/subjects', reportController.getSubjectReport);

// --- Accounts Routes ---
router.get('/accounts', authMiddleware, roleGuard(['admin']), accountController.getAll);
router.post('/accounts', authMiddleware, roleGuard(['admin']), accountController.create);
router.patch('/accounts/:id/status', authMiddleware, roleGuard(['admin']), accountController.updateStatus);
router.post('/accounts/:id/reset-password', authMiddleware, roleGuard(['admin']), accountController.resetPassword);

// --- Settings Routes ---
router.get('/settings', settingsController.getSettings);
router.put('/settings', authMiddleware, roleGuard(['admin']), settingsController.updateSettings);

export default router;
