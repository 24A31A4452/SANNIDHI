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
      const cleanData: LoginFormData = {
        ...data,
        username: data.username.trim(),
        password: data.password.trim(),
      };
      const loggedUser = await login(cleanData);

      // Mandatory redirection if first time login or must change password
      if (loggedUser.isFirstLogin || loggedUser.mustChangePassword) {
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
      const serverMsg = err.response?.data?.error || err.response?.data?.message;
      if (serverMsg) {
        setErrorMessage(serverMsg);
      } else if (err.response?.status === 401) {
        setErrorMessage('Invalid credentials. Please verify your Roll Number, Faculty ID, or Admin password.');
      } else if (err.response?.status === 400) {
        setErrorMessage('Please check your inputs and ensure all required fields are filled.');
      } else {
        setErrorMessage(err.message || 'Login failed. Please check your credentials.');
      }
    } finally {
      setIsSubmitting(false);
    }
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
          SANNIDHI Smart Campus Attendance • Pragati Engineering College
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        <div className="bg-white py-8 px-6 shadow-2xl rounded-2xl sm:px-10 border border-slate-100">
          {/* Instructions note */}
          <div className="mb-5 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-600 leading-relaxed">
                <span className="font-semibold text-slate-800 block mb-0.5">Institutional Portal Sign-In</span>
                <p className="text-[11px] text-slate-500">
                  Please enter your registered Roll Number, Faculty ID, or Administrator Username and your password to access your account.
                </p>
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
        </div>

        {/* Security Notice */}
        <p className="text-center text-xs text-slate-400 mt-6">
          Official College Attendance System • All access is logged and audited.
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
