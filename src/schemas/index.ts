import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().min(2, 'Username, Roll No, or Faculty ID is required'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  rememberMe: z.boolean().optional(),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const studentSchema = z.object({
  fullName: z.string().min(3, 'Full name is required (min 3 chars)'),
  rollNumber: z.string().min(3, 'Roll number is required (e.g., 21CS001)').toUpperCase(),
  email: z.string().email('Valid email address is required'),
  phoneNumber: z.string().regex(/^[0-9+\-\s]{10,15}$/, 'Valid 10-digit phone number is required'),
  parentName: z.string().min(3, 'Parent or guardian name is required'),
  parentContactNumber: z.string().regex(/^[0-9+\-\s]{10,15}$/, 'Valid parent phone number is required'),
  departmentId: z.string().min(1, 'Please select a department'),
  academicYear: z.string().min(1, 'Academic year is required (e.g. 2024-2025)'),
  year: z.number().min(1).max(4, 'Year must be between 1 and 4'),
  section: z.string().min(1, 'Section is required (A, B, C)'),
  admissionYear: z.number().min(2018).max(2030),
  accountStatus: z.enum(['active', 'inactive', 'suspended']),
  isClassRepresentative: z.boolean().optional(),
  authorizedForCR: z.boolean().optional(),
});

export type StudentFormData = z.infer<typeof studentSchema>;

export const facultySchema = z.object({
  facultyId: z.string().min(3, 'Faculty ID is required (e.g., CSD0001)').toUpperCase(),
  fullName: z.string().min(3, 'Full name is required'),
  email: z.string().email('Valid email is required'),
  phoneNumber: z.string().regex(/^[0-9+\-\s]{10,15}$/, 'Valid 10-digit phone number required'),
  departmentId: z.string().min(1, 'Department is required'),
  designation: z.string().min(2, 'Designation is required'),
  qualification: z.string().min(2, 'Qualification is required'),
  accountStatus: z.enum(['active', 'inactive']),
});

export type FacultyFormData = z.infer<typeof facultySchema>;

export const departmentSchema = z.object({
  code: z.string().min(2).max(10, 'Code e.g., CSE, ECE').toUpperCase(),
  name: z.string().min(3, 'Department name is required'),
  headOfDepartment: z.string().min(3, 'Head of Department is required'),
  description: z.string().optional(),
});

export type DepartmentFormData = z.infer<typeof departmentSchema>;

export const subjectSchema = z.object({
  subjectCode: z.string().min(3, 'Subject code is required (e.g. CS501)').toUpperCase(),
  subjectName: z.string().min(3, 'Subject name is required'),
  departmentId: z.string().min(1, 'Department is required'),
  academicYear: z.string().min(1, 'Academic year is required'),
  semester: z.number().min(1).max(8),
  year: z.number().min(1).max(4),
  credits: z.number().min(1).max(10),
  type: z.enum(['Theory', 'Practical', 'Elective']),
  assignedFacultyId: z.string().optional(),
});

export type SubjectFormData = z.infer<typeof subjectSchema>;

export const classSchema = z.object({
  departmentId: z.string().min(1, 'Department is required'),
  year: z.number().min(1).max(4),
  section: z.string().min(1).max(5),
  academicYear: z.string().min(1, 'Academic year is required'),
  classTeacherId: z.string().optional(),
  classRepresentativeRollNo: z.string().optional(),
  crAuthorized: z.boolean().default(false),
  roomNumber: z.string().optional(),
});

export type ClassFormData = z.infer<typeof classSchema>;
