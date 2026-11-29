import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Mail,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  LogOut,
  RefreshCw,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { authApi } from '../../services/api/authApi';
import { Button } from '../../components/common/Button';

export const FirstTimeChangePasswordPage: React.FC = () => {
  const { user, updateUserSession, logout } = useAuth();
  const navigate = useNavigate();

  // State
  const [maskedEmail, setMaskedEmail] = useState<string>(user?.maskedEmail || '');
  const [enteredEmail, setEnteredEmail] = useState<string>('');
  const [otpSent, setOtpSent] = useState<boolean>(false);
  const [otpCode, setOtpCode] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

  // Status & Timers
  const [isSendingOtp, setIsSendingOtp] = useState<boolean>(false);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  // If user is already verified and not on first-login, redirect to their home
  useEffect(() => {
    if (user && !user.isFirstLogin && !user.mustChangePassword) {
      if (user.role === 'admin') navigate('/admin/dashboard', { replace: true });
      else if (user.role === 'faculty') navigate('/faculty/dashboard', { replace: true });
      else navigate('/student/dashboard', { replace: true });
    }
  }, [user, navigate]);

  // Load masked email if not present
  useEffect(() => {
    if (user && !maskedEmail) {
      authApi
        .getMaskedEmail(user.username)
        .then((data) => setMaskedEmail(data.maskedEmail))
        .catch(() => {
          if (user.email) {
            const [local, dom] = user.email.split('@');
            setMaskedEmail(`${local.slice(0, 2)}***@${dom}`);
          }
        });
    }
  }, [user, maskedEmail]);

  // Cooldown countdown timer
  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const interval = setInterval(() => {
      setCooldownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldownSeconds]);

  // Trigger Send OTP
  const handleSendOtp = async () => {
    if (!user) return;
    let targetEmail = enteredEmail.trim().toLowerCase();
    const isFaculty = user.role === 'faculty';
    if (!targetEmail) {
      setErrorMessage(isFaculty ? 'Please enter your registered Gmail address (@gmail.com) to receive the OTP.' : 'Please enter your college email (@pragati.ac.in) to receive the OTP.');
      return;
    }
    // Automatically append domain if only username entered
    if (!targetEmail.includes('@')) {
      targetEmail = isFaculty ? `${targetEmail}@gmail.com` : `${targetEmail}@pragati.ac.in`;
    }

    setIsSendingOtp(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const resp = await authApi.sendOtp({
        userId: user.id,
        username: user.username,
        rollNumber: user.rollNumber || user.username,
        email: targetEmail,
      });
      setOtpSent(true);
      setCooldownSeconds(resp.cooldownSeconds || 60);
      if (resp.devOtp) {
        setDevOtpHint(resp.devOtp);
      }
      setSuccessMessage('A 6-digit verification code has been dispatched to your email.');
    } catch (err: any) {
      setErrorMessage(err.response?.data?.error || err.message || 'Failed to dispatch verification OTP. Please verify your email.');
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Trigger Verify OTP & Change Password
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!otpSent) {
      setErrorMessage('Please request an email OTP verification code first.');
      return;
    }

    if (otpCode.trim().length !== 6) {
      setErrorMessage('Please enter the valid 6-digit OTP received in your email.');
      return;
    }

    if (newPassword.length < 8) {
      setErrorMessage('Password must be at least 8 characters in length.');
      return;
    }

    if (newPassword === 'pragati2026') {
      setErrorMessage('Your new password must be different from the default initial password (pragati2026).');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('New password and confirm password do not match.');
      return;
    }

    setIsVerifying(true);
    let targetEmail = enteredEmail.trim().toLowerCase();
    const isFaculty = user?.role === 'faculty';
    if (!targetEmail.includes('@')) {
      targetEmail = isFaculty ? `${targetEmail}@gmail.com` : `${targetEmail}@pragati.ac.in`;
    }

    try {
      const result = await authApi.verifyOtpAndChangePassword({
        userId: user.id,
        username: user.username,
        rollNumber: user.rollNumber || user.username,
        email: targetEmail,
        otp: otpCode.trim(),
        newPassword,
        confirmPassword,
      });

      setSuccessMessage('Password changed successfully! Redirecting...');
      updateUserSession(result.user, result.token);
      navigate('/student/dashboard', { replace: true });
    } catch (err: any) {
      setErrorMessage(err.response?.data?.error || err.message || 'Verification failed. Please check the OTP and try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  // Password rules validation
  const hasMinLength = newPassword.length >= 8;
  const isDifferentFromDefault = newPassword.length > 0 && newPassword !== 'pragati2026';
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute inset-0 bg-[radial-gradient(#1e3a8a_1px,transparent_1px)] [background-size:24px_24px] opacity-30" />
      <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-lg relative z-10">
        {/* Header Branding */}
        <div className="text-center">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-700 via-indigo-600 to-blue-500 text-white shadow-xl shadow-blue-900/50 mb-4 border border-blue-400/30">
            <ShieldCheck className="w-9 h-9 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            First-Time Account Activation
          </h1>
          <p className="mt-2 text-sm text-blue-200">
            Account Security Verification • Roll Number: <span className="font-semibold text-white font-mono">{user?.username}</span>
          </p>
        </div>

        {/* Setup Card */}
        <div className="mt-6 bg-white py-8 px-6 shadow-2xl rounded-2xl sm:px-10 border border-slate-100">
          {/* Security Notice Box */}
          <div className="mb-6 rounded-xl bg-blue-50/80 border border-blue-200 p-4">
            <div className="flex gap-3">
              <div className="p-2 bg-blue-600 text-white rounded-lg h-fit">
                <Lock className="w-4 h-4" />
              </div>
              <div className="text-xs text-blue-950 leading-relaxed">
                <span className="font-bold text-blue-900 block text-sm mb-0.5">
                  Establish Your Personal Password
                </span>
                You logged in using the default college credential (<code className="bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-mono font-semibold">pragati2026</code>). For the security of your academic records, you must verify your identity via email OTP and create a confidential password before accessing the system.
              </div>
            </div>
          </div>

          {/* Feedback Alerts */}
          {errorMessage && (
            <div className="mb-5 rounded-lg bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-3 text-xs text-rose-700 animate-fadeIn">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{errorMessage}</div>
            </div>
          )}

          {successMessage && (
            <div className="mb-5 rounded-lg bg-emerald-50 border border-emerald-200 p-3.5 flex items-start gap-3 text-xs text-emerald-800 animate-fadeIn">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium">{successMessage}</div>
            </div>
          )}

          {/* Development OTP Quick-Hint Badge */}
          {devOtpHint && (
            <div className="mb-5 bg-amber-50 border border-amber-300 rounded-lg p-3 text-xs text-amber-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-bold uppercase tracking-wider text-[10px] bg-amber-200 px-1.5 py-0.5 rounded">Dev Demo OTP</span>
                <span className="font-mono font-bold text-sm text-amber-950">{devOtpHint}</span>
              </div>
              <button
                type="button"
                onClick={() => setOtpCode(devOtpHint)}
                className="text-xs text-blue-700 hover:underline font-semibold"
              >
                Auto-fill
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Step 1: Enter Pragati College Email & Request OTP */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5 mb-1.5">
                <Mail className="w-3.5 h-3.5 text-blue-600" /> {user?.role === 'faculty' ? 'Enter Registered Gmail (@gmail.com)' : 'Enter College Email (@pragati.ac.in)'} <span className="text-rose-500">*</span>
              </label>

              <div className="relative rounded-lg shadow-sm mb-1.5">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4 text-slate-400" />
                </div>
                <input
                  type="email"
                  value={enteredEmail}
                  onChange={(e) => setEnteredEmail(e.target.value)}
                  placeholder={user?.role === 'faculty' ? 'e.g. csd0001@gmail.com' : 'e.g. 24a31a4452@pragati.ac.in'}
                  disabled={otpSent}
                  className="block w-full pl-9 pr-3 py-2 text-sm text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:bg-slate-100 disabled:text-slate-600 font-medium"
                />
              </div>
              <p className="text-[11px] text-slate-500 mb-3">
                {user?.role === 'faculty' ? (
                  <>Please enter your registered Gmail address ending with <span className="font-mono text-slate-700 font-semibold">@gmail.com</span></>
                ) : (
                  <>Please enter your college email address ending with <span className="font-mono text-slate-700 font-semibold">@pragati.ac.in</span></>
                )}
              </p>

              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant={otpSent ? 'outline' : 'primary'}
                  size="sm"
                  onClick={handleSendOtp}
                  disabled={isSendingOtp || cooldownSeconds > 0 || !enteredEmail.trim()}
                  className="w-full sm:w-auto font-medium"
                >
                  {isSendingOtp ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1.5" />
                      Sending OTP...
                    </>
                  ) : cooldownSeconds > 0 ? (
                    <>
                      <Clock className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                      Resend in {cooldownSeconds}s
                    </>
                  ) : otpSent ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                      Resend OTP to Email
                    </>
                  ) : (
                    <>
                      <Mail className="w-3.5 h-3.5 mr-1.5" />
                      Send OTP to Email
                    </>
                  )}
                </Button>

                {otpSent && cooldownSeconds === 0 && (
                  <span className="text-[11px] text-slate-500">
                    Did not receive? Click Resend.
                  </span>
                )}
              </div>
            </div>

            {/* Step 2: Enter 6-digit OTP */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Enter 6-Digit Email OTP Code <span className="text-rose-500">*</span>
              </label>
              <div className="relative rounded-lg shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <KeyRound className="w-5 h-5 text-slate-400" />
                </div>
                <input
                  type="text"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g. 549102"
                  disabled={!otpSent}
                  className="block w-full pl-10 pr-4 py-2.5 sm:text-lg font-mono font-bold tracking-widest text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:bg-slate-100 disabled:text-slate-400"
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                Code is valid for 5 minutes from request time.
              </p>
            </div>

            {/* Step 3: New Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                New Personal Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative rounded-lg shadow-sm">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter secure new password"
                  disabled={!otpSent}
                  className="block w-full pl-3 pr-10 py-2.5 text-sm border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:bg-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Step 4: Confirm New Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Confirm New Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative rounded-lg shadow-sm">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password to confirm"
                  disabled={!otpSent}
                  className="block w-full pl-3 pr-10 py-2.5 text-sm border border-slate-300 rounded-lg text-slate-900 focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:bg-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Real-time Requirement Checklist */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5 text-xs text-slate-600">
              <span className="font-semibold text-slate-700 block text-[11px] uppercase tracking-wider">
                Security Requirements:
              </span>
              <div className="flex items-center gap-2">
                <span className={hasMinLength ? 'text-emerald-600' : 'text-slate-400'}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </span>
                <span className={hasMinLength ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                  Minimum 8 characters
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className={isDifferentFromDefault ? 'text-emerald-600' : 'text-slate-400'}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </span>
                <span className={isDifferentFromDefault ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                  Different from default password (pragati2026)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className={passwordsMatch ? 'text-emerald-600' : 'text-slate-400'}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </span>
                <span className={passwordsMatch ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                  Passwords match
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={isVerifying || !otpSent || !hasMinLength || !passwordsMatch}
                className="w-full flex-1 justify-center bg-blue-700 hover:bg-blue-800 shadow-md font-bold text-sm"
              >
                {isVerifying ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                    Verifying & Updating...
                  </>
                ) : (
                  <>
                    Set Password & Continue
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={logout}
                className="w-full sm:w-auto text-slate-600 hover:text-slate-900"
              >
                <LogOut className="w-4 h-4 mr-1.5" />
                Log Out
              </Button>
            </div>
          </form>
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-slate-400">
          Pragati Engineering College • Secure Identity Verification System
        </p>
      </div>
    </div>
  );
};
