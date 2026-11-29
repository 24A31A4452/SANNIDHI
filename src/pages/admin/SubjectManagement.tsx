import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Edit, Trash2, BookOpen, Search } from 'lucide-react';
import { Subject } from '../../types/subject';
import { Department } from '../../types/department';
import { Faculty } from '../../types/faculty';
import { subjectApi } from '../../services/api/subjectApi';
import { departmentApi } from '../../services/api/departmentApi';
import { facultyApi } from '../../services/api/facultyApi';
import { subjectSchema, SubjectFormData } from '../../schemas';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';

export const SubjectManagement: React.FC = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [faculty, setFaculty] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [search, setSearch] = useState<string>('');

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false);
  const [subjectToDelete, setSubjectToDelete] = useState<Subject | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SubjectFormData>({
    resolver: zodResolver(subjectSchema),
    defaultValues: {
      subjectCode: '',
      subjectName: '',
      departmentId: '',
      academicYear: '2024-2025',
      semester: 5,
      year: 3,
      credits: 4,
      type: 'Theory',
    },
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [subData, deptData, facData] = await Promise.all([
        subjectApi.getAll(selectedDept !== 'all' ? selectedDept : undefined),
        departmentApi.getAll(),
        facultyApi.getAll(),
      ]);
      setSubjects(subData);
      setDepartments(deptData);
      setFaculty(facData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedDept]);

  const handleOpenAdd = () => {
    setEditingSubject(null);
    reset({
      subjectCode: '',
      subjectName: '',
      departmentId: departments[0]?.id || '',
      academicYear: '2024-2025',
      semester: 5,
      year: 3,
      credits: 4,
      type: 'Theory',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (subject: Subject) => {
    setEditingSubject(subject);
    setValue('subjectCode', subject.subjectCode);
    setValue('subjectName', subject.subjectName);
    setValue('departmentId', subject.departmentId);
    setValue('academicYear', subject.academicYear);
    setValue('semester', subject.semester);
    setValue('year', subject.year);
    setValue('credits', subject.credits);
    setValue('type', subject.type);
    setValue('assignedFacultyId', subject.assignedFacultyId);
    setIsModalOpen(true);
  };

  const onSave = async (data: SubjectFormData) => {
    const dept = departments.find((d) => d.id === data.departmentId);
    const assignedFac = faculty.find((f) => f.id === data.assignedFacultyId);

    if (editingSubject) {
      await subjectApi.update(editingSubject.id, {
        ...data,
        departmentName: dept?.name || 'Department',
        assignedFacultyName: assignedFac?.fullName,
      });
    } else {
      await subjectApi.create({
        ...data,
        departmentName: dept?.name || 'Department',
        assignedFacultyName: assignedFac?.fullName,
      });
    }
    setIsModalOpen(false);
    loadData();
  };

  const confirmDelete = async () => {
    if (subjectToDelete) {
      await subjectApi.delete(subjectToDelete.id);
      setDeleteModalOpen(false);
      setSubjectToDelete(null);
      loadData();
    }
  };

  const filteredSubjects = subjects.filter((s) => {
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        s.subjectName.toLowerCase().includes(q) ||
        s.subjectCode.toLowerCase().includes(q) ||
        s.departmentName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
            Curriculum & Subject Management
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-0.5">
            Catalog courses, credit points, semester mappings, and primary instructor assignments.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={handleOpenAdd}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add Course / Subject
        </Button>
      </div>

      <Card padding="sm" className="bg-white">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search course code or title..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>
          <div>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
            >
              <option value="all">All Academic Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} - {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Course Code</th>
                <th className="py-3 px-4">Subject Title</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Sem / Year / Credits</th>
                <th className="py-3 px-4">Course Type</th>
                <th className="py-3 px-4">Primary Faculty</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredSubjects.map((sub) => (
                <tr key={sub.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 px-4 font-mono font-bold text-blue-900">{sub.subjectCode}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900">{sub.subjectName}</td>
                  <td className="py-3 px-4 text-slate-600">{sub.departmentName}</td>
                  <td className="py-3 px-4 text-slate-600">
                    Sem {sub.semester} • Yr {sub.year} • {sub.credits} Credits
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                      {sub.type}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-800">
                    {sub.assignedFacultyName || <span className="text-slate-400 italic">Unassigned</span>}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenEdit(sub)}
                        className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setSubjectToDelete(sub);
                          setDeleteModalOpen(true);
                        }}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSubject ? `Edit Subject: ${editingSubject.subjectCode}` : 'Create Course / Subject'}
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" isLoading={isSubmitting} onClick={handleSubmit(onSave)}>
              {editingSubject ? 'Save Changes' : 'Create Subject'}
            </Button>
          </>
        }
      >
        <form className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject Code *</label>
              <input
                type="text"
                placeholder="e.g. CS501"
                {...register('subjectCode')}
                className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 uppercase font-mono"
              />
              {errors.subjectCode && <p className="text-[11px] text-rose-600 mt-0.5">{errors.subjectCode.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Course Type *</label>
              <select {...register('type')} className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 bg-white">
                <option value="Theory">Theory</option>
                <option value="Practical">Practical</option>
                <option value="Elective">Elective</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subject Title *</label>
            <input
              type="text"
              placeholder="e.g. Data Structures & Algorithms"
              {...register('subjectName')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2"
            />
            {errors.subjectName && <p className="text-[11px] text-rose-600 mt-0.5">{errors.subjectName.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Department *</label>
            <select
              {...register('departmentId')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 bg-white"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Semester *</label>
              <select {...register('semester', { valueAsNumber: true })} className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 bg-white">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Sem {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Year *</label>
              <select {...register('year', { valueAsNumber: true })} className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 bg-white">
                {[1, 2, 3, 4].map((y) => (
                  <option key={y} value={y}>
                    Year {y}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Credits *</label>
              <input
                type="number"
                {...register('credits', { valueAsNumber: true })}
                className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Faculty Instructor</label>
            <select
              {...register('assignedFacultyId')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 bg-white"
            >
              <option value="">-- Unassigned --</option>
              {faculty.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.fullName} ({f.facultyId} - {f.departmentName})
                </option>
              ))}
            </select>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Subject"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={confirmDelete}>
              Confirm Delete
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600 py-2">
          Are you sure you want to remove subject <strong className="text-slate-900">{subjectToDelete?.subjectName}</strong>?
        </p>
      </Modal>
    </div>
  );
};
