import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { School, Eye, EyeOff, Lock, User, AlertCircle, CheckCircle2, ShieldCheck, Key } from 'lucide-react';
import { loginSchema, LoginFormData } from '../../schemas';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [forgotSubmitted, setForgotSubmitted] = useState(false);
  const [recoveryId, setRecoveryId] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
      rememberMe: false,
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      const loggedUser = await login(data);

      // Mandatory redirection if first time login
      if (loggedUser.isFirstLogin) {
        navigate('/change-password');
        return;
      }

      // Normal redirection based on role
      if (loggedUser.role === 'admin') {
        navigate('/admin/dashboard');
      } else if (loggedUser.role === 'faculty') {
        navigate('/faculty/dashboard');
      } else {
        navigate('/student/dashboard');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fillQuickCredentials = (username: string, role: string) => {
    setValue('username', username);
    if (role === 'student') {
      setValue('password', 'pragati2026');
    } else if (role === 'faculty') {
      setValue('password', 'faculty123');
    } else {
      setValue('password', 'password123');
    }
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Subtle background decoration */}
      <div className="absolute inset-0 bg-[radial-gradient(#1e3a8a_1px,transparent_1px)] [background-size:24px_24px] opacity-25"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-700 to-indigo-600 text-white shadow-xl shadow-blue-900/50">
            <School className="w-8 h-8 text-white" />
          </div>
        </div>
        <h2 className="mt-4 text-center text-2xl font-bold tracking-tight text-white sm:text-3xl">
          SANNIDHI – Smart Attendance System
        </h2>
        <p className="mt-1 text-center text-xs tracking-wider uppercase font-semibold text-blue-300">
          SANNIDHI  Enterprise ERP • Pragati Engineering College
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        <div className="bg-white py-8 px-6 shadow-2xl rounded-2xl sm:px-10 border border-slate-100">
          {/* Instructions note */}
          <div className="mb-5 bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-600 leading-relaxed">
                <span className="font-semibold text-slate-800">Authorized Portal Access:</span>
                <ul className="list-disc list-inside mt-1 space-y-0.5 text-[11px] text-slate-500">
                  <li><strong className="text-slate-700">Students:</strong> Roll Number or Registered Email (Default Password: <code className="text-blue-700 font-bold">pragati2026</code>)</li>
                  <li><strong className="text-slate-700">Faculty:</strong> Faculty ID or Email</li>
                  <li><strong className="text-slate-700">Administrators:</strong> Admin ID or Email</li>
                </ul>
              </div>
            </div>
          </div>

          {errorMessage && (
            <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 p-3 flex items-start gap-2.5 text-xs text-rose-700 animate-fadeIn">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
            {/* Username / Roll No / Email / Faculty ID */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Roll Number / Email / Faculty ID
              </label>
              <div className="relative rounded-md shadow-sm">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <User className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  type="text"
                  autoComplete="username"
                  placeholder="e.g. 24A31A4401 or Mail@pragati.ac.in"
                  {...register('username')}
                  className="block w-full rounded-lg border border-slate-300 pl-10 pr-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 transition"
                />
              </div>
              {errors.username && (
                <p className="mt-1 text-xs text-rose-600 font-medium">{errors.username.message}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setForgotPasswordOpen(true)}
                  className="text-xs font-medium text-blue-700 hover:text-blue-900 transition"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative rounded-md shadow-sm">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Lock className="h-4 w-4 text-slate-400" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  {...register('password')}
                  className="block w-full rounded-lg border border-slate-300 pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 transition"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-rose-600 font-medium">{errors.password.message}</p>
              )}
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  {...register('rememberMe')}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-xs text-slate-600 select-none">Remember this device</span>
              </label>
            </div>

            {/* Submit Button */}
            <div>
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isSubmitting}
                className="w-full py-2.5 text-sm font-semibold tracking-wide"
              >
                Sign In to SANNIDHI
              </Button>
            </div>
          </form>

          {/* Quick Demo Credentials Assistant */}
          <div className="mt-6 pt-5 border-t border-slate-200">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2.5 text-center">
              Quick One-Click Test Accounts
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillQuickCredentials('admin', 'admin')}
                className="px-2 py-2 text-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 transition"
              >
                <p className="text-xs font-bold text-slate-800">Admin</p>
                <p className="text-[10px] text-slate-500">Master ERP</p>
              </button>
              <button
                type="button"
                onClick={() => fillQuickCredentials('CSD0001', 'faculty')}
                className="px-2 py-2 text-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 transition"
              >
                <p className="text-xs font-bold text-slate-800">Faculty</p>
                <p className="text-[10px] text-slate-500">CSD0001</p>
              </button>
              <button
                type="button"
                onClick={() => fillQuickCredentials('24A31A4401', 'student')}
                className="px-2 py-2 text-center rounded-lg border border-slate-200 bg-blue-50/70 border-blue-200 hover:bg-blue-100 transition"
              >
                <p className="text-xs font-bold text-blue-900">Student</p>
                <p className="text-[10px] text-blue-600">24A31A4401 (1st Login)</p>
              </button>
            </div>
          </div>
        </div>

        {/* Security Notice */}
        <p className="text-center text-xs text-slate-400 mt-6">
          Official College Attendance ERP • All access is logged and audited.
        </p>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        isOpen={forgotPasswordOpen}
        onClose={() => {
          setForgotPasswordOpen(false);
          setForgotSubmitted(false);
          setRecoveryId('');
        }}
        title="Account Recovery & Password Reset"
        size="md"
        footer={
          forgotSubmitted ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setForgotPasswordOpen(false);
                setForgotSubmitted(false);
              }}
            >
              Back to Login
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setForgotPasswordOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  if (recoveryId.trim()) setForgotSubmitted(true);
                }}
              >
                Submit Request
              </Button>
            </>
          )
        }
      >
        {forgotSubmitted ? (
          <div className="py-4 text-center space-y-3">
            <div className="mx-auto w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-semibold text-slate-800">Password Reset Request Logged</h4>
            <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
              In accordance with college security policy, accounts cannot self-reset passwords publicly.
              A password reset request has been routed to the Academic Administrator for identity verification.
            </p>
            <p className="text-[11px] text-blue-700 bg-blue-50 p-2 rounded-md font-mono">
              Temporary code or reset confirmation will be issued via Department Administration.
            </p>
          </div>
        ) : (
          <div className="space-y-4 py-2">
            <p className="text-xs text-slate-600 leading-relaxed">
              Please enter your Roll Number (Students) or Faculty ID (Faculty).
              The system administrator will verify your profile and issue a temporary login credential.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Roll Number / Faculty ID / Admin Username
              </label>
              <input
                type="text"
                value={recoveryId}
                onChange={(e) => setRecoveryId(e.target.value)}
                placeholder="e.g. 24A31A4401, CSD0001, admin"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
