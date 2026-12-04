
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, UserPlus } from 'lucide-react';

import { authService } from '@/auth/auth.service';
import {
  COLLEGE_SHORT,
  COLLEGE_NAME,
  GRADUATION_YEARS,
  PORTAL_NAME,
} from '@/core/constants';

import {
  DEPARTMENTS,
  DEPARTMENT_NAMES,
  type Department,
} from '@/models/types';

import {
  validators,
  hasErrors,
  type FormErrors,
} from '@/core/validators';

import {
  Button,
  Card,
  Field,
  Input,
  Select,
} from '@/shared/components/ui';

import { useToast } from '@/shared/toast/ToastContext';

interface RegisterForm {
  fullName: string;
  registrationNumber: string;
  email: string;
  phone: string;
  department: string;
  graduationYear: string;
  password: string;
  confirmPassword: string;
}

const EMPTY: RegisterForm = {
  fullName: '',
  registrationNumber: '',
  email: '',
  phone: '',
  department: '',
  graduationYear: '',
  password: '',
  confirmPassword: '',
};

export function RegisterPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState<RegisterForm>(EMPTY);
  const [errors, setErrors] = useState<FormErrors>({});
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const set = (key: keyof RegisterForm, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const validate = (): FormErrors => ({
    fullName: validators.required(form.fullName, 'Full name'),
    registrationNumber: validators.registrationNumber(
      form.registrationNumber
    ),
    email: validators.email(form.email),
    phone: validators.phone(form.phone),
    department: form.department ? '' : 'Select your department',
    graduationYear: form.graduationYear
      ? ''
      : 'Select your graduation year',
    password: validators.password(form.password),
    confirmPassword:
      form.confirmPassword === form.password
        ? ''
        : 'Passwords do not match',
    agreed: agreed
      ? ''
      : 'Please accept the placement policy to continue',
  });


const submit = async (e: FormEvent) => {
  e.preventDefault();

  const errs = validate();
  setErrors(errs);

  if (hasErrors(errs)) return;

  setLoading(true);

  try {
    // Register student directly through Spring Boot.
    // The backend also returns a JWT, so a second login
    // request is not necessary.
    await authService.register({
      fullName: form.fullName,
      registrationNumber: form.registrationNumber,
      email: form.email,
      phone: form.phone,
      department: form.department as Department,
      graduationYear: Number(form.graduationYear),
      password: form.password,
    });

    toast.success(
      'Registration successful! Complete your profile to become eligible.'
    );

    navigate('/student/profile', {
      replace: true,
    });

  } catch (err) {
    toast.error(
      err instanceof Error
        ? err.message
        : 'Registration failed. Please try again.'
    );
  } finally {
    setLoading(false);
  }
};


  const bind = (key: keyof RegisterForm) => ({
    value: form[key],
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => set(key, e.target.value),
    error: errors[key],
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 px-4 py-10">

      <div className="mx-auto max-w-3xl">

        {/* Header */}
        <div className="mb-6 flex items-center justify-between">

          <Link to="/" className="flex items-center gap-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#1e3a8a] to-[#2563eb] text-sm font-bold text-white">
              {COLLEGE_SHORT}
            </div>

            <div>
              <span className="font-semibold text-[#0f1f4a]">
                {PORTAL_NAME}
              </span>

              <p className="text-xs text-slate-500">
                {COLLEGE_NAME}
              </p>
            </div>

          </Link>

          <Link
            to="/login/student"
            className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to login
          </Link>

        </div>

        {/* Registration Card */}
        <Card className="p-6 sm:p-10">

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Create your student account
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Use your GITA college registration details.
            You'll complete the full placement profile right after signing up.
          </p>

          <form
            onSubmit={submit}
            noValidate
            className="mt-8 grid gap-5 sm:grid-cols-2"
          >

            {/* Full Name */}
            <Field
              label="Full name"
              required
              error={errors.fullName}
              className="sm:col-span-2"
            >
              <Input
                placeholder="As per your college records"
                {...bind('fullName')}
              />
            </Field>

            {/* Registration Number */}
            <Field
              label="Registration number"
              required
              error={errors.registrationNumber}
              hint="e.g. GITA22CSE014"
            >
              <Input
                placeholder="GITA22CSE014"
                {...bind('registrationNumber')}
              />
            </Field>

            {/* Department */}
            <Field
              label="Department / Branch"
              required
              error={errors.department}
            >
              <Select {...bind('department')}>
                <option value="">Select branch</option>

                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {DEPARTMENT_NAMES[d]}
                  </option>
                ))}

              </Select>
            </Field>

            {/* College Email */}
            <Field
              label="College email"
              required
              error={errors.email}
            >
              <Input
                type="email"
                placeholder="name@gita.edu.in"
                {...bind('email')}
              />
            </Field>

            {/* Phone */}
            <Field
              label="Phone number"
              required
              error={errors.phone}
            >
              <Input
                inputMode="numeric"
                maxLength={10}
                placeholder="10-digit mobile"
                {...bind('phone')}
              />
            </Field>

            {/* Graduation Year */}
            <Field
              label="Graduation year"
              required
              error={errors.graduationYear}
            >
              <Select {...bind('graduationYear')}>
                <option value="">Select batch</option>

                {GRADUATION_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}

              </Select>
            </Field>

            <span className="hidden sm:block" />

            {/* Password */}
            <Field
              label="Password"
              required
              error={errors.password}
              hint="Min. 8 characters with a letter and a number"
            >
              <div className="relative">

                <Input
                  type={showPw ? 'text' : 'password'}
                  className="pr-11"
                  autoComplete="new-password"
                  {...bind('password')}
                />

                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  aria-label={
                    showPw ? 'Hide password' : 'Show password'
                  }
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:text-slate-700"
                >
                  {showPw ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>

              </div>
            </Field>

            {/* Confirm Password */}
            <Field
              label="Confirm password"
              required
              error={errors.confirmPassword}
            >
              <Input
                type={showPw ? 'text' : 'password'}
                autoComplete="new-password"
                {...bind('confirmPassword')}
              />
            </Field>

            {/* Placement Policy */}
            <label className="sm:col-span-2 flex items-start gap-3 text-sm text-slate-600">

              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-[#2563eb]"
              />

              <span>
                I confirm the details are accurate and I agree to the
                placement policy, including the use of my profile for
                eligibility checks.
              </span>

            </label>

            {errors.agreed && (
              <p
                role="alert"
                className="-mt-3 text-xs text-red-600 sm:col-span-2"
              >
                {errors.agreed}
              </p>
            )}

            {/* Submit */}
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-4 pt-2">

              <p className="text-sm text-slate-500">
                Already registered?{' '}

                <Link
                  to="/login/student"
                  className="font-medium text-[#2563eb] hover:underline"
                >
                  Sign in
                </Link>
              </p>

              <Button
                type="submit"
                size="lg"
                loading={loading}
                icon={<UserPlus className="h-5 w-5" />}
              >
                Create account
              </Button>

            </div>

          </form>

        </Card>

      </div>

    </div>
  );
}
