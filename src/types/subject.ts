export interface Subject {
  id: string;
  subjectCode: string; // "CS501"
  subjectName: string; // "Data Structures & Algorithms"
  departmentId: string;
  departmentName: string;
  academicYear: string; // "2024-2025"
  semester: number; // 1 to 8
  year: number; // 1 to 4
  credits: number;
  type: 'Theory' | 'Practical' | 'Elective';
  assignedFacultyId?: string;
  assignedFacultyName?: string;
}
