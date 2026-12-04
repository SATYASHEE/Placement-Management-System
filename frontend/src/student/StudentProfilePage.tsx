import { useMemo, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { Download, Eye, FileText, RefreshCw, Save, Trash2, UploadCloud } from 'lucide-react';
import { sessionStore, studentRepo } from '@/core/repositories';
import { useRepo, useValue } from '@/core/store';
import { DEPARTMENTS, DEPARTMENT_NAMES, GENDERS, type StudentProfile } from '@/models/types';
import { GRADUATION_YEARS } from '@/core/constants';
import { downloadResume, formatBytes, formatDate, formatDateTime } from '@/core/utils';
import { hasErrors, splitList, validators, type FormErrors } from '@/core/validators';
import { calculateProfileCompletion, emptyProfile, studentService } from '@/student/student.service';
import { Badge, Button, Card, CardHeader, EmptyState, Field, Input, Modal, PageHeader, ProgressBar, Select, Textarea } from '@/shared/components/ui';
import { useToast } from '@/shared/toast/ToastContext';
import { cn } from '@/utils/cn';

type ProfileForm = Record<keyof StudentProfileFormShape, string>;
type StudentProfileFormShape = Omit<StudentProfile, 'graduationYear' | 'tenthPercentage' | 'twelfthPercentage' | 'diplomaPercentage' | 'cgpa' | 'activeBacklogs' | 'totalBacklogs' | 'technicalSkills' | 'programmingLanguages' | 'projects' | 'certifications' | 'internships'> & {
  graduationYear: string; tenthPercentage: string; twelfthPercentage: string; diplomaPercentage: string; cgpa: string;
  activeBacklogs: string; totalBacklogs: string; technicalSkills: string; programmingLanguages: string; projects: string;
  certifications: string; internships: string;
};

const numStr = (n: number | null) => (n === null ? '' : String(n));
const toNum = (s: string) => (s.trim() === '' ? null : Number(s));

function toForm(p: StudentProfile): ProfileForm {
  return {
    fullName: p.fullName,
    registrationNumber: p.registrationNumber,
    collegeEmail: p.collegeEmail,
    phone: p.phone,
    department: p.department,
    graduationYear: numStr(p.graduationYear),
    dateOfBirth: p.dateOfBirth,
    gender: p.gender,
    tenthPercentage: numStr(p.tenthPercentage),
    twelfthPercentage: numStr(p.twelfthPercentage),
    diplomaPercentage: numStr(p.diplomaPercentage),
    cgpa: numStr(p.cgpa),
    activeBacklogs: numStr(p.activeBacklogs),
    totalBacklogs: numStr(p.totalBacklogs),
    technicalSkills: p.technicalSkills.join(', '),
    programmingLanguages: p.programmingLanguages.join(', '),
    projects: p.projects.join('\n'),
    certifications: p.certifications.join('\n'),
    internships: p.internships.join('\n'),
    address: p.address,
  };
}

function fromForm(f: ProfileForm): StudentProfile {
  return {
    fullName: f.fullName.trim(),
    registrationNumber: f.registrationNumber.trim().toUpperCase(),
    collegeEmail: f.collegeEmail.trim().toLowerCase(),
    phone: f.phone.trim(),
    department: f.department as StudentProfile['department'],
    graduationYear: toNum(f.graduationYear),
    dateOfBirth: f.dateOfBirth,
    gender: f.gender as StudentProfile['gender'],
    tenthPercentage: toNum(f.tenthPercentage),
    twelfthPercentage: toNum(f.twelfthPercentage),
    diplomaPercentage: toNum(f.diplomaPercentage),
    cgpa: toNum(f.cgpa),
    activeBacklogs: toNum(f.activeBacklogs),
    totalBacklogs: toNum(f.totalBacklogs),
    technicalSkills: splitList(f.technicalSkills, /,/),
    programmingLanguages: splitList(f.programmingLanguages, /,/),
    projects: splitList(f.projects, /\n/),
    certifications: splitList(f.certifications, /\n/),
    internships: splitList(f.internships, /\n/),
    address: f.address.trim(),
  };
}

function validate(f: ProfileForm): FormErrors {
  const tenth = toNum(f.tenthPercentage);
  const twelfth = toNum(f.twelfthPercentage);
  const diploma = toNum(f.diplomaPercentage);
  const cgpa = toNum(f.cgpa);
  const active = toNum(f.activeBacklogs);
  const total = toNum(f.totalBacklogs);
  return {
    fullName: validators.required(f.fullName, 'Full name'),
    registrationNumber: validators.registrationNumber(f.registrationNumber),
    collegeEmail: validators.email(f.collegeEmail),
    phone: validators.phone(f.phone),
    department: validators.required(f.department, 'Department'),
    graduationYear: validators.required(f.graduationYear, 'Graduation year'),
    dateOfBirth: validators.required(f.dateOfBirth, 'Date of birth'),
    gender: validators.required(f.gender, 'Gender'),
    tenthPercentage: validators.range(tenth, 0, 100, '10th percentage'),
    twelfthPercentage: validators.range(twelfth, 0, 100, '12th percentage'),
    diplomaPercentage: validators.optionalRange(diploma, 0, 100, 'Diploma percentage'),
    cgpa: validators.range(cgpa, 0, 10, 'CGPA'),
    activeBacklogs: validators.range(active, 0, 20, 'Active backlogs'),
    totalBacklogs:
      validators.range(total, 0, 50, 'Total backlogs') ||
      (total !== null && active !== null && total < active ? 'Total backlogs cannot be less than active backlogs' : ''),
    technicalSkills: validators.required(splitList(f.technicalSkills, /,/), 'Technical skills'),
    programmingLanguages: validators.required(splitList(f.programmingLanguages, /,/), 'Programming languages'),
    projects: validators.required(splitList(f.projects, /\n/), 'At least one project'),
  };
}

const PRIMARY_FIELDS = ['fullName', 'registrationNumber', 'collegeEmail', 'phone', 'department', 'graduationYear', 'dateOfBirth', 'gender', 'tenthPercentage', 'twelfthPercentage', 'cgpa', 'activeBacklogs', 'totalBacklogs'];

export function StudentProfilePage() {
  const session = useValue(sessionStore);
  useRepo(studentRepo);
  const toast = useToast();
  const student = studentRepo.getById(session?.userId ?? '');
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<ProfileForm>(() => toForm(student?.profile ?? emptyProfile()));
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const live = useMemo(() => (student ? calculateProfileCompletion(fromForm(form), student.resume) : null), [form, student]);

  if (!student) {
    return <EmptyState icon={<FileText className="h-6 w-6" />} title="Profile not available" description="Sign in with a student account to manage your profile." />;
  }

  const set = (key: keyof ProfileForm, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const bind = (key: keyof ProfileForm) => ({
    value: form[key],
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(key, e.target.value),
    error: errors[key],
  });

  const save = () => {
    const errs = validate(form);
    setErrors(errs);
    if (hasErrors(errs)) {
      toast.error('Please fix the highlighted fields before saving.');
      return;
    }
    setSaving(true);
    setTimeout(() => {
      try {
        studentService.updateProfile(student.id, fromForm(form));
        sessionStore.set(session ? { ...session, name: form.fullName.trim() } : null);
        toast.success('Profile saved. Eligibility has been re-evaluated.');
      } catch (e) {
        toast.error((e as Error).message);
      } finally {
        setSaving(false);
      }
    }, 400);
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      await studentService.saveResume(student.id, file);
      toast.success(`Resume "${file.name}" uploaded successfully.`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const summaryText = () => {
    const p = student.profile;
    return [
      `Name: ${p.fullName}`,
      `Registration No: ${p.registrationNumber}`,
      `Branch: ${p.department} · Batch ${p.graduationYear}`,
      `CGPA: ${p.cgpa ?? '-'} · 10th: ${p.tenthPercentage ?? '-'}% · 12th: ${p.twelfthPercentage ?? '-'}%`,
      `Backlogs: ${p.activeBacklogs ?? '-'} active / ${p.totalBacklogs ?? '-'} total`,
      `Skills: ${p.technicalSkills.join(', ')}`,
      `Languages: ${p.programmingLanguages.join(', ')}`,
      `Projects:\n - ${p.projects.join('\n - ')}`,
      `Certifications:\n - ${p.certifications.join('\n - ') || '-'}`,
      `Internships:\n - ${p.internships.join('\n - ') || '-'}`,
      '',
      '(Sample resume record – upload a PDF/DOCX to replace it.)',
    ].join('\n');
  };

  const resume = student.resume;
  const completion = live ?? calculateProfileCompletion(student.profile, resume);

  return (
    <div className="space-y-6">
      <PageHeader title="My Profile & Resume" description="Complete your placement profile to unlock eligibility checks and applications." />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Completion */}
        <Card className="lg:col-span-1">
          <CardHeader title="Profile completion" subtitle="Live as you edit" />
          <p className="text-4xl font-semibold tracking-tight text-slate-900">{completion.percent}%</p>
          <ProgressBar value={completion.percent} tone={completion.complete ? 'green' : 'blue'} className="mt-3" />
          <p className="mt-3 text-xs text-slate-500">{completion.completedCount} of {completion.totalCount} required items completed</p>
          {completion.missing.length > 0 ? (
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Still missing</p>
              <div className="flex flex-wrap gap-1.5">
                {completion.missing.map((m) => (
                  <Badge key={m} tone="amber">{m}</Badge>
                ))}
              </div>
            </div>
          ) : (
            <Badge tone="green" className="mt-4">All required details complete</Badge>
          )}
        </Card>

        {/* Resume */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Resume"
            subtitle="PDF, DOC or DOCX · up to 2 MB"
            action={resume ? <Badge tone="green">Uploaded</Badge> : <Badge tone="amber">Required</Badge>}
          />
          {resume ? (
            <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <FileText className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900">{resume.fileName}</p>
                <p className="text-xs text-slate-500">
                  {formatBytes(resume.size)} · Uploaded {formatDateTime(resume.uploadedAt)}
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-700">Upload successful · resume completion 100%</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" icon={<Eye className="h-4 w-4" />} onClick={() => setPreviewOpen(true)}>Preview</Button>
                <Button size="sm" variant="outline" icon={<Download className="h-4 w-4" />} onClick={() => downloadResume(resume.fileName, resume.dataUrl, summaryText())}>Download</Button>
                <Button size="sm" variant="secondary" icon={<RefreshCw className="h-4 w-4" />} onClick={() => fileRef.current?.click()} loading={uploading}>Replace</Button>
                <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" icon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirmRemove(true)}>Remove</Button>
              </div>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              onClick={() => fileRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && fileRef.current?.click()}
              className={cn('flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-8 text-center transition', dragOver ? 'border-[#2563eb] bg-blue-50' : 'border-slate-300 hover:border-[#2563eb] hover:bg-slate-50')}
            >
              <UploadCloud className="h-9 w-9 text-[#2563eb]" />
              <p className="text-sm font-medium text-slate-800">{uploading ? 'Uploading…' : 'Drag & drop your resume here, or click to browse'}</p>
              <p className="text-xs text-slate-500">PDF, DOC or DOCX · max 2 MB</p>
            </div>
          )}
          {resume && (
            <p className="mt-3 text-xs text-slate-500">Last updated {formatDate(resume.uploadedAt)}. Replacing the file keeps your profile details.</p>
          )}
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.doc,.docx"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
            aria-label="Upload resume"
          />
        </Card>
      </div>

      {/* Profile form */}
      <form noValidate onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-6">
        <Card>
          <CardHeader title="Personal details" subtitle="As per your college records" />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" required error={errors.fullName}><Input {...bind('fullName')} /></Field>
            <Field label="Registration number" required error={errors.registrationNumber}><Input {...bind('registrationNumber')} /></Field>
            <Field label="College email (login)" required error={errors.collegeEmail} hint="Used for sign-in and official notices"><Input type="email" {...bind('collegeEmail')} disabled /></Field>
            <Field label="Phone number" required error={errors.phone}><Input inputMode="numeric" maxLength={10} {...bind('phone')} /></Field>
            <Field label="Date of birth" required error={errors.dateOfBirth}><Input type="date" {...bind('dateOfBirth')} /></Field>
            <Field label="Gender" required error={errors.gender}>
              <Select {...bind('gender')}>
                <option value="">Select</option>
                {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
              </Select>
            </Field>
          </div>
        </Card>

        <Card>
          <CardHeader title="Academic details" subtitle="Percentages and CGPA are used for eligibility" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Department / Branch" required error={errors.department}>
              <Select {...bind('department')}>
                <option value="">Select branch</option>
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{DEPARTMENT_NAMES[d]}</option>)}
              </Select>
            </Field>
            <Field label="Graduation year" required error={errors.graduationYear}>
              <Select {...bind('graduationYear')}>
                <option value="">Select</option>
                {GRADUATION_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
              </Select>
            </Field>
            <span />
            <Field label="10th percentage (%)" required error={errors.tenthPercentage}><Input type="number" step="0.01" min={0} max={100} {...bind('tenthPercentage')} /></Field>
            <Field label="12th percentage (%)" required error={errors.twelfthPercentage}><Input type="number" step="0.01" min={0} max={100} {...bind('twelfthPercentage')} /></Field>
            <Field label="Diploma percentage (%)" error={errors.diplomaPercentage} hint="Optional – diploma holders only"><Input type="number" step="0.01" min={0} max={100} {...bind('diplomaPercentage')} /></Field>
            <Field label="Current CGPA" required error={errors.cgpa}><Input type="number" step="0.01" min={0} max={10} {...bind('cgpa')} /></Field>
            <Field label="Active backlogs" required error={errors.activeBacklogs}><Input type="number" min={0} max={20} {...bind('activeBacklogs')} /></Field>
            <Field label="Total backlogs (history)" required error={errors.totalBacklogs}><Input type="number" min={0} max={50} {...bind('totalBacklogs')} /></Field>
          </div>
        </Card>

        <Card>
          <CardHeader title="Skills, projects & experience" subtitle="Separate skills with commas; list projects, certifications and internships one per line" />
          <div className="grid gap-5 lg:grid-cols-2">
            <Field label="Technical skills" required error={errors.technicalSkills} hint="e.g. Data Structures, DBMS, Cloud">
              <Textarea {...bind('technicalSkills')} />
            </Field>
            <Field label="Programming languages" required error={errors.programmingLanguages} hint="e.g. Java, Python, SQL">
              <Textarea {...bind('programmingLanguages')} />
            </Field>
            <Field label="Projects" required error={errors.projects} hint="One project per line">
              <Textarea className="min-h-[120px]" {...bind('projects')} />
            </Field>
            <Field label="Certifications" hint="One per line (optional)">
              <Textarea className="min-h-[120px]" {...bind('certifications')} />
            </Field>
            <Field label="Internships" hint="One per line (optional)">
              <Textarea {...bind('internships')} />
            </Field>
            <Field label="Address" hint="Optional">
              <Textarea {...bind('address')} />
            </Field>
          </div>
        </Card>

        <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur">
          <p className="text-sm text-slate-600">
            {PRIMARY_FIELDS.length} key fields are required. Fix highlighted items before saving.
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => { setForm(toForm(student.profile)); setErrors({}); toast.info('Changes discarded.'); }}>Discard</Button>
            <Button type="submit" icon={<Save className="h-4 w-4" />} loading={saving}>Save profile</Button>
          </div>
        </div>
      </form>

      {/* Preview modal */}
      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title={`Preview · ${resume?.fileName ?? ''}`} size="lg">
        {resume?.dataUrl && resume.mimeType === 'application/pdf' ? (
          <iframe title="Resume preview" src={resume.dataUrl} className="h-[70vh] w-full rounded-lg border border-slate-200" />
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-slate-600">Inline preview is available for uploaded PDF files. Showing a summary of this resume record:</p>
            <pre className="max-h-[55vh] overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-5 text-sm leading-relaxed text-slate-800">{summaryText()}</pre>
          </div>
        )}
      </Modal>

      {/* Remove confirmation */}
      <Modal
        open={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        title="Remove resume?"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmRemove(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => { studentService.removeResume(student.id); setConfirmRemove(false); toast.success('Resume removed. Upload a new one to stay eligible.'); }}>Remove</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">Your profile will be marked incomplete until you upload another resume.</p>
      </Modal>
    </div>
  );
}
