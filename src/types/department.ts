export interface Department {
  id: string;
  code: string; // "CSE", "ECE", "MECH", "CIVIL", "IT"
  name: string; // "Computer Science & Engineering"
  description?: string;
  headOfDepartment: string;
  studentCount: number;
  facultyCount: number;
  totalClasses: number;
  createdAt: string;
}
