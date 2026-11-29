export interface FacultyAssignedClass {
  departmentId: string;
  departmentName: string;
  year: number;
  section: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
}

export interface Faculty {
  id: string;
  facultyId: string; // e.g., "FAC-CS-01"
  fullName: string;
  email: string;
  phoneNumber: string;
  departmentId: string;
  departmentName: string;
  designation: string; // "Associate Professor", "Professor", "Assistant Professor"
  qualification: string; // "M.Tech, Ph.D"
  assignedSubjects: string[]; // subjectIds
  assignedClasses: FacultyAssignedClass[];
  accountStatus: 'active' | 'inactive';
  joiningDate: string;
  avatar?: string;
}

export interface FacultyFilter {
  search?: string;
  departmentId?: string;
  status?: 'active' | 'inactive' | 'all';
}
