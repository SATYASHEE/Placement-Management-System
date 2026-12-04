
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  GraduationCap,
  LogIn,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';

import { authService } from '@/auth/auth.service';
import { COLLEGE_SHORT, PORTAL_NAME } from '@/core/constants';
import { validators, hasErrors, type FormErrors } from '@/core/validators';
import { Button, Card, Field, Input } from '@/shared/components/ui';
import { useToast } from '@/shared/toast/ToastContext';
import type { Role } from '@/models/types';
import { cn } from '@/utils/cn';

export function LoginPage() {
  const { role: roleParam } = useParams();

  const role: Role = roleParam === 'admin' ? 'admin' : 'student';
  const isAdmin = role === 'admin';

  const navigate = useNavigate();
  const location = useLocation() as {
    state: { from?: string } | null;
  };

  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

 
const submit = async (e: FormEvent) => {
  e.preventDefault();

  const errs: FormErrors = {
    email: validators.email(email),
    password: password ? '' : 'Password is required',
  };

  setErrors(errs);
  setFormError('');

  if (hasErrors(errs)) return;

  setLoading(true);

  try {
    const session = await authService.login(
      email,
      password,
      role
    );

    toast.success(
      `Welcome back, ${session.name.split(' ')[0]}!`
    );

    const from = location.state?.from;
    const fallback = isAdmin ? '/admin' : '/student';

    navigate(
      from && from.startsWith(`/${role}`)
        ? from
        : fallback,
      { replace: true }
    );

  } catch (err) {
    setFormError(
      err instanceof Error
        ? err.message
        : 'Login failed. Please try again.'
    );
  } finally {
    setLoading(false);
  }
};


  return (
    <div className="grid min-h-screen lg:grid-cols-2">

      {/* Branding panel */}
      <div
        className={cn(
          'relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-between',
          isAdmin
            ? 'bg-gradient-to-br from-[#0b1537] to-[#1e3a8a]'
            : 'bg-gradient-to-br from-[#1e3a8a] to-[#2563eb]'
        )}
      >
        <div className="pointer-events-none absolute -left-20 bottom-0 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl" />

        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-sm font-bold ring-1 ring-white/20">
            {COLLEGE_SHORT}
          </div>

          <span className="font-semibold">
            {PORTAL_NAME}
          </span>
        </Link>

        <div className="relative">
          {isAdmin ? (
            <ShieldCheck className="mb-6 h-12 w-12 text-sky-200" />
          ) : (
            <GraduationCap className="mb-6 h-12 w-12 text-sky-200" />
          )}

          <h2 className="text-3xl font-bold leading-tight">
            {isAdmin
              ? 'Placement Cell Console'
              : 'Your placement journey, in one place'}
          </h2>

          <ul className="mt-6 space-y-3 text-sm text-sky-100/90">
            {(isAdmin
              ? [
                  'Manage students, companies and job roles',
                  'Schedule drives, rounds and shortlists',
                  'Evaluate assignments and rank test results',
                  'Export placement reports as CSV',
                ]
              : [
                  'Check eligibility for every company instantly',
                  'Apply, track status and see your timeline',
                  'Submit assignments and take timed tests',
                  'Track your performance over time',
                ]
            ).map((t) => (
              <li key={t} className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-sky-300" />
                {t}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-sky-200/70">
          Campus Placement Portal · GITA
        </p>
      </div>

      {/* Login form panel */}
      <div className="flex items-center justify-center bg-slate-50 px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">

          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>

          {/* Student / Admin selection */}
          <div
            role="tablist"
            className="mb-6 grid grid-cols-2 rounded-xl bg-slate-200/70 p-1"
          >
            {(['student', 'admin'] as const).map((r) => (
              <Link
                key={r}
                to={`/login/${r}`}
                role="tab"
                aria-selected={role === r}
                onClick={() => {
                  setErrors({});
                  setFormError('');
                }}
                className={cn(
                  'flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition',
                  role === r
                    ? 'bg-white text-[#1e3a8a] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                {r === 'student' ? (
                  <GraduationCap className="h-4 w-4" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}

                {r === 'student' ? 'Student' : 'Admin'}
              </Link>
            ))}
          </div>

          {/* Login card */}
          <Card className="p-7 sm:p-8">

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {isAdmin ? 'Admin sign in' : 'Student sign in'}
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              {isAdmin
                ? 'Access the placement cell console.'
                : 'Sign in with your college email to continue.'}
            </p>

            <form
              onSubmit={submit}
              noValidate
              className="mt-6 space-y-5"
            >
              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {formError}
                </div>
              )}

              {/* Email */}
              <Field
                label="Email"
                required
                error={errors.email}
              >
                <Input
                  type="email"
                  autoComplete="username"
                  placeholder={
                    isAdmin
                      ? 'admin@gita.edu.in'
                      : 'name@gita.edu.in'
                  }
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={errors.email}
                />
              </Field>

              {/* Password */}
              <Field
                label="Password"
                required
                error={errors.password}
              >
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={errors.password}
                    className="pr-11"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((s) => !s)
                    }
                    aria-label={
                      showPassword
                        ? 'Hide password'
                        : 'Show password'
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </Field>

              {/* Forgot password and registration */}
              <div className="flex items-center justify-between text-sm">
                <Link
                  to="/forgot-password"
                  className="font-medium text-[#2563eb] hover:underline"
                >
                  Forgot password?
                </Link>

                {!isAdmin && (
                  <Link
                    to="/register"
                    className="font-medium text-slate-600 hover:text-slate-900"
                  >
                    New student? Register
                  </Link>
                )}
              </div>

              {/* Submit button */}
              <Button
                type="submit"
                size="lg"
                className="w-full"
                loading={loading}
                icon={<LogIn className="h-5 w-5" />}
              >
                Sign in as {isAdmin ? 'Admin' : 'Student'}
              </Button>

            </form>
          </Card>

          {/* Demo credentials section intentionally removed */}

        </div>
      </div>
    </div>
  );
}
