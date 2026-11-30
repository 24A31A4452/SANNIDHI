import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Search,
  Plus,
  Trash2,
  Edit,
  Eye,
  BookOpen,
  User,
  Phone,
  Mail,
  Building2,
  Layers,
  GraduationCap,
  Calendar,
} from 'lucide-react';
import { Faculty, FacultyFilter, FacultyAssignedClass } from '../../types/faculty';
import { Department } from '../../types/department';
import { Subject } from '../../types/subject';
import { ClassSection } from '../../types/class';
import { facultyApi } from '../../services/api/facultyApi';
import { departmentApi } from '../../services/api/departmentApi';
import { subjectApi } from '../../services/api/subjectApi';
import { classApi } from '../../services/api/classApi';
import { facultySchema, FacultyFormData } from '../../schemas';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';

export const FacultyManagement: React.FC = () => {
  const [facultyList, setFacultyList] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classList, setClassList] = useState<ClassSection[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [editingFaculty, setEditingFaculty] = useState<Faculty | null>(null);
  const [viewingFaculty, setViewingFaculty] = useState<Faculty | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [facultyToDelete, setFacultyToDelete] = useState<Faculty | null>(null);

  // Assignment Modal
  const [assigningFaculty, setAssigningFaculty] = useState<Faculty | null>(null);
  const [assignedClassesDraft, setAssignedClassesDraft] = useState<FacultyAssignedClass[]>([]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FacultyFormData>({
    resolver: zodResolver(facultySchema),
    defaultValues: {
      facultyId: '',
      fullName: '',
      email: '',
      phoneNumber: '',
      departmentId: '',
      designation: 'Associate Professor',
      qualification: 'M.Tech, Ph.D',
      accountStatus: 'active',
    },
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const filter: FacultyFilter = {
        search: search.trim() || undefined,
        departmentId: selectedDept !== 'all' ? selectedDept : undefined,
        status: selectedStatus !== 'all' ? (selectedStatus as any) : undefined,
      };
      const [facData, deptData, subData, clsData] = await Promise.all([
        facultyApi.getAll(filter),
        departmentApi.getAll(),
        subjectApi.getAll(),
        classApi.getAll(),
      ]);
      setFacultyList(facData);
      setDepartments(deptData);
      setSubjects(subData);
      setClassList(clsData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, selectedDept, selectedStatus]);

  const handleOpenAdd = () => {
    setEditingFaculty(null);
    reset({
      facultyId: `FAC${new Date().getFullYear()}${String(facultyList.length + 1).padStart(3, '0')}`,
      fullName: '',
      email: '',
      phoneNumber: '',
      departmentId: departments[0]?.id || '',
      designation: 'Assistant Professor',
      qualification: 'M.Tech',
      accountStatus: 'active',
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (faculty: Faculty) => {
    setEditingFaculty(faculty);
    setValue('facultyId', faculty.facultyId);
    setValue('fullName', faculty.fullName);
    setValue('email', faculty.email);
    setValue('phoneNumber', faculty.phoneNumber);
    setValue('departmentId', faculty.departmentId);
    setValue('designation', faculty.designation);
    setValue('qualification', faculty.qualification);
    setValue('accountStatus', faculty.accountStatus);
    setIsAddModalOpen(true);
  };

  const onSaveFaculty = async (data: FacultyFormData) => {
    const dept = departments.find((d) => d.id === data.departmentId);
    const departmentName = dept ? dept.name : 'Engineering';

    if (editingFaculty) {
      await facultyApi.update(editingFaculty.id, {
        ...data,
        departmentName,
      });
    } else {
      await facultyApi.create({
        ...data,
        departmentName,
        assignedSubjects: [],
        assignedClasses: [],
        joiningDate: new Date().toISOString().split('T')[0],
      });
    }
    setIsAddModalOpen(false);
    loadData();
  };

  const handleToggleStatus = async (faculty: Faculty) => {
    const newStatus = faculty.accountStatus === 'active' ? 'inactive' : 'active';
    await facultyApi.update(faculty.id, { accountStatus: newStatus });
    loadData();
  };

  const confirmDelete = async () => {
    if (facultyToDelete) {
      await facultyApi.delete(facultyToDelete.id);
      setIsDeleteModalOpen(false);
      setFacultyToDelete(null);
      loadData();
    }
  };

  const handleOpenAssignClasses = (faculty: Faculty) => {
    setAssigningFaculty(faculty);
    setAssignedClassesDraft([...(faculty.assignedClasses || [])]);
  };

  const handleAddAssignment = () => {
    if (!assigningFaculty) return;
    const availableClass = classList.find((c) => c.departmentId === assigningFaculty.departmentId) || classList[0];
    const availableSub = subjects.find((s) => s.departmentId === assigningFaculty.departmentId) || subjects[0];

    const newAssignment: FacultyAssignedClass = {
      departmentId: availableClass?.departmentId || assigningFaculty.departmentId,
      departmentName: availableClass?.departmentName || assigningFaculty.departmentName,
      year: availableClass?.year || 3,
      section: availableClass?.section || 'A',
      subjectId: availableSub?.id || 'sub-1',
      subjectName: availableSub?.subjectName || 'Subject Course',
      subjectCode: availableSub?.subjectCode || 'SUB101',
    };
    setAssignedClassesDraft([...assignedClassesDraft, newAssignment]);
  };

  const handleRemoveAssignment = (index: number) => {
    const updated = [...assignedClassesDraft];
    updated.splice(index, 1);
    setAssignedClassesDraft(updated);
  };

  const handleSaveAssignments = async () => {
    if (!assigningFaculty) return;
    const subjectIds = Array.from(new Set(assignedClassesDraft.map((c) => c.subjectId)));
    await facultyApi.update(assigningFaculty.id, {
      assignedClasses: assignedClassesDraft,
      assignedSubjects: subjectIds,
    });
    setAssigningFaculty(null);
    loadData();
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
            Faculty Directory & Course Assignments
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-0.5">
            Manage academic staff profiles, department mappings, and assigned course sections.
          </p>
        </div>
        <div>
          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenAdd}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Add Faculty Member
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <Card padding="sm" className="bg-white">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ID, name or email..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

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

          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Faculty Data Table */}
      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Faculty ID</th>
                <th className="py-3 px-4">Name & Designation</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Contact Info</th>
                <th className="py-3 px-4">Assigned Classes</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-400">
                    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Loading faculty records...
                  </td>
                </tr>
              ) : facultyList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-400">
                    No faculty records found.
                  </td>
                </tr>
              ) : (
                facultyList.map((faculty) => (
                  <tr key={faculty.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 font-mono font-bold text-blue-900">
                      {faculty.facultyId}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      <div className="flex flex-col">
                        <span className="font-semibold">{faculty.fullName}</span>
                        <span className="text-[10px] text-slate-500">
                          {faculty.designation} • {faculty.qualification}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">
                      {faculty.departmentName}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <div>{faculty.email}</div>
                      <div className="text-[10px] text-slate-400">{faculty.phoneNumber}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {faculty.assignedClasses && faculty.assignedClasses.length > 0 ? (
                          faculty.assignedClasses.map((ac, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200"
                            >
                              {ac.subjectCode} (Yr {ac.year}-{ac.section})
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">No classes assigned</span>
                        )}
                        <button
                          onClick={() => handleOpenAssignClasses(faculty)}
                          className="text-[10px] text-blue-600 hover:text-blue-800 underline font-semibold ml-1"
                        >
                          + Assign
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleToggleStatus(faculty)}
                        className="cursor-pointer group flex items-center gap-1.5"
                        title="Click to toggle status"
                      >
                        <Badge
                          variant={faculty.accountStatus === 'active' ? 'success' : 'danger'}
                          size="sm"
                          dot
                        >
                          {faculty.accountStatus}
                        </Badge>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setViewingFaculty(faculty)}
                          className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                          title="View Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(faculty)}
                          className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                          title="Edit Faculty"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setFacultyToDelete(faculty);
                            setIsDeleteModalOpen(true);
                          }}
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Delete Faculty"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add / Edit Faculty Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title={editingFaculty ? `Edit Faculty: ${editingFaculty.facultyId}` : 'Add Faculty Member'}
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
              onClick={handleSubmit(onSaveFaculty)}
            >
              {editingFaculty ? 'Save Changes' : 'Register Faculty'}
            </Button>
          </>
        }
      >
        <form className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Faculty ID *</label>
            <input
              type="text"
              placeholder="e.g. CSD0001"
              {...register('facultyId')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 uppercase font-mono focus:ring-1 focus:ring-blue-600"
            />
            {errors.facultyId && <p className="text-[11px] text-rose-600 mt-0.5">{errors.facultyId.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              placeholder="e.g. Dr. Ramesh Sharma"
              {...register('fullName')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 focus:ring-1 focus:ring-blue-600"
            />
            {errors.fullName && <p className="text-[11px] text-rose-600 mt-0.5">{errors.fullName.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Faculty Gmail Address (@gmail.com) *</label>
            <input
              type="email"
              placeholder="e.g. csd0001@gmail.com"
              {...register('email')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 focus:ring-1 focus:ring-blue-600"
            />
            {errors.email && <p className="text-[11px] text-rose-600 mt-0.5">{errors.email.message}</p>}
          </div>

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

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Designation *</label>
            <input
              type="text"
              placeholder="e.g. Professor & HOD"
              {...register('designation')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 focus:ring-1 focus:ring-blue-600"
            />
            {errors.designation && <p className="text-[11px] text-rose-600 mt-0.5">{errors.designation.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Qualification *</label>
            <input
              type="text"
              placeholder="e.g. Ph.D. in Computer Science"
              {...register('qualification')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 focus:ring-1 focus:ring-blue-600"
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
            </select>
          </div>
        </form>
      </Modal>

      {/* Assign Classes Modal */}
      <Modal
        isOpen={!!assigningFaculty}
        onClose={() => setAssigningFaculty(null)}
        title={`Assign Classes & Subjects: ${assigningFaculty?.fullName}`}
        size="lg"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setAssigningFaculty(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveAssignments}>
              Save Assignments
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-600">
              Classes and subjects assigned to this faculty for attendance taking:
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={handleAddAssignment}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Add Class Assignment
            </Button>
          </div>

          <div className="space-y-3">
            {assignedClassesDraft.map((assign, idx) => (
              <div
                key={idx}
                className="p-3 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
              >
                {/* 1. Real-Time Class & Section Selector */}
                <div className="md:col-span-5">
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                    Class & Section (Live Roster)
                  </label>
                  <select
                    value={`${assign.year}-${assign.section}-${assign.departmentId}`}
                    onChange={(e) => {
                      const val = e.target.value;
                      const foundCls = classList.find((c) => `${c.year}-${c.section}-${c.departmentId}` === val);
                      if (foundCls) {
                        const copy = [...assignedClassesDraft];
                        copy[idx] = {
                          ...copy[idx],
                          year: foundCls.year,
                          section: foundCls.section,
                          departmentId: foundCls.departmentId,
                          departmentName: foundCls.departmentName,
                        };
                        setAssignedClassesDraft(copy);
                      }
                    }}
                    className="w-full text-xs font-semibold border border-slate-300 rounded-lg p-2 bg-white focus:ring-1 focus:ring-blue-600"
                  >
                    {classList.map((cls) => (
                      <option key={cls.id} value={`${cls.year}-${cls.section}-${cls.departmentId}`}>
                        Yr {cls.year} - Sec {cls.section} • {cls.departmentName.replace(/Department of /i, '').replace(/ & Engineering/i, '')} ({cls.studentCount || 0} Students)
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Real-Time Subject Selector */}
                <div className="md:col-span-5">
                  <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">
                    Subject Course (Curriculum)
                  </label>
                  <select
                    value={assign.subjectId}
                    onChange={(e) => {
                      const sub = subjects.find((s) => s.id === e.target.value);
                      const copy = [...assignedClassesDraft];
                      copy[idx] = {
                        ...copy[idx],
                        subjectId: e.target.value,
                        subjectName: sub?.subjectName || '',
                        subjectCode: sub?.subjectCode || '',
                      };
                      setAssignedClassesDraft(copy);
                    }}
                    className="w-full text-xs font-semibold border border-slate-300 rounded-lg p-2 bg-white focus:ring-1 focus:ring-blue-600"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.subjectCode} - {s.subjectName} ({s.departmentName || s.departmentId})
                      </option>
                    ))}
                  </select>
                </div>

                {/* 3. Action */}
                <div className="md:col-span-2 flex justify-end items-center pt-3 md:pt-0">
                  <button
                    type="button"
                    onClick={() => handleRemoveAssignment(idx)}
                    className="text-xs text-rose-600 hover:text-rose-800 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg font-semibold transition"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      {/* View Faculty Profile Modal */}
      <Modal
        isOpen={!!viewingFaculty}
        onClose={() => setViewingFaculty(null)}
        title="Faculty Academic Profile"
        size="md"
        footer={
          <Button variant="primary" size="sm" onClick={() => setViewingFaculty(null)}>
            Close
          </Button>
        }
      >
        {viewingFaculty && (
          <div className="space-y-4">
            <div className="flex items-center gap-3.5 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
              <div className="w-12 h-12 rounded-full bg-blue-900 text-white flex items-center justify-center font-bold text-base shrink-0 shadow">
                {viewingFaculty.fullName.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">{viewingFaculty.fullName}</h3>
                <p className="text-xs font-mono font-semibold text-blue-700">{viewingFaculty.facultyId}</p>
                <p className="text-xs text-slate-500">
                  {viewingFaculty.designation} • {viewingFaculty.departmentName}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-white p-3 border rounded-lg">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Qualification</span>
                <span className="font-semibold text-slate-800">{viewingFaculty.qualification}</span>
              </div>
              <div className="bg-white p-3 border rounded-lg">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Joining Date</span>
                <span className="font-semibold text-slate-800">{viewingFaculty.joiningDate}</span>
              </div>
              <div className="bg-white p-3 border rounded-lg">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Contact Email</span>
                <span className="text-slate-700">{viewingFaculty.email}</span>
              </div>
              <div className="bg-white p-3 border rounded-lg">
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Phone Number</span>
                <span className="text-slate-700">{viewingFaculty.phoneNumber}</span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-slate-800 mb-2">Assigned Courses & Classes:</h4>
              <div className="space-y-1.5">
                {viewingFaculty.assignedClasses?.map((ac, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-blue-900">{ac.subjectCode}</span>
                      <span className="text-slate-700"> - {ac.subjectName}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white border border-slate-200 text-slate-600">
                      Year {ac.year} • Sec {ac.section}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Confirm Faculty Removal"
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
        <p className="text-xs text-slate-600 leading-relaxed py-2">
          Are you sure you want to remove faculty member{' '}
          <strong className="text-slate-900">
            {facultyToDelete?.fullName} ({facultyToDelete?.facultyId})
          </strong>
          ? All assigned classes will be unlinked.
        </p>
      </Modal>
    </div>
  );
};
