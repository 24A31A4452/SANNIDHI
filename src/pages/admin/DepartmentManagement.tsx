import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Edit, Trash2, Building2, Users, GraduationCap, Layers } from 'lucide-react';
import { Department } from '../../types/department';
import { departmentApi } from '../../services/api/departmentApi';
import { departmentSchema, DepartmentFormData } from '../../schemas';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';

export const DepartmentManagement: React.FC = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false);
  const [deptToDelete, setDeptToDelete] = useState<Department | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<DepartmentFormData>({
    resolver: zodResolver(departmentSchema),
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await departmentApi.getAll();
      setDepartments(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdd = () => {
    setEditingDept(null);
    reset({
      code: '',
      name: '',
      headOfDepartment: '',
      description: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (dept: Department) => {
    setEditingDept(dept);
    setValue('code', dept.code);
    setValue('name', dept.name);
    setValue('headOfDepartment', dept.headOfDepartment);
    setValue('description', dept.description || '');
    setIsModalOpen(true);
  };

  const onSave = async (data: DepartmentFormData) => {
    if (editingDept) {
      await departmentApi.update(editingDept.id, data);
    } else {
      await departmentApi.create(data);
    }
    setIsModalOpen(false);
    loadData();
  };

  const confirmDelete = async () => {
    if (deptToDelete) {
      await departmentApi.delete(deptToDelete.id);
      setDeleteModalOpen(false);
      setDeptToDelete(null);
      loadData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
            Academic Department Management
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-0.5">
            Organize institutional departments, curricula, faculty leadership, and enrollments.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={handleOpenAdd}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add Department
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {departments.map((dept) => (
          <Card key={dept.id} padding="none" className="overflow-hidden flex flex-col justify-between">
            <div className="p-5 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 text-xs font-bold rounded-md bg-blue-100 text-blue-800 font-mono">
                  {dept.code}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(dept)}
                    className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-slate-100 transition"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      setDeptToDelete(dept);
                      setDeleteModalOpen(true);
                    }}
                    className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-slate-100 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <h3 className="font-bold text-slate-900 text-sm mt-3">{dept.name}</h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                {dept.description || 'No description provided.'}
              </p>
            </div>

            <div className="p-5 bg-slate-50/70 space-y-2.5 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Head of Dept:</span>
                <span className="font-semibold text-slate-800">{dept.headOfDepartment}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 text-center">
                <div className="bg-white p-2 rounded border border-slate-200/60">
                  <p className="text-slate-400 text-[10px] uppercase font-semibold">Students</p>
                  <p className="font-bold text-slate-800 text-sm mt-0.5">{dept.studentCount}</p>
                </div>
                <div className="bg-white p-2 rounded border border-slate-200/60">
                  <p className="text-slate-400 text-[10px] uppercase font-semibold">Faculty</p>
                  <p className="font-bold text-slate-800 text-sm mt-0.5">{dept.facultyCount}</p>
                </div>
                <div className="bg-white p-2 rounded border border-slate-200/60">
                  <p className="text-slate-400 text-[10px] uppercase font-semibold">Sections</p>
                  <p className="font-bold text-slate-800 text-sm mt-0.5">{dept.totalClasses}</p>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingDept ? `Edit Department: ${editingDept.code}` : 'Create Academic Department'}
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" isLoading={isSubmitting} onClick={handleSubmit(onSave)}>
              {editingDept ? 'Update Department' : 'Create Department'}
            </Button>
          </>
        }
      >
        <form className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Department Code *</label>
            <input
              type="text"
              placeholder="e.g. CSE, ECE"
              {...register('code')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2 uppercase font-mono"
            />
            {errors.code && <p className="text-[11px] text-rose-600 mt-0.5">{errors.code.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Department Name *</label>
            <input
              type="text"
              placeholder="e.g. Computer Science & Engineering"
              {...register('name')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2"
            />
            {errors.name && <p className="text-[11px] text-rose-600 mt-0.5">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Head of Department (HOD) *</label>
            <input
              type="text"
              placeholder="e.g. Dr. Ramesh Sharma"
              {...register('headOfDepartment')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2"
            />
            {errors.headOfDepartment && (
              <p className="text-[11px] text-rose-600 mt-0.5">{errors.headOfDepartment.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              placeholder="Overview of curriculum and academic scope..."
              {...register('description')}
              className="w-full text-xs rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Department"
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
          Are you sure you want to remove department <strong className="text-slate-900">{deptToDelete?.name}</strong>?
        </p>
      </Modal>
    </div>
  );
};
