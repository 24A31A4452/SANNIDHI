import {
  INITIAL_DEPARTMENTS,
  INITIAL_FACULTY,
  INITIAL_SUBJECTS,
  INITIAL_CLASSES,
  INITIAL_STUDENTS,
  INITIAL_ACCOUNTS,
  INITIAL_SETTINGS,
  generateInitialAttendance,
} from './data';
import { Department } from '../types/department';
import { Subject } from '../types/subject';
import { ClassSection } from '../types/class';
import { Faculty } from '../types/faculty';
import { Student, StudentFilter } from '../types/student';
import { AttendanceRecord, MarkAttendancePayload } from '../types/attendance';
import { UserAccount, CreateAccountPayload } from '../types/account';
import { SystemSettings } from '../types/settings';
import { calculateRatioPercentage } from '../utils/attendanceCalculator';

const STORAGE_KEY_PREFIX = 'SANNIDHI _mock_data_';

function loadFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PREFIX + key);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_PREFIX + key, JSON.stringify(defaultValue));
      return defaultValue;
    }
    return JSON.parse(raw);
  } catch {
    return defaultValue;
  }
}

function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(STORAGE_KEY_PREFIX + key, JSON.stringify(value));
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
  }
}

class MockDataStore {
  private departments: Department[];
  private faculty: Faculty[];
  private subjects: Subject[];
  private classes: ClassSection[];
  private students: Student[];
  private attendanceRecords: AttendanceRecord[];
  private accounts: UserAccount[];
  private settings: SystemSettings;

  constructor() {
    this.departments = loadFromStorage('departments', INITIAL_DEPARTMENTS);
    this.faculty = loadFromStorage('faculty', INITIAL_FACULTY);
    this.subjects = loadFromStorage('subjects', INITIAL_SUBJECTS);
    this.classes = loadFromStorage('classes', INITIAL_CLASSES);
    const loadedStudents = loadFromStorage('students', INITIAL_STUDENTS);
    this.students = loadedStudents.map((s) => ({
      ...s,
      totalClasses: 0,
      attendedClasses: 0,
      attendancePercentage: 0.0,
    }));
    this.attendanceRecords = [];
    try {
      localStorage.removeItem(STORAGE_KEY_PREFIX + 'attendance');
    } catch {}
    this.accounts = loadFromStorage('accounts', INITIAL_ACCOUNTS);
    this.settings = loadFromStorage('settings', INITIAL_SETTINGS);
  }

  // --- Departments ---
  getDepartments(): Department[] {
    return [...this.departments];
  }

  addDepartment(dept: Omit<Department, 'id' | 'studentCount' | 'facultyCount' | 'totalClasses' | 'createdAt'>): Department {
    const newDept: Department = {
      ...dept,
      id: `dept-${dept.code.toLowerCase()}-${Date.now()}`,
      studentCount: 0,
      facultyCount: 0,
      totalClasses: 0,
      createdAt: new Date().toISOString().split('T')[0],
    };
    this.departments.push(newDept);
    saveToStorage('departments', this.departments);
    return newDept;
  }

  updateDepartment(id: string, updates: Partial<Department>): Department {
    const index = this.departments.findIndex((d) => d.id === id);
    if (index === -1) throw new Error('Department not found');
    this.departments[index] = { ...this.departments[index], ...updates };
    saveToStorage('departments', this.departments);
    return this.departments[index];
  }

  deleteDepartment(id: string): void {
    this.departments = this.departments.filter((d) => d.id !== id);
    saveToStorage('departments', this.departments);
  }

  // --- Faculty ---
  getFaculty(): Faculty[] {
    return [...this.faculty];
  }

  addFaculty(facultyData: Omit<Faculty, 'id' | 'assignedClasses'> & { assignedClasses?: any[] }): Faculty {
    const newFaculty: Faculty = {
      ...facultyData,
      id: `fac-${Date.now()}`,
      assignedClasses: facultyData.assignedClasses || [],
    };
    this.faculty.push(newFaculty);
    saveToStorage('faculty', this.faculty);
    return newFaculty;
  }

  updateFaculty(id: string, updates: Partial<Faculty>): Faculty {
    const index = this.faculty.findIndex((f) => f.id === id);
    if (index === -1) throw new Error('Faculty member not found');
    this.faculty[index] = { ...this.faculty[index], ...updates };
    saveToStorage('faculty', this.faculty);
    return this.faculty[index];
  }

  deleteFaculty(id: string): void {
    this.faculty = this.faculty.filter((f) => f.id !== id);
    saveToStorage('faculty', this.faculty);
  }

  // --- Subjects ---
  getSubjects(): Subject[] {
    return [...this.subjects];
  }

  addSubject(subjectData: Omit<Subject, 'id'>): Subject {
    const newSub: Subject = {
      ...subjectData,
      id: `sub-${subjectData.subjectCode.toLowerCase()}-${Date.now()}`,
    };
    this.subjects.push(newSub);
    saveToStorage('subjects', this.subjects);
    return newSub;
  }

  updateSubject(id: string, updates: Partial<Subject>): Subject {
    const index = this.subjects.findIndex((s) => s.id === id);
    if (index === -1) throw new Error('Subject not found');
    this.subjects[index] = { ...this.subjects[index], ...updates };
    saveToStorage('subjects', this.subjects);
    return this.subjects[index];
  }

  deleteSubject(id: string): void {
    this.subjects = this.subjects.filter((s) => s.id !== id);
    saveToStorage('subjects', this.subjects);
  }

  // --- Classes ---
  getClasses(): ClassSection[] {
    return [...this.classes];
  }

  addClass(classData: Omit<ClassSection, 'id' | 'studentCount'>): ClassSection {
    const newClass: ClassSection = {
      ...classData,
      id: `cls-${classData.departmentId}-${classData.year}${classData.section}-${Date.now()}`,
      studentCount: 0,
    };
    this.classes.push(newClass);
    saveToStorage('classes', this.classes);
    return newClass;
  }

  updateClass(id: string, updates: Partial<ClassSection>): ClassSection {
    const index = this.classes.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('Class not found');
    this.classes[index] = { ...this.classes[index], ...updates };
    saveToStorage('classes', this.classes);
    return this.classes[index];
  }

  deleteClass(id: string): void {
    this.classes = this.classes.filter((c) => c.id !== id);
    saveToStorage('classes', this.classes);
  }

  // --- Students ---
  getStudents(filter?: StudentFilter): Student[] {
    let result = [...this.students];
    if (!filter) return result;

    if (filter.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.rollNumber.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q)
      );
    }
    if (filter.departmentId && filter.departmentId !== 'all') {
      result = result.filter((s) => s.departmentId === filter.departmentId);
    }
    if (filter.year && filter.year !== 'all') {
      result = result.filter((s) => s.year === Number(filter.year));
    }
    if (filter.section && filter.section !== 'all') {
      result = result.filter((s) => s.section.toUpperCase() === filter.section?.toUpperCase());
    }
    if (filter.status && filter.status !== 'all') {
      result = result.filter((s) => s.accountStatus === filter.status);
    }
    return result;
  }

  getStudentById(id: string): Student | undefined {
    return this.students.find((s) => s.id === id || s.rollNumber.toLowerCase() === id.toLowerCase());
  }

  addStudent(studentData: Omit<Student, 'id' | 'attendancePercentage' | 'totalClasses' | 'attendedClasses'>): Student {
    const newStudent: Student = {
      ...studentData,
      id: `std-${Date.now()}`,
      attendancePercentage: 100.0,
      totalClasses: 0,
      attendedClasses: 0,
    };
    this.students.push(newStudent);
    saveToStorage('students', this.students);
    return newStudent;
  }

  bulkAddStudents(studentsData: Omit<Student, 'id' | 'attendancePercentage' | 'totalClasses' | 'attendedClasses'>[]): Student[] {
    const created: Student[] = [];
    studentsData.forEach((s, idx) => {
      const newStudent: Student = {
        ...s,
        id: `std-${Date.now()}-${idx}`,
        attendancePercentage: 100.0,
        totalClasses: 0,
        attendedClasses: 0,
      };
      this.students.push(newStudent);
      created.push(newStudent);
    });
    saveToStorage('students', this.students);
    return created;
  }

  updateStudent(id: string, updates: Partial<Student>): Student {
    const index = this.students.findIndex((s) => s.id === id);
    if (index === -1) throw new Error('Student not found');
    this.students[index] = { ...this.students[index], ...updates };
    saveToStorage('students', this.students);
    return this.students[index];
  }

  deleteStudent(id: string): void {
    this.students = this.students.filter((s) => s.id !== id);
    saveToStorage('students', this.students);
  }

  // --- Attendance ---
  getAttendanceRecords(filter?: any): AttendanceRecord[] {
    let result = [...this.attendanceRecords];
    if (!filter) return result;

    if (filter.departmentId) {
      result = result.filter((r) => r.departmentId === filter.departmentId);
    }
    if (filter.year) {
      result = result.filter((r) => r.year === Number(filter.year));
    }
    if (filter.section) {
      result = result.filter((r) => r.section === filter.section);
    }
    if (filter.subjectId) {
      result = result.filter((r) => r.subjectId === filter.subjectId);
    }
    if (filter.date) {
      result = result.filter((r) => r.date === filter.date);
    }
    if (filter.period) {
      result = result.filter((r) => r.period === Number(filter.period));
    }
    return result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  findDuplicateAttendance(params: {
    departmentId: string;
    year: number;
    section: string;
    subjectId: string;
    date: string;
    period: number;
  }): AttendanceRecord | undefined {
    return this.attendanceRecords.find(
      (r) =>
        r.departmentId === params.departmentId &&
        r.year === params.year &&
        r.section === params.section &&
        r.subjectId === params.subjectId &&
        r.date === params.date &&
        r.period === params.period
    );
  }

  saveAttendance(
    payload: MarkAttendancePayload,
    markedBy: { userId: string; name: string; role: 'admin' | 'faculty' | 'cr' }
  ): AttendanceRecord {
    const dept = this.departments.find((d) => d.id === payload.departmentId);
    const subj = this.subjects.find((s) => s.id === payload.subjectId);

    const existingIndex = this.attendanceRecords.findIndex(
      (r) =>
        r.departmentId === payload.departmentId &&
        r.year === payload.year &&
        r.section === payload.section &&
        r.subjectId === payload.subjectId &&
        r.date === payload.date &&
        r.period === payload.period
    );

    const entries = payload.records.map((rec) => {
      const student = this.students.find((s) => s.id === rec.studentId);
      return {
        studentId: rec.studentId,
        rollNumber: student?.rollNumber || '',
        studentName: student?.fullName || 'Unknown',
        status: rec.status,
        remarks: rec.remarks,
      };
    });

    const presentCount = entries.filter((e) => e.status === 'present').length;
    const absentCount = entries.filter((e) => e.status === 'absent').length;
    const total = entries.length;
    const pct = total > 0 ? Number(((presentCount / total) * 100).toFixed(1)) : 0;

    const record: AttendanceRecord = {
      id: existingIndex >= 0 ? this.attendanceRecords[existingIndex].id : `att-${Date.now()}`,
      departmentId: payload.departmentId,
      departmentName: dept?.name || 'Department',
      academicYear: payload.academicYear,
      year: payload.year,
      section: payload.section,
      subjectId: payload.subjectId,
      subjectName: subj?.subjectName || 'Subject',
      subjectCode: subj?.subjectCode || 'SUB',
      date: payload.date,
      period: payload.period,
      markedByUserId: markedBy.userId,
      markedByName: markedBy.name,
      markedByRole: markedBy.role,
      totalStudents: total,
      presentCount,
      absentCount,
      attendancePercentage: pct,
      entries,
      timestamp: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      this.attendanceRecords[existingIndex] = record;
    } else {
      this.attendanceRecords.unshift(record);
    }
    saveToStorage('attendance', this.attendanceRecords);

    // Update aggregate student statistics
    this.recalculateStudentStats();

    return record;
  }

  private recalculateStudentStats(): void {
    const studentMap: Record<string, { total: number; attended: number }> = {};
    this.students.forEach((s) => {
      studentMap[s.id] = { total: 0, attended: 0 };
    });

    this.attendanceRecords.forEach((rec) => {
      rec.entries.forEach((entry) => {
        if (!studentMap[entry.studentId]) {
          studentMap[entry.studentId] = { total: 0, attended: 0 };
        }
        studentMap[entry.studentId].total += 1;
        if (entry.status === 'present') {
          studentMap[entry.studentId].attended += 1;
        }
      });
    });

    this.students = this.students.map((s) => {
      const stats = studentMap[s.id] || { total: 0, attended: 0 };
      const pct = stats.total > 0 ? calculateRatioPercentage(stats.attended, stats.total) : 100;
      return {
        ...s,
        totalClasses: stats.total,
        attendedClasses: stats.attended,
        attendancePercentage: pct,
      };
    });

    saveToStorage('students', this.students);
  }

  // --- Accounts ---
  getAccounts(): UserAccount[] {
    return [...this.accounts];
  }

  createAccount(payload: CreateAccountPayload): UserAccount {
    const newAcc: UserAccount = {
      id: `acc-${Date.now()}`,
      username: payload.username,
      name: payload.name,
      email: payload.email,
      role: payload.role,
      departmentId: payload.departmentId,
      status: 'active',
      isFirstLogin: true,
      mustChangePassword: true,
      createdAt: new Date().toISOString().split('T')[0],
      associatedId: payload.associatedId,
    };
    this.accounts.push(newAcc);
    saveToStorage('accounts', this.accounts);
    return newAcc;
  }

  updateAccountStatus(id: string, status: 'active' | 'inactive'): UserAccount {
    const acc = this.accounts.find((a) => a.id === id);
    if (!acc) throw new Error('Account not found');
    acc.status = status;
    saveToStorage('accounts', this.accounts);
    return acc;
  }

  resetPassword(id: string, forceNextReset: boolean = true): void {
    const acc = this.accounts.find((a) => a.id === id);
    if (!acc) throw new Error('Account not found');
    acc.mustChangePassword = forceNextReset;
    saveToStorage('accounts', this.accounts);
  }

  // --- Settings ---
  getSettings(): SystemSettings {
    return { ...this.settings };
  }

  updateSettings(updates: Partial<SystemSettings>): SystemSettings {
    this.settings = { ...this.settings, ...updates };
    saveToStorage('settings', this.settings);
    return this.settings;
  }

  resetAllDemoData(): void {
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'departments');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'faculty');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'subjects');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'classes');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'students');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'attendance');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'accounts');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'settings');
    this.departments = INITIAL_DEPARTMENTS;
    this.faculty = INITIAL_FACULTY;
    this.subjects = INITIAL_SUBJECTS;
    this.classes = INITIAL_CLASSES;
    this.students = INITIAL_STUDENTS;
    this.attendanceRecords = generateInitialAttendance();
    this.accounts = INITIAL_ACCOUNTS;
    this.settings = INITIAL_SETTINGS;
  }
}

export const mockStore = new MockDataStore();
