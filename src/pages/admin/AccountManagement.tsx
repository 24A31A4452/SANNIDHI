import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  Plus,
  Key,
  Shield,
  Search,
  CheckCircle,
  XCircle,
  RotateCcw,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { UserAccount, CreateAccountPayload } from '../../types/account';
import { UserRole } from '../../types/auth';
import { accountApi } from '../../services/api/accountApi';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';

export const AccountManagement: React.FC = () => {
  const [accounts, setAccounts] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('all');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [resetModalAccount, setResetModalAccount] = useState<UserAccount | null>(null);
  const [tempPasswordGenerated, setTempPasswordGenerated] = useState<string>('pragati2026');

  // Form State
  const [formData, setFormData] = useState<CreateAccountPayload>({
    username: '',
    name: '',
    email: '',
    role: 'student',
    temporaryPassword: 'pragati2026',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await accountApi.getAll();
      setAccounts(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdd = () => {
    setFormData({
      username: '',
      name: '',
      email: '',
      role: 'student',
      temporaryPassword: 'pragati2026',
    });
    setTempPasswordGenerated('pragati2026');
    setIsAddModalOpen(true);
  };

  const handleRoleChange = (newRole: UserRole) => {
    const defaultPw = newRole === 'student' ? 'pragati2026' : 'password123';
    setFormData({
      ...formData,
      role: newRole,
      temporaryPassword: defaultPw,
    });
    setTempPasswordGenerated(defaultPw);
  };

  const handleCreateAccount = async () => {
    if (!formData.username || !formData.name || !formData.email) {
      alert('Please fill in all required fields.');
      return;
    }
    await accountApi.create(formData);
    setIsAddModalOpen(false);
    loadData();
  };

  const handleToggleStatus = async (account: UserAccount) => {
    const newStatus = account.status === 'active' ? 'inactive' : 'active';
    await accountApi.updateStatus(account.id, newStatus);
    loadData();
  };

  const handleConfirmResetPassword = async () => {
    if (!resetModalAccount) return;
    await accountApi.resetPassword(resetModalAccount.id, true);
    const targetAccount = resetModalAccount;
    setResetModalAccount(null);
    loadData();
    const defaultPass = targetAccount.role === 'student' ? 'pragati2026' : 'password123';
    alert(`Password reset to "${defaultPass}" for ${targetAccount.username}. Mandatory first-time email OTP verification re-enabled.`);
  };

  const filteredAccounts = accounts.filter((a) => {
    const matchesSearch =
      a.username.toLowerCase().includes(search.toLowerCase()) ||
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.email.toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === 'all' || a.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
            User Account & Credential Management
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-0.5">
            Administer institutional logins, temporary password provisioning (pragati2026), and password reset policies.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={handleOpenAdd}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Provision User Account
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
              placeholder="Search by username, roll no, name..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>
          <div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
            >
              <option value="all">All Roles</option>
              <option value="admin">Administrators</option>
              <option value="faculty">Faculty Members</option>
              <option value="student">Students</option>
            </select>
          </div>
        </div>
      </Card>

      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Identifier / Username</th>
                <th className="py-3 px-4">Full Name & Email</th>
                <th className="py-3 px-4">Portal Role</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4">First-Time Setup</th>
                <th className="py-3 px-4">Last Activity</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredAccounts.map((acc) => (
                <tr key={acc.id} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-4 font-mono font-bold text-blue-900">{acc.username}</td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-slate-900 block">{acc.name}</span>
                    <span className="text-[10px] text-slate-500">{acc.email}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-800 border border-blue-200">
                      {acc.role}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => handleToggleStatus(acc)}
                      className="cursor-pointer"
                      title="Click to toggle status"
                    >
                      <Badge variant={acc.status === 'active' ? 'success' : 'danger'} size="sm" dot>
                        {acc.status}
                      </Badge>
                    </button>
                  </td>
                  <td className="py-3 px-4">
                    {acc.isFirstLogin || acc.mustChangePassword ? (
                      <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        Pending First Login Setup
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        Active & Verified
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-500 text-[11px]">
                    {acc.lastLogin || 'No active session recorded'}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => setResetModalAccount(acc)}
                      className="px-2.5 py-1 rounded text-xs font-semibold border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 inline-flex items-center gap-1 transition"
                      title="Reset Password to Default & Enforce OTP Change"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-blue-600" /> Reset Password
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Provision Account Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Provision User Credential"
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleCreateAccount}>
              Provision Account
            </Button>
          </>
        }
      >
        <div className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Portal Role *
            </label>
            <select
              value={formData.role}
              onChange={(e) => handleRoleChange(e.target.value as UserRole)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
            >
              <option value="student">Student</option>
              <option value="faculty">Faculty Member</option>
              <option value="admin">Administrator</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Username / Roll No / Faculty ID *
            </label>
            <input
              type="text"
              placeholder={formData.role === 'student' ? 'e.g. 24A31A4401' : 'e.g. FAC2021010'}
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 uppercase font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Full Legal Name *</label>
            <input
              type="text"
              placeholder="Full Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              {formData.role === 'faculty' ? 'Faculty Gmail Address (@gmail.com) *' : 'Official Institutional Email *'}
            </label>
            <input
              type="email"
              placeholder={formData.role === 'faculty' ? 'faculty@gmail.com' : 'student@pragati.ac.in'}
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <span className="font-semibold text-blue-900 block text-[11px] mb-1">
              Assigned Initial Password:
            </span>
            <div className="font-mono font-bold text-sm text-blue-800 bg-white p-2 rounded border border-blue-200 flex items-center justify-between">
              <span>{tempPasswordGenerated}</span>
              <span className="text-[10px] text-slate-500 font-sans">Default Initial Credential</span>
            </div>
            <p className="text-[10px] text-blue-700 mt-1">
              The user will be required to verify their email via 6-digit OTP and set a personal password upon first login.
            </p>
          </div>
        </div>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        isOpen={!!resetModalAccount}
        onClose={() => setResetModalAccount(null)}
        title="Force Credential Reset"
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setResetModalAccount(null)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleConfirmResetPassword}>
              Authorize Reset
            </Button>
          </>
        }
      >
        <div className="space-y-3 py-2 text-xs text-slate-600">
          <p>
            Are you sure you want to reset password for account{' '}
            <strong className="text-slate-900">
              {resetModalAccount?.name} ({resetModalAccount?.username})
            </strong>
            ?
          </p>
          <div className="bg-amber-50 p-2.5 rounded border border-amber-200 text-amber-900">
            This will reset their password to <strong className="font-mono">{resetModalAccount?.role === 'student' ? 'pragati2026' : 'password123'}</strong> and require email OTP verification on next sign-in.
          </div>
        </div>
      </Modal>
    </div>
  );
};
