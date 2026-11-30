import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Edit, Trash2, Layers, ShieldCheck, ShieldAlert, GraduationCap } from 'lucide-react';
import { ClassSection } from '../../types/class';
import { Department } from '../../types/department';
import { Student } from '../../types/student';
import { Faculty } from '../../types/faculty';
import { classApi } from '../../services/api/classApi';
import { departmentApi } from '../../services/api/departmentApi';
import { studentApi } from '../../services/api/studentApi';
import { facultyApi } from '../../services/api/facultyApi';
import { classSchema, ClassFormData } from '../../schemas';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';

export const ClassManagement: React.FC = () => {
  const [classes, setClasses] = useState<ClassSection[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [facultyList, setFacultyList] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingClass, setEditingClass] = useState<ClassSection | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false);
  const [classToDelete, setClassToDelete] = useState<ClassSection | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ClassFormData>({
    resolver: zodResolver(classSchema),
    defaultValues: {
      departmentId: '',
      year: 3,
      section: 'A',
      academicYear: '2026-2027',
      classTeacherId: '',
      crAuthorized: false,
      roomNumber: 'LH-301',
    },
  });

  const selectedDeptId = watch('departmentId');
  const selectedYear = watch('year');

  const loadData = async () => {
    setLoading(true);
    try {
      const [classData, deptData, stdData, facData] = await Promise.all([
        classApi.getAll(),
        departmentApi.getAll(),
        studentApi.getAll(),
        facultyApi.getAll(),
      ]);
      setClasses(classData);
      setDepartments(deptData);
      setStudents(stdData);
      setFacultyList(facData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdd = () => {
    setEditingClass(null);
    reset({
      departmentId: departments[0]?.id || '',
      year: 3,
      section: 'A',
      academicYear: '2026-2027',
      classTeacherId: '',
      crAuthorized: false,
      roomNumber: 'LH-301',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cls: ClassSection) => {
    setEditingClass(cls);
    setValue('departmentId', cls.departmentId);
    setValue('year', cls.year);
    setValue('section', cls.section);
    setValue('academicYear', cls.academicYear);
    setValue('classTeacherId', cls.classTeacherId || '');
    setValue('classRepresentativeRollNo', cls.classRepresentativeRollNo || '');
    setValue('crAuthorized', cls.crAuthorized);
    setValue('roomNumber', cls.roomNumber || '');
    setIsModalOpen(true);
  };

  const onSave = async (data: ClassFormData) => {
    const dept = departments.find((d) => d.id === data.departmentId);
    const crStudent = students.find((s) => s.rollNumber === data.classRepresentativeRollNo);
    const assignedFac = facultyList.find((f) => f.facultyId === data.classTeacherId || f.id === data.classTeacherId);

    // If crAuthorized is changed, update the student record too
    if (crStudent) {
      await studentApi.update(crStudent.id, {
        isClassRepresentative: true,
        authorizedForCR: data.crAuthorized,
      });
    }

    const payload = {
      ...data,
      departmentName: dept?.name || 'Department',
      classTeacherId: data.classTeacherId || undefined,
      classTeacherName: assignedFac?.fullName || undefined,
      classRepresentativeName: crStudent?.fullName,
    };

    if (editingClass) {
      await classApi.update(editingClass.id, payload);
    } else {
      await classApi.create(payload);
    }
    setIsModalOpen(false);
    loadData();
  };

  const confirmDelete = async () => {
    if (classToDelete) {
      await classApi.delete(classToDelete.id);
      setDeleteModalOpen(false);
      setClassToDelete(null);
      loadData();
    }
  };

  const handleToggleCRAuth = async (cls: ClassSection) => {
    const newStatus = !cls.crAuthorized;
    await classApi.update(cls.id, { crAuthorized: newStatus });
    if (cls.classRepresentativeRollNo) {
      const crStudent = students.find((s) => s.rollNumber === cls.classRepresentativeRollNo);
      if (crStudent) {
        await studentApi.update(crStudent.id, { authorizedForCR: newStatus });
      }
    }
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
            Class & Section Roster
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-0.5">
            Configure academic cohorts, section allocations, and Class Representative (CR) roll call permissions.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={handleOpenAdd}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add Class Section
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {classes.map((cls) => (
          <Card key={cls.id} padding="none" className="overflow-hidden flex flex-col justify-between">
            <div className="p-5 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 text-xs font-bold rounded-md bg-blue-100 text-blue-900 font-mono">
                  {cls.departmentName.split(' ')[0]} • Yr {cls.year} - Sec {cls.section}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(cls)}
                    className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-slate-100 transition"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      setClassToDelete(cls);
                      setDeleteModalOpen(true);
                    }}
                    className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-slate-100 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <h3 className="font-bold text-slate-900 text-sm mt-3">{cls.departmentName}</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Room: <span className="font-semibold text-slate-700">{cls.roomNumber || 'Main Block'}</span> • Academic Year {cls.academicYear}
              </p>
            </div>

            <div className="p-5 bg-slate-50/70 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Enrolled Students:</span>
                <span className="font-bold text-slate-900">{cls.studentCount || 15} Students</span>
              </div>

              {/* Class Teacher (Faculty In-Charge) */}
              <div className="p-3 bg-white border border-slate-200 rounded-lg">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1">
                    <GraduationCap className="w-3.5 h-3.5 text-indigo-600" /> Class Teacher / In-Charge
                  </span>
                </div>
                {cls.classTeacherName ? (
                  <div>
                    <span className="font-semibold text-slate-800">{cls.classTeacherName}</span>
                    <span className="text-indigo-700 font-mono text-[11px] ml-1.5 font-bold">
                      ({cls.classTeacherId})
                    </span>
                  </div>
                ) : (
                  <span className="text-slate-400 italic text-[11px]">No Class Teacher assigned</span>
                )}
              </div>

              {/* CR and Authorization */}
              <div className="p-3 bg-white border border-slate-200 rounded-lg">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Class Representative
                  </span>
                  <button
                    onClick={() => handleToggleCRAuth(cls)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold border flex items-center gap-1 transition ${
                      cls.crAuthorized
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                    title="Toggle CR attendance marking permission"
                  >
                    {cls.crAuthorized ? (
                      <>
                        <ShieldCheck className="w-3 h-3 text-emerald-600" /> Authorized
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="w-3 h-3 text-slate-400" /> Unauthorized
                      </>
                    )}
                  </button>
                </div>
                {cls.classRepresentativeRollNo ? (
                  <div>
                    <span className="font-semibold text-slate-800">{cls.classRepresentativeName || 'Assigned CR'}</span>
                    <span className="text-blue-700 font-mono text-[11px] ml-1.5 font-bold">
                      ({cls.classRepresentativeRollNo})
                    </span>
                  </div>
                ) : (
                  <span className="text-slate-400 italic text-[11px]">No CR assigned to this section</span>
                )}

                {/* Girls Representative (GR) */}
                {(cls.girlsRepresentativeRollNo || cls.id === 'cls-cseds-3a') && (
                  <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-fuchsia-600 tracking-wider block">
                        Girls Representative (GR)
                      </span>
                      <span className="font-semibold text-slate-800">
                        {cls.girlsRepresentativeName || 'KOTIPALLI AMMANI'}{' '}
                        <span className="text-fuchsia-700 font-mono text-[11px] font-bold">
                          ({cls.girlsRepresentativeRollNo || '24A31A4415'})
                        </span>
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-200 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-fuchsia-600" /> Authorized
                    </span>
                  </div>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingClass ? `Edit Class Section` : 'Add New Class Section'}
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" isLoading={isSubmitting} onClick={handleSubmit(onSave)}>
              {editingClass ? 'Save Changes' : 'Create Class Section'}
            </Button>
          </>
        }
      >
        <form className="space-y-3.5">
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Year *</label>
              <select {...register('year', { valueAsNumber: true })} className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 bg-white">
                <option value={1}>Year 1</option>
                <option value={2}>Year 2</option>
                <option value={3}>Year 3</option>
                <option value={4}>Year 4</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Section (e.g. A, B) *</label>
              <input
                type="text"
                placeholder="A"
                {...register('section')}
                className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Room / Lecture Hall</label>
              <input
                type="text"
                placeholder="LH-301"
                {...register('roomNumber')}
                className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Academic Session</label>
              <input
                type="text"
                placeholder="2024-2025"
                {...register('academicYear')}
                className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assign Class Teacher / Faculty In-Charge
            </label>
            <select
              {...register('classTeacherId')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 bg-white"
            >
              <option value="">-- No Class Teacher Assigned --</option>
              {facultyList.map((f) => (
                <option key={f.id} value={f.facultyId}>
                  {f.facultyId} - {f.fullName} ({f.departmentName || f.designation})
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Assigned faculty will oversee student attendance, performance, and section records.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Designate Class Representative (Roll Number)
            </label>
            <input
              type="text"
              placeholder="e.g. 21CS001"
              {...register('classRepresentativeRollNo')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 uppercase font-mono"
            />
          </div>

          <div className="pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                {...register('crAuthorized')}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
              />
              <span className="text-xs font-medium text-slate-700">
                Authorize this CR to mark roll-call attendance for this section
              </span>
            </label>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Class Section"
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
          Are you sure you want to remove this class section?
        </p>
      </Modal>
    </div>
  );
};
