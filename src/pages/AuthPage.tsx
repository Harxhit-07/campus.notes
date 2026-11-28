import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { CAMPUS_IMAGES } from '../data/assets';
import { BRANCHES, PageRoute, SEMESTERS, Semester, StudentRecord } from '../types/campus';
import { auth, googleProvider } from '../lib/firebase';
import { upsertStudentProfile } from '../lib/campusService';
import {
  INSTITUTE_DOMAIN,
  normalizeScholarNumber,
  validateInstituteEmailFormat,
  validateInstituteRegistration,
} from '../utils/campusLogic';
import { CampusImage } from '../components/InteractivePrimitives';

interface AuthPageProps {
  currentUserUid: string | null;
  currentUserEmail: string | null;
  needsProfileCompletion: boolean;
  onProfileCompleted: (profile: StudentRecord) => void;
  onNavigate: (page: PageRoute) => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

type AuthMode = 'login' | 'register' | 'forgot';

export const AuthPage: React.FC<AuthPageProps> = ({
  currentUserUid,
  currentUserEmail,
  needsProfileCompletion,
  onProfileCompleted,
  onNavigate,
  onToast,
}) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [scholarNumber, setScholarNumber] = useState('');
  const [instituteEmail, setInstituteEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [branch, setBranch] = useState<string>(BRANCHES[0]);
  const [semester, setSemester] = useState<Semester>('First Semester');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [authNotice, setAuthNotice] = useState<string>('');
  const [busy, setBusy] = useState(false);

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setAuthNotice('');
    setErrors({});
    try {
      await signInWithPopup(auth, googleProvider);
      onToast('success', 'Signed in with Google', 'Verify your student details to continue.');
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthNotice('Sign-in popup was closed before completing.');
      } else {
        setAuthNotice('Google sign-in could not be completed. Allow popups and try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEmailPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthNotice('');
    setErrors({});

    if (mode === 'forgot') {
      if (!validateInstituteEmailFormat(instituteEmail)) {
        setErrors({
          instituteEmail: `Enter your institutional email (scholarnumber@${INSTITUTE_DOMAIN}).`,
        });
        return;
      }
      setBusy(true);
      try {
        await sendPasswordResetEmail(auth, instituteEmail.trim().toLowerCase());
        setAuthNotice(
          `Password reset link sent to ${instituteEmail.trim().toLowerCase()}. Check your IIIT Bhopal inbox.`
        );
        onToast('success', 'Reset link sent', 'Check your institute email inbox.');
      } catch (error: unknown) {
        const msg = (error as { code?: string })?.code || '';
        setAuthNotice(
          msg.includes('operation-not-allowed')
            ? 'Email/Password sign-in must be enabled in your Firebase Console Authentication settings, or use Google Sign-In above.'
            : 'Could not send reset email. Verify the address and try again.'
        );
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === 'login') {
      const loginErrs: Record<string, string> = {};
      if (!validateInstituteEmailFormat(instituteEmail)) {
        loginErrs.instituteEmail = `Only @${INSTITUTE_DOMAIN} institutional emails are permitted.`;
      }
      if (password.length < 6) {
        loginErrs.password = 'Enter your account password.';
      }
      setErrors(loginErrs);
      if (Object.keys(loginErrs).length > 0) return;

      setBusy(true);
      try {
        const cred = await signInWithEmailAndPassword(
          auth,
          instituteEmail.trim().toLowerCase(),
          password
        );
        if (!cred.user.emailVerified) {
          await sendEmailVerification(cred.user);
          await signOut(auth);
          setAuthNotice(
            'Email verification is required before accessing student features. A fresh verification link has been sent to your @iiitbhopal.ac.in inbox.'
          );
          return;
        }
        onToast('success', 'Welcome back to Campus Connect');
        onNavigate('dashboard');
      } catch (error: unknown) {
        const code = (error as { code?: string })?.code || '';
        if (code === 'auth/operation-not-allowed') {
          setAuthNotice(
            'Email/Password provider is currently disabled in Firebase Console. Enable Email/Password in Firebase Authentication or sign in immediately using Google Sign-In above.'
          );
        } else {
          setAuthNotice('Invalid institute email or password. Please verify your credentials.');
        }
      } finally {
        setBusy(false);
      }
      return;
    }

    // Register mode
    const validation = validateInstituteRegistration({
      fullName,
      scholarNumber,
      instituteEmail,
      password,
      confirmPassword,
    });
    setErrors(validation.errors);
    if (!validation.valid) return;

    setBusy(true);
    try {
      const normalizedEmail = instituteEmail.trim().toLowerCase();
      const normalizedScholar = normalizeScholarNumber(scholarNumber);
      const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
      await updateProfile(cred.user, { displayName: fullName.trim() });
      await sendEmailVerification(cred.user);
      await signOut(auth);
      setAuthNotice(
        `Verification email sent to ${normalizedEmail} (Scholar ${normalizedScholar}). Verify your inbox link, then log in.`
      );
      onToast('success', 'Verification link sent', 'Confirm your @iiitbhopal.ac.in inbox before signing in.');
      setMode('login');
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setAuthNotice(
          'To use Email & Password registration, enable the Email/Password sign-in provider in Firebase Console → Authentication → Sign-in method. Or use Google Sign-In above right now.'
        );
      } else if (code === 'auth/email-already-in-use') {
        setErrors({ instituteEmail: 'This institute email is already registered. Try logging in.' });
      } else {
        setAuthNotice('Registration could not be completed. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserUid) return;
    const errs: Record<string, string> = {};
    if (fullName.trim().length < 2) errs.fullName = 'Enter your full name.';
    const normScholar = normalizeScholarNumber(scholarNumber);
    if (!/^[A-Z0-9]{4,30}$/.test(normScholar)) {
      errs.scholarNumber = 'Enter a valid IIIT Bhopal scholar number (e.g., 26U010139).';
    }
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setBusy(true);
    try {
      const emailToSave = currentUserEmail || `${normScholar.toLowerCase()}@${INSTITUTE_DOMAIN}`;
      await upsertStudentProfile({
        uid: currentUserUid,
        fullName,
        scholarNumber: normScholar,
        instituteEmail: emailToSave,
        branch,
        semester,
      });
      onProfileCompleted({
        uid: currentUserUid,
        fullName: fullName.trim(),
        scholarNumber: normScholar,
        instituteEmail: emailToSave,
        branch,
        semester,
      });
      onToast('success', 'Student profile created', 'Welcome to Campus Connect – IIIT Bhopal.');
      onNavigate('dashboard');
    } catch {
      setAuthNotice('Could not save your student profile. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151F38] shadow-2xl lg:grid-cols-12">
        {/* Left Split: Campus Visual Story */}
        <div className="relative hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#10172A] p-9 text-white overflow-hidden">
          <CampusImage
            src={CAMPUS_IMAGES.aboutCampus}
            alt="IIIT Bhopal campus architecture at twilight"
            fallbackTitle="IIIT Bhopal Student Identity"
            className="absolute inset-0 h-full w-full opacity-45"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10172A] via-[#10172A]/75 to-[#7047EB]/25"
          />

          <div className="relative">
            <p className="text-xs font-semibold tracking-[0.16em] text-[#50D9D0] uppercase">
              IIIT Bhopal Student Gateway
            </p>
            <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight">
              Verified Campus Access. Built for Students.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Sign in to upload semester PDF notes, bookmark exam materials, report lost or found
              belongings, and verify ownership claims privately.
            </p>
          </div>

          <div className="relative space-y-3 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md">
            <div className="flex items-center gap-2.5 text-xs font-semibold text-[#50D9D0]">
              <ShieldCheck className="h-4 w-4" />
              <span>Institutional Format Check</span>
            </div>
            <p className="font-mono-tabular text-xs text-slate-200">
              scholarnumber@iiitbhopal.ac.in
            </p>
            <p className="text-xs leading-relaxed text-slate-300">
              Example: <span className="font-mono-tabular text-white">26U010139@iiitbhopal.ac.in</span>.
              Email verification is strictly enforced before database writes.
            </p>
          </div>
        </div>

        {/* Right Split: Glassmorphism Auth Card */}
        <div className="p-6 sm:p-10 lg:col-span-7">
          {needsProfileCompletion && currentUserUid ? (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#50D9D0] uppercase">
                <CheckCircle2 className="h-4 w-4" />
                <span>Account Authenticated</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-slate-950 dark:text-white">
                Complete Your IIIT Bhopal Student Profile
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                Link your Scholar Number, Branch, and Semester to unlock notes uploads and private
                claim verification.
              </p>

              <form onSubmit={handleCompleteProfile} noValidate className="mt-6 space-y-4">
                <div>
                  <label htmlFor="onboard-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Full Name *
                  </label>
                  <input
                    id="onboard-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Harshit Kumawat"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                  {errors.fullName && <p role="alert" className="mt-1 text-xs text-rose-500">{errors.fullName}</p>}
                </div>

                <div>
                  <label htmlFor="onboard-scholar" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Scholar Number *
                  </label>
                  <input
                    id="onboard-scholar"
                    type="text"
                    value={scholarNumber}
                    onChange={(e) => setScholarNumber(e.target.value)}
                    placeholder="e.g., 26U010139"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 font-mono-tabular text-sm text-slate-900 dark:text-white"
                  />
                  {errors.scholarNumber && (
                    <p role="alert" className="mt-1 text-xs text-rose-500">{errors.scholarNumber}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="onboard-branch" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Branch
                    </label>
                    <select
                      id="onboard-branch"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                    >
                      {BRANCHES.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="onboard-sem" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Semester
                    </label>
                    <select
                      id="onboard-sem"
                      value={semester}
                      onChange={(e) => setSemester(e.target.value as Semester)}
                      className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                    >
                      {SEMESTERS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-5 py-3 text-sm font-semibold text-white shadow-lg"
                >
                  <span>{busy ? 'Saving Profile...' : 'Enter Student Dashboard'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </motion.div>
          ) : (
            <div>
              {/* Segmented Auth Mode Switcher */}
              <div className="inline-flex rounded-xl bg-slate-100 dark:bg-[#10172A] p-1">
                {[
                  { id: 'login' as AuthMode, label: 'Login' },
                  { id: 'register' as AuthMode, label: 'Register' },
                  { id: 'forgot' as AuthMode, label: 'Forgot Password' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setMode(tab.id);
                      setErrors({});
                      setAuthNotice('');
                    }}
                    className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      mode === tab.id
                        ? 'bg-white dark:bg-[#151F38] text-slate-950 dark:text-white shadow-sm'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <h2 className="mt-5 font-display text-2xl font-bold text-slate-950 dark:text-white">
                {mode === 'login'
                  ? 'Sign in to Campus Connect'
                  : mode === 'register'
                    ? 'Create IIIT Bhopal Student Account'
                    : 'Reset Your Password'}
              </h2>

              {/* Primary Google Workspace OAuth Button */}
              {mode !== 'forgot' && (
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={busy}
                    className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#10172A] px-4 py-3 text-sm font-semibold text-slate-900 dark:text-white transition-colors hover:border-[#7047EB] disabled:opacity-60"
                  >
                    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    <span>Continue with Google (IIIT Bhopal Workspace)</span>
                  </button>

                  <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
                    <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                    <span>or use institutional email</span>
                    <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  </div>
                </div>
              )}

              {/* Institutional Email & Password Form */}
              <form onSubmit={handleEmailPasswordSubmit} noValidate className="space-y-4">
                {mode === 'register' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="auth-fullname" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Full Name *
                      </label>
                      <div className="relative mt-1.5">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="auth-fullname"
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Harshit Kumawat"
                          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] py-2.5 pl-10 pr-3.5 text-sm text-slate-900 dark:text-white focus:border-[#7047EB] focus:outline-none"
                        />
                      </div>
                      {errors.fullName && (
                        <p role="alert" className="mt-1 text-xs text-rose-500">{errors.fullName}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="auth-scholar" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Scholar Number *
                      </label>
                      <input
                        id="auth-scholar"
                        type="text"
                        value={scholarNumber}
                        onChange={(e) => setScholarNumber(e.target.value)}
                        placeholder="26U010139"
                        className="mt-1.5 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] px-3.5 py-2.5 font-mono-tabular text-sm text-slate-900 dark:text-white focus:border-[#7047EB] focus:outline-none"
                      />
                      {errors.scholarNumber && (
                        <p role="alert" className="mt-1 text-xs text-rose-500">{errors.scholarNumber}</p>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Institute Email *
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-email"
                      type="email"
                      value={instituteEmail}
                      onChange={(e) => setInstituteEmail(e.target.value)}
                      placeholder="26U010139@iiitbhopal.ac.in"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] py-2.5 pl-10 pr-3.5 font-mono-tabular text-sm text-slate-900 dark:text-white focus:border-[#7047EB] focus:outline-none"
                    />
                  </div>
                  {errors.instituteEmail && (
                    <p role="alert" className="mt-1 text-xs text-rose-500">{errors.instituteEmail}</p>
                  )}
                </div>

                {mode !== 'forgot' && (
                  <div>
                    <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Password *
                    </label>
                    <div className="relative mt-1.5">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] py-2.5 pl-10 pr-10 text-sm text-slate-900 dark:text-white focus:border-[#7047EB] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {errors.password && (
                      <p role="alert" className="mt-1 text-xs text-rose-500">{errors.password}</p>
                    )}
                  </div>
                )}

                {mode === 'register' && (
                  <div>
                    <label htmlFor="auth-confirm-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Confirm Password *
                    </label>
                    <div className="relative mt-1.5">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="auth-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8F9FC] dark:bg-[#10172A] py-2.5 pl-10 pr-10 text-sm text-slate-900 dark:text-white focus:border-[#7047EB] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <p role="alert" className="mt-1 text-xs text-rose-500">{errors.confirmPassword}</p>
                    )}
                  </div>
                )}

                {authNotice && (
                  <div
                    role="status"
                    className="rounded-xl border border-[#3985FF]/35 bg-[#3985FF]/10 p-3.5 text-xs leading-relaxed text-slate-800 dark:text-slate-200"
                  >
                    {authNotice}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7047EB] to-[#3985FF] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#7047EB]/25 transition-transform hover:scale-[1.01] disabled:opacity-60"
                >
                  <span>
                    {busy
                      ? 'Please wait...'
                      : mode === 'login'
                        ? 'Sign In'
                        : mode === 'register'
                          ? 'Register & Verify Email'
                          : 'Send Password Reset Link'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
