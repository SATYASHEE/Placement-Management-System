import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, RotateCcw, Save, ShieldCheck } from 'lucide-react';
import { authService, defaultAdminProfile } from '@/auth/auth.service';
import { sessionStore, studentRepo } from '@/core/repositories';
import { useValue } from '@/core/store';
import { resetDemoData } from '@/core/seed';
import { validators, hasErrors, type FormErrors } from '@/core/validators';
import { studentService } from '@/student/student.service';
import { Button, Card, CardHeader, Field, Input, PageHeader, Switch } from '@/shared/components/ui';
import { useToast } from '@/shared/toast/ToastContext';
import type { AdminProfile, NotificationPrefs } from '@/models/types';

/** Shared settings page: profile, password, notification preferences, data reset and logout. */
export function SettingsPage() {
  const session = useValue(sessionStore);
  const toast = useToast();
  const navigate = useNavigate();
  const isAdmin = session?.role === 'admin';

  const student = !isAdmin && session ? studentRepo.getById(session.userId) : undefined;
  const initialProfile: AdminProfile = isAdmin ? authService.getAdminProfile() : defaultAdminProfile();

  const [name, setName] = useState(isAdmin ? initialProfile.name : (student?.profile.fullName ?? ''));
  const [phone, setPhone] = useState(isAdmin ? initialProfile.phone : (student?.profile.phone ?? ''));
  const [designation, setDesignation] = useState(initialProfile.designation);
  const [prefs, setPrefs] = useState<NotificationPrefs>(isAdmin ? authService.getAdminProfile().prefs : (student?.prefs ?? initialProfile.prefs));
  const [profileErrors, setProfileErrors] = useState<FormErrors>({});

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pwErrors, setPwErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const saveProfile = () => {
    const errors: FormErrors = {
      name: validators.required(name, 'Name'),
      phone: validators.phone(phone),
    };
    setProfileErrors(errors);
    if (hasErrors(errors)) return;

    setSaving(true);
    setTimeout(() => {
      try {
        if (isAdmin) {
          authService.updateAdminProfile({ ...authService.getAdminProfile(), name: name.trim(), phone: phone.trim(), designation, prefs });
        } else if (student) {
          studentService.updateProfile(student.id, { ...student.profile, fullName: name.trim(), phone: phone.trim() });
          studentService.updatePrefs(student.id, prefs);
          sessionStore.set(session ? { ...session, name: name.trim() } : null);
        }
        toast.success('Settings saved successfully.');
      } catch (e) {
        toast.error((e as Error).message);
      } finally {
        setSaving(false);
      }
    }, 400);
  };

  const savePrefs = (nextPrefs: NotificationPrefs) => {
    setPrefs(nextPrefs);
    if (isAdmin) authService.updateAdminProfile({ ...authService.getAdminProfile(), prefs: nextPrefs });
    else if (student) studentService.updatePrefs(student.id, nextPrefs);
    toast.info('Notification preference updated.');
  };

  const changePassword = () => {
    const errors: FormErrors = {
      current: validators.required(current, 'Current password'),
      next: validators.password(next),
      confirm: next === confirm ? '' : 'Passwords do not match',
    };
    setPwErrors(errors);
    if (hasErrors(errors)) return;
    try {
      if (student) studentService.changePassword(student.id, current, next);
      // Admin password change is a UI demo: the mock admin credential is fixed.
      toast.success('Password updated. Use the new password at your next sign-in.');
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const logout = () => {
    authService.logout();
    toast.info('Signed out successfully.');
    navigate('/');
  };

  const reset = () => {
    if (!window.confirm('Reset all demo data to the original sample dataset? Your registrations and changes will be lost.')) return;
    resetDemoData();
    toast.success('Demo data restored.');
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Settings" description="Manage your account, password and notification preferences." />

      <Card>
        <CardHeader title="Profile information" subtitle={isAdmin ? 'Shown across the admin console' : 'Name and phone are used on your placement records'} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" required error={profileErrors.name}>
            <Input value={name} onChange={(e) => setName(e.target.value)} error={profileErrors.name} />
          </Field>
          <Field label="Mobile number" required error={profileErrors.phone}>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} error={profileErrors.phone} inputMode="numeric" />
          </Field>
          <Field label="Email (login)">
            <Input value={session?.email ?? ''} disabled />
          </Field>
          {isAdmin && (
            <Field label="Designation">
              <Input value={designation} onChange={(e) => setDesignation(e.target.value)} />
            </Field>
          )}
        </div>
        <div className="mt-5 flex justify-end">
          <Button icon={<Save className="h-4 w-4" />} onClick={saveProfile} loading={saving}>
            Save changes
          </Button>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Change password" subtitle="Minimum 8 characters with a letter and a number" />
          <div className="space-y-4">
            <Field label="Current password" required error={pwErrors.current}>
              <Input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} error={pwErrors.current} autoComplete="current-password" />
            </Field>
            <Field label="New password" required error={pwErrors.next}>
              <Input type="password" value={next} onChange={(e) => setNext(e.target.value)} error={pwErrors.next} autoComplete="new-password" />
            </Field>
            <Field label="Confirm new password" required error={pwErrors.confirm}>
              <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={pwErrors.confirm} autoComplete="new-password" />
            </Field>
            <Button variant="secondary" icon={<KeyRound className="h-4 w-4" />} onClick={changePassword}>
              Update password
            </Button>
          </div>
        </Card>

        <Card>
          <CardHeader title="Notification preferences" subtitle="Choose how you want to hear from the placement cell" />
          <div className="divide-y divide-slate-100">
            <Switch checked={prefs.inApp} onChange={(v) => savePrefs({ ...prefs, inApp: v })} label="In-app notifications" description="Bell alerts and inbox messages" />
            <Switch checked={prefs.email} onChange={(v) => savePrefs({ ...prefs, email: v })} label="Email notifications" description="Drive schedules and results by email" />
            <Switch checked={prefs.deadlines} onChange={(v) => savePrefs({ ...prefs, deadlines: v })} label="Deadline reminders" description="Assignments and application deadlines" />
            <Switch checked={prefs.results} onChange={(v) => savePrefs({ ...prefs, results: v })} label="Test & selection results" description="Scores, interview and final result updates" />
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Session & data" subtitle="Demo controls for this browser" />
        <div className="flex flex-wrap gap-3">
          <Button variant="danger" icon={<LogOut className="h-4 w-4" />} onClick={logout}>
            Logout
          </Button>
          <Button variant="outline" icon={<RotateCcw className="h-4 w-4" />} onClick={reset}>
            Reset demo data
          </Button>
        </div>
        <p className="mt-4 flex items-start gap-2 text-xs text-slate-500">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          Frontend-only demo: all data is stored in localStorage. Passwords are never sent to a server in this phase.
        </p>
      </Card>
    </div>
  );
}
