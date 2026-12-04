import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, MailCheck } from 'lucide-react';
import { authService } from '@/auth/auth.service';
import { COLLEGE_SHORT, PORTAL_NAME } from '@/core/constants';
import { validators } from '@/core/validators';
import { Button, Card, Field, Input } from '@/shared/components/ui';
import { useToast } from '@/shared/toast/ToastContext';
import { cn } from '@/utils/cn';
import type { Role } from '@/models/types';

export function ForgotPasswordPage() {
  const toast = useToast();
  const [role, setRole] = useState<Role>('student');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  const send = (e: FormEvent) => {
    e.preventDefault();
    const err = validators.email(email);
    setError(err);
    if (err) return;
    setLoading(true);
    setTimeout(() => {
      authService.requestPasswordReset(email);
      // Always show the same message to avoid revealing which accounts exist.
      setSent(email.trim());
      setLoading(false);
      toast.info('If the account exists, a reset link has been sent.');
    }, 700);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0f1f4a] via-[#1e3a8a] to-[#2563eb] px-4 py-12">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-3 text-white">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-sm font-bold ring-1 ring-white/20">{COLLEGE_SHORT}</div>
          <span className="font-semibold">{PORTAL_NAME}</span>
        </Link>
        <Card className="p-8">
          {!sent ? (
            <>
              <h1 className="text-2xl font-bold text-slate-900">Forgot your password?</h1>
              <p className="mt-1 text-sm text-slate-500">Enter your registered email and we'll send you a secure reset link.</p>

              <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                {(['student', 'admin'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={cn('rounded-lg py-2 text-sm font-medium capitalize transition', role === r ? 'bg-white text-[#1e3a8a] shadow-sm' : 'text-slate-600')}
                  >
                    {r}
                  </button>
                ))}
              </div>

              <form onSubmit={send} noValidate className="mt-6 space-y-5">
                <Field label={`${role === 'admin' ? 'Admin' : 'College'} email`} required error={error}>
                  <Input
                    type="email"
                    placeholder="name@gita.edu.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    error={error}
                  />
                </Field>
                <Button type="submit" className="w-full" size="lg" loading={loading} icon={<Mail className="h-4 w-4" />}>
                  Send reset link
                </Button>
              </form>
            </>
          ) : (
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <MailCheck className="h-7 w-7" />
              </div>
              <h1 className="mt-4 text-xl font-bold text-slate-900">Check your inbox</h1>
              <p className="mt-2 text-sm text-slate-600">
                If an account exists for <span className="font-medium text-slate-800">{sent}</span>, a password reset link is on its way.
                The link expires in 30 minutes.
              </p>
              <div className="mt-6 flex flex-col gap-3">
                <Button variant="outline" onClick={() => setSent(null)}>Use a different email</Button>
              </div>
            </div>
          )}
          <Link to="/login/student" className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-[#2563eb] hover:underline">
            <ArrowLeft className="h-4 w-4" /> Back to sign in
          </Link>
        </Card>
      </div>
    </div>
  );
}
