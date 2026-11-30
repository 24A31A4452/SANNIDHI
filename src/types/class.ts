export interface ClassSection {
  id: string;
  departmentId: string;
  departmentName: string;
  year: number; // 1, 2, 3, 4
  section: string; // 'A', 'B', 'C'
  academicYear: string; // "2024-2025"
  classTeacherId?: string;
  classTeacherName?: string;
  classRepresentativeRollNo?: string;
  classRepresentativeName?: string;
  girlsRepresentativeRollNo?: string;
  girlsRepresentativeName?: string;
  grAuthorized?: boolean;
  studentCount: number;
  roomNumber?: string;
  crAuthorized: boolean;
}
