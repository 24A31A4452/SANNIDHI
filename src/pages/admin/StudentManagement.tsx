import React, { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Search,
  Plus,
  Upload,
  Filter,
  Trash2,
  Edit,
  Eye,
  CheckCircle,
  XCircle,
  Download,
  AlertTriangle,
  GraduationCap,
  Phone,
  Mail,
  User,
  Shield,
} from 'lucide-react';
import { Student, StudentFilter, AccountStatus } from '../../types/student';
import { Department } from '../../types/department';
import { studentApi } from '../../services/api/studentApi';
import { departmentApi } from '../../services/api/departmentApi';
import { studentSchema, StudentFormData } from '../../schemas';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { exportToCSV } from '../../utils/helpers';
import { getAttendanceStatusBadge } from '../../utils/attendanceCalculator';

export const StudentManagement: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState<boolean>(false);
  const [csvPreview, setCsvPreview] = useState<any[]>([]);

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 20;

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedDept, selectedYear, selectedSection, selectedStatus]);

  const totalPages = Math.max(1, Math.ceil(students.length / pageSize));
  const paginatedStudents = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return students.slice(start, start + pageSize);
  }, [students, currentPage, pageSize]);

  // Add/Edit Form
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<StudentFormData>({
    resolver: zodResolver(studentSchema),
    defaultValues: {
      fullName: '',
      rollNumber: '',
      email: '',
      phoneNumber: '',
      parentName: '',
      parentContactNumber: '',
      departmentId: '',
      academicYear: '2026-2027',
      year: 3,
      section: 'A',
      admissionYear: 2024,
      accountStatus: 'active',
      isClassRepresentative: false,
      authorizedForCR: false,
    },
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const filter: StudentFilter = {
        search: search.trim() || undefined,
        departmentId: selectedDept !== 'all' ? selectedDept : undefined,
        year: selectedYear !== 'all' ? Number(selectedYear) : undefined,
        section: selectedSection !== 'all' ? selectedSection : undefined,
        status: selectedStatus !== 'all' ? (selectedStatus as AccountStatus) : undefined,
      };
      const [stdData, deptData] = await Promise.all([
        studentApi.getAll(filter),
        departmentApi.getAll(),
      ]);
      setStudents(stdData);
      setDepartments(deptData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, selectedDept, selectedYear, selectedSection, selectedStatus]);

  const handleOpenAdd = () => {
    setEditingStudent(null);
    reset({
      fullName: '',
      rollNumber: '',
      email: '',
      phoneNumber: '',
      parentName: '',
      parentContactNumber: '',
      departmentId: departments[0]?.id || '',
      academicYear: '2026-2027',
      year: 3,
      section: 'A',
      admissionYear: 2024,
      accountStatus: 'active',
      isClassRepresentative: false,
      authorizedForCR: false,
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (student: Student) => {
    setEditingStudent(student);
    setValue('fullName', student.fullName);
    setValue('rollNumber', student.rollNumber);
    setValue('email', student.email);
    setValue('phoneNumber', student.phoneNumber);
    setValue('parentName', student.parentName);
    setValue('parentContactNumber', student.parentContactNumber);
    setValue('departmentId', student.departmentId);
    setValue('academicYear', student.academicYear);
    setValue('year', student.year);
    setValue('section', student.section);
    setValue('admissionYear', student.admissionYear);
    setValue('accountStatus', student.accountStatus);
    setValue('isClassRepresentative', student.isClassRepresentative || false);
    setValue('authorizedForCR', student.authorizedForCR || false);
    setIsAddModalOpen(true);
  };

  const onSaveStudent = async (data: StudentFormData) => {
    const dept = departments.find((d) => d.id === data.departmentId);
    const departmentName = dept ? dept.name : 'Engineering';

    if (editingStudent) {
      await studentApi.update(editingStudent.id, {
        ...data,
        departmentName,
      });
    } else {
      await studentApi.create({
        ...data,
        departmentName,
      });
    }
    setIsAddModalOpen(false);
    loadData();
  };

  const handleToggleStatus = async (student: Student) => {
    const newStatus: AccountStatus = student.accountStatus === 'active' ? 'inactive' : 'active';
    await studentApi.update(student.id, { accountStatus: newStatus });
    loadData();
  };

  const confirmDelete = async () => {
    if (studentToDelete) {
      await studentApi.delete(studentToDelete.id);
      setIsDeleteModalOpen(false);
      setStudentToDelete(null);
      loadData();
    }
  };

  const handleExportCSV = () => {
    const exportData = students.map((s) => ({
      'Roll Number': s.rollNumber,
      'Full Name': s.fullName,
      'Department': s.departmentName,
      'Year': s.year,
      'Section': s.section,
      'Email': s.email,
      'Phone': s.phoneNumber,
      'Parent Name': s.parentName,
      'Parent Contact': s.parentContactNumber,
      'Academic Year': s.academicYear,
      'Attendance Rate': `${s.attendancePercentage || 0}%`,
      'Status': s.accountStatus,
    }));
    exportToCSV('SANNIDHI _Students_Roster', exportData);
  };

  const handleDownloadSampleCsv = () => {
    const sample = [
      {
        fullName: 'Karan Mehra',
        rollNumber: '21CS020',
        email: 'karan.m@SANNIDHI .edu',
        phoneNumber: '9820011240',
        parentName: 'R. K. Mehra',
        parentContactNumber: '9820099899',
        departmentId: 'dept-cse',
        academicYear: '2024-2025',
        year: 3,
        section: 'A',
        admissionYear: 2021,
        accountStatus: 'active',
      },
    ];
    exportToCSV('SANNIDHI _Sample_Student_Import', sample);
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const lines = text.split('\n').filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        alert('CSV file must have headers and at least one student row.');
        return;
      }
      const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
      const parsed = lines.slice(1).map((line) => {
        const values = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
        const rowObj: any = {};
        headers.forEach((h, idx) => {
          rowObj[h] = values[idx] || '';
        });
        return rowObj;
      });
      setCsvPreview(parsed);
    };
    reader.readAsText(file);
  };

  const handleImportCsv = async () => {
    if (!csvPreview.length) return;
    const formatted: Omit<Student, 'id'>[] = csvPreview.map((item, idx) => {
      const dept = departments.find(
        (d) => d.id === item.departmentId || d.code.toLowerCase() === (item.department || '').toLowerCase()
      );
      return {
        fullName: item.fullName || `Student ${idx + 1}`,
        rollNumber: item.rollNumber || `ROLL-${Date.now()}-${idx}`,
        email: item.email || `std${idx}@SANNIDHI .edu`,
        phoneNumber: item.phoneNumber || '9876543210',
        parentName: item.parentName || 'Parent Name',
        parentContactNumber: item.parentContactNumber || '9876543211',
        departmentId: dept?.id || departments[0]?.id || 'dept-cse',
        departmentName: dept?.name || departments[0]?.name || 'Computer Science & Engineering',
        academicYear: item.academicYear || '2024-2025',
        year: Number(item.year) || 3,
        section: item.section || 'A',
        admissionYear: Number(item.admissionYear) || 2021,
        accountStatus: 'active',
        isClassRepresentative: false,
        authorizedForCR: false,
      };
    });

    await studentApi.bulkCreate(formatted);
    setIsCsvModalOpen(false);
    setCsvPreview([]);
    loadData();
  };

  return (
    <div className="space-y-6">
      {/* Title & Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
            Student Enrolment & Directory
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-0.5">
            Manage student registrations, academic cohorts, class representative privileges, and records.
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsCsvModalOpen(true)}
            leftIcon={<Upload className="w-4 h-4" />}
          >
            Bulk Import CSV
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenAdd}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Add Student
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <Card padding="sm" className="bg-white">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
          {/* Search Input */}
          <div className="relative md:col-span-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Roll No / Name..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          {/* Department Filter */}
          <div>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} - {d.name}
                </option>
              ))}
            </select>
          </div>

          {/* Year Filter */}
          <div>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              <option value="all">All Years</option>
              <option value="1">Year 1 (Freshman)</option>
              <option value="2">Year 2 (Sophomore)</option>
              <option value="3">Year 3 (Junior)</option>
              <option value="4">Year 4 (Senior)</option>
            </select>
          </div>

          {/* Section Filter */}
          <div>
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              <option value="all">All Sections</option>
              <option value="A">Section A</option>
              <option value="B">Section B</option>
              <option value="C">Section C</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Students Data Table */}
      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Roll Number</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-4">Dept / Year / Sec</th>
                <th className="py-3 px-4">Parent Details</th>
                <th className="py-3 px-4">Attendance Rate</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-400">
                    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Loading student records...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-400">
                    No students match the selected filter criteria.
                  </td>
                </tr>
              ) : (
                paginatedStudents.map((student) => {
                  const badgeInfo = getAttendanceStatusBadge(student.attendancePercentage || 0);
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4 font-mono font-bold text-blue-900">
                        {student.rollNumber}
                        {student.isClassRepresentative && (
                          <span className="ml-1.5 px-1.5 py-0.2 text-[9px] font-bold rounded bg-blue-100 text-blue-800 border border-blue-200">
                            CR
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        <div className="flex flex-col">
                          <span>{student.fullName}</span>
                          <span className="text-[10px] text-slate-400">{student.email}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        <span className="font-semibold text-slate-800">{student.departmentName.split(' ')[0]}</span>
                        <span className="text-slate-400"> • </span>
                        <span>Yr {student.year} - {student.section}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        <div>{student.parentName}</div>
                        <div className="text-[10px] text-slate-400">{student.parentContactNumber}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-800">
                            {student.attendancePercentage || 0}%
                          </span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded-full border ${
                              (student.totalClasses || 0) === 0
                                ? 'bg-slate-100 text-slate-600 border-slate-200'
                                : badgeInfo.className
                            }`}
                          >
                            {(student.totalClasses || 0) === 0 ? 'Not Started' : badgeInfo.label}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => handleToggleStatus(student)}
                          className="cursor-pointer group flex items-center gap-1.5"
                          title="Click to toggle status"
                        >
                          <Badge
                            variant={student.accountStatus === 'active' ? 'success' : 'danger'}
                            size="sm"
                            dot
                          >
                            {student.accountStatus}
                          </Badge>
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setViewingStudent(student)}
                            className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                            title="View Profile"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(student)}
                            className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                            title="Edit Student"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setStudentToDelete(student);
                              setIsDeleteModalOpen(true);
                            }}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                            title="Delete Student"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {!loading && students.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-slate-50/70 border-t border-slate-200 text-xs text-slate-600">
            <div>
              Showing <span className="font-semibold text-slate-900">{Math.min((currentPage - 1) * pageSize + 1, students.length)}</span> to{' '}
              <span className="font-semibold text-slate-900">{Math.min(currentPage * pageSize, students.length)}</span> of{' '}
              <span className="font-semibold text-slate-900">{students.length}</span> students
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="py-1 px-2.5 text-xs"
              >
                Previous
              </Button>
              <div className="flex items-center gap-1 px-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                  <button
                    key={pg}
                    onClick={() => setCurrentPage(pg)}
                    className={`w-7 h-7 rounded-lg text-xs font-semibold transition ${
                      currentPage === pg
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {pg}
                  </button>
                ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="py-1 px-2.5 text-xs"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Add / Edit Student Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title={editingStudent ? `Edit Student: ${editingStudent.rollNumber}` : 'Enroll New Student'}
        size="lg"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={isSubmitting}
              onClick={handleSubmit(onSaveStudent)}
            >
              {editingStudent ? 'Save Changes' : 'Enroll Student'}
            </Button>
          </>
        }
      >
        <form className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Full Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              placeholder="e.g. Aarav Sharma"
              {...register('fullName')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 focus:ring-1 focus:ring-blue-600"
            />
            {errors.fullName && <p className="text-[11px] text-rose-600 mt-0.5">{errors.fullName.message}</p>}
          </div>

          {/* Roll Number */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Roll Number *</label>
            <input
              type="text"
              placeholder="e.g. 21CS001"
              {...register('rollNumber')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 uppercase font-mono focus:ring-1 focus:ring-blue-600"
            />
            {errors.rollNumber && <p className="text-[11px] text-rose-600 mt-0.5">{errors.rollNumber.message}</p>}
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
            <input
              type="email"
              placeholder="student@SANNIDHI .edu"
              {...register('email')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 focus:ring-1 focus:ring-blue-600"
            />
            {errors.email && <p className="text-[11px] text-rose-600 mt-0.5">{errors.email.message}</p>}
          </div>

          {/* Phone Number */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
            <input
              type="text"
              placeholder="10-digit mobile number"
              {...register('phoneNumber')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 focus:ring-1 focus:ring-blue-600"
            />
            {errors.phoneNumber && <p className="text-[11px] text-rose-600 mt-0.5">{errors.phoneNumber.message}</p>}
          </div>

          {/* Parent Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Parent / Guardian Name *</label>
            <input
              type="text"
              placeholder="Parent full name"
              {...register('parentName')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 focus:ring-1 focus:ring-blue-600"
            />
            {errors.parentName && <p className="text-[11px] text-rose-600 mt-0.5">{errors.parentName.message}</p>}
          </div>

          {/* Parent Contact */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Parent Contact Number *</label>
            <input
              type="text"
              placeholder="10-digit mobile number"
              {...register('parentContactNumber')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 focus:ring-1 focus:ring-blue-600"
            />
            {errors.parentContactNumber && <p className="text-[11px] text-rose-600 mt-0.5">{errors.parentContactNumber.message}</p>}
          </div>

          {/* Department */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Department *</label>
            <select
              {...register('departmentId')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 bg-white focus:ring-1 focus:ring-blue-600"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          {/* Academic Year */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Academic Year *</label>
            <input
              type="text"
              placeholder="2024-2025"
              {...register('academicYear')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 focus:ring-1 focus:ring-blue-600"
            />
          </div>

          {/* Year & Section */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Year (1-4) *</label>
              <select
                {...register('year', { valueAsNumber: true })}
                className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 bg-white"
              >
                <option value={1}>Year 1</option>
                <option value={2}>Year 2</option>
                <option value={3}>Year 3</option>
                <option value={4}>Year 4</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Section *</label>
              <input
                type="text"
                placeholder="A"
                {...register('section')}
                className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 uppercase"
              />
            </div>
          </div>

          {/* Admission Year & Status */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admission Year *</label>
              <input
                type="number"
                {...register('admissionYear', { valueAsNumber: true })}
                className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                {...register('accountStatus')}
                className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 bg-white"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>

          {/* Class Representative Checkboxes */}
          <div className="md:col-span-2 pt-2 border-t border-slate-100 flex items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                {...register('isClassRepresentative')}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
              />
              <span className="text-xs font-medium text-slate-700">Designated Class Representative (CR)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                {...register('authorizedForCR')}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
              />
              <span className="text-xs font-medium text-slate-700">Authorize CR Attendance Taking</span>
            </label>
          </div>
        </form>
      </Modal>

      {/* Student Profile Modal */}
      <Modal
        isOpen={!!viewingStudent}
        onClose={() => setViewingStudent(null)}
        title="Student Academic Profile"
        size="md"
        footer={
          <Button variant="primary" size="sm" onClick={() => setViewingStudent(null)}>
            Close Profile
          </Button>
        }
      >
        {viewingStudent && (
          <div className="space-y-4">
            <div className="flex items-center gap-3.5 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
              <div className="w-12 h-12 rounded-full bg-blue-900 text-white flex items-center justify-center font-bold text-base shrink-0 shadow">
                {viewingStudent.fullName.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">{viewingStudent.fullName}</h3>
                <p className="text-xs font-mono font-semibold text-blue-700">{viewingStudent.rollNumber}</p>
                <p className="text-xs text-slate-500">{viewingStudent.departmentName}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-white p-3 border rounded-lg">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Cohort & Section</span>
                <span className="font-semibold text-slate-800">
                  Year {viewingStudent.year} • Section {viewingStudent.section}
                </span>
              </div>
              <div className="bg-white p-3 border rounded-lg">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Attendance Rate</span>
                <span className="font-bold text-emerald-700">
                  {viewingStudent.attendancePercentage || 0}% ({viewingStudent.attendedClasses || 0}/{viewingStudent.totalClasses || 0} classes)
                </span>
              </div>
              <div className="bg-white p-3 border rounded-lg">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Student Contact</span>
                <span className="text-slate-700">{viewingStudent.phoneNumber}</span>
              </div>
              <div className="bg-white p-3 border rounded-lg">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Parent Contact</span>
                <span className="text-slate-700">
                  {viewingStudent.parentName} ({viewingStudent.parentContactNumber})
                </span>
              </div>
            </div>

            {viewingStudent.isClassRepresentative && (
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-700 shrink-0" />
                <span>
                  Designated Class Representative for Year {viewingStudent.year} Section {viewingStudent.section}.
                  {viewingStudent.authorizedForCR ? ' Authorized to record roll call.' : ' Attendance privileges pending admin authorization.'}
                </span>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Confirm Student Deletion"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={confirmDelete}>
              Confirm Delete
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3 py-2">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-600 leading-relaxed">
            Are you sure you want to permanently delete student{' '}
            <strong className="text-slate-900">
              {studentToDelete?.fullName} ({studentToDelete?.rollNumber})
            </strong>
            ? This action cannot be undone.
          </div>
        </div>
      </Modal>

      {/* Bulk CSV Import Modal */}
      <Modal
        isOpen={isCsvModalOpen}
        onClose={() => {
          setIsCsvModalOpen(false);
          setCsvPreview([]);
        }}
        title="Bulk Student CSV Import"
        size="lg"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setIsCsvModalOpen(false);
                setCsvPreview([]);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!csvPreview.length}
              onClick={handleImportCsv}
            >
              Import {csvPreview.length} Students
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs">
            <div>
              <p className="font-semibold text-slate-800">CSV Structure Requirement:</p>
              <p className="text-slate-500 text-[11px]">
                Must include: fullName, rollNumber, email, phoneNumber, parentName, parentContactNumber, departmentId, year, section
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadSampleCsv}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              Download Sample CSV
            </Button>
          </div>

          <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center">
            <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs text-slate-700 font-medium">Select a CSV file to parse and preview</p>
            <input
              type="file"
              accept=".csv"
              onChange={handleCsvFileUpload}
              className="mt-3 block mx-auto text-xs text-slate-500 file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>

          {csvPreview.length > 0 && (
            <div className="mt-4">
              <h4 className="text-xs font-semibold text-slate-800 mb-2">
                Parsed Rows Preview ({csvPreview.length} records ready):
              </h4>
              <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-lg">
                <table className="w-full text-[11px] text-left">
                  <thead className="bg-slate-100 sticky top-0 text-slate-700">
                    <tr>
                      <th className="py-2 px-3">Roll No</th>
                      <th className="py-2 px-3">Name</th>
                      <th className="py-2 px-3">Email</th>
                      <th className="py-2 px-3">Year/Sec</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {csvPreview.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="py-1.5 px-3 font-mono font-bold">{row.rollNumber}</td>
                        <td className="py-1.5 px-3">{row.fullName}</td>
                        <td className="py-1.5 px-3">{row.email}</td>
                        <td className="py-1.5 px-3">
                          Yr {row.year} - {row.section}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
