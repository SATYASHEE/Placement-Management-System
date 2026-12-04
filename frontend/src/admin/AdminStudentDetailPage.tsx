import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Eye, FileText, Pencil, Power, ShieldCheck, ShieldX } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { applicationRepo, assignmentRepo, attemptRepo, companyRepo, jobRoleRepo, studentRepo, submissionRepo, testRepo } from '@/core/repositories';
import { useRepo } from '@/core/store';
import { downloadResume, formatBytes, formatDate, formatDateTime, formatLpa } from '@/core/utils';
import { DEPARTMENTS, DEPARTMENT_NAMES, type Student, type StudentProfile } from '@/models/types';
import { GRADUATION_YEARS } from '@/core/constants';
import { calculateProfileCompletion, studentService } from '@/student/student.service';
import { eligibilityService } from '@/eligibility/eligibility.service';
import { performanceService } from '@/performance/performance.service';
import { applicationService } from '@/applications/application.service';
import { hasErrors, validators, type FormErrors } from '@/core/validators';
import { ActiveBadge, Avatar, Badge, Button, Card, CardHeader, EmptyState, Field, Input, KeyValue, Modal, ProgressBar, Select, Tabs, statusTone, Chip } from '@/shared/components/ui';
import { useToast } from '@/shared/toast/ToastContext';
import { EligibilityPanel } from '@/eligibility/EligibilityPanel';

type Tab = 'overview' | 'skills' | 'resume' | 'eligibility' | 'applications' | 'performance';

export function AdminStudentDetailPage() {
  const { id = '' } = useParams();
  useRepo(studentRepo); useRepo(jobRoleRepo); useRepo(companyRepo); useRepo(applicationRepo);
  useRepo(assignmentRepo); useRepo(submissionRepo); useRepo(testRepo); useRepo(attemptRepo);
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [viewRole, setViewRole] = useState<string | null>(null);

  const student = studentRepo.getById(id);
  if (!student) {
    return (
      <EmptyState
        icon={<Eye className="h-6 w-6" />}
        title="Student not found"
        action={<Link to="/admin/students" className="text-sm font-medium text-[#2563eb]">Back to students</Link>}
      />
    );
  }

  const p = student.profile;
  const completion = calculateProfileCompletion(p, student.resume);
  const roles = jobRoleRepo.getAll().filter((r) => r.active);
  const evals = roles.map((role) => ({ role, company: companyRepo.getById(role.companyId), result: eligibilityService.evaluateRole(student, role) }));
  const eligibleCount = evals.filter((e) => e.result.eligible).length;
  const apps = applicationService.forStudent(student.id);
  const perf = performanceService.build(student.id);
  const selectedRole = evals.find((e) => e.role.id === viewRole);

  const toggle = () => {
    studentService.setActive(student.id, !student.active);
    toast.success(`Account ${student.active ? 'deactivated' : 'activated'}.`);
  };

  return (
    <div className="space-y-6">
      <Link to="/admin/students" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" /> All students</Link>

      <Card className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-5">
          <Avatar name={p.fullName} size="lg" />
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">{p.fullName}</h1>
            <p className="text-sm text-slate-500">{p.registrationNumber} · {student.email}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <ActiveBadge active={student.active} />
              <Badge tone="slate">{DEPARTMENT_NAMES[p.department as keyof typeof DEPARTMENT_NAMES] ?? 'Branch not set'}</Badge>
              <Badge tone="blue">Batch {p.graduationYear ?? '—'}</Badge>
              {eligibleCount > 0 ? <Badge tone="green" icon={<ShieldCheck className="h-3 w-3" />}>Eligible · {eligibleCount} role(s)</Badge> : <Badge tone="red" icon={<ShieldX className="h-3 w-3" />}>Not eligible</Badge>}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditOpen(true)}>Edit information</Button>
          <Button variant={student.active ? 'danger' : 'success'} icon={<Power className="h-4 w-4" />} onClick={toggle}>
            {student.active ? 'Deactivate account' : 'Activate account'}
          </Button>
        </div>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-[220px] flex-1">
            <ProgressBar value={completion.percent} label="Profile completion" tone={completion.complete ? 'green' : 'blue'} />
            {completion.missing.length > 0 && <p className="mt-2 text-xs text-slate-500">Missing: {completion.missing.join(', ')}</p>}
          </div>
          <div className="text-sm text-slate-600">CGPA <span className="font-semibold text-slate-900">{p.cgpa?.toFixed(2) ?? '—'}</span> · Backlogs <span className="font-semibold text-slate-900">{p.activeBacklogs ?? '—'}</span></div>
        </div>
      </Card>

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { key: 'overview', label: 'Academic details' },
          { key: 'skills', label: 'Skills & experience' },
          { key: 'resume', label: 'Resume' },
          { key: 'eligibility', label: 'Eligibility', count: eligibleCount },
          { key: 'applications', label: 'Applications', count: apps.length },
          { key: 'performance', label: 'Performance' },
        ]}
      />

      {tab === 'overview' && (
        <Card>
          <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <KeyValue label="Full name" value={p.fullName} />
            <KeyValue label="Registration number" value={p.registrationNumber} />
            <KeyValue label="College email" value={p.collegeEmail} />
            <KeyValue label="Phone" value={p.phone} />
            <KeyValue label="Date of birth" value={formatDate(p.dateOfBirth)} />
            <KeyValue label="Gender" value={p.gender} />
            <KeyValue label="Department" value={p.department} />
            <KeyValue label="Graduation year" value={p.graduationYear} />
            <KeyValue label="10th percentage" value={p.tenthPercentage !== null ? `${p.tenthPercentage}%` : ''} />
            <KeyValue label="12th percentage" value={p.twelfthPercentage !== null ? `${p.twelfthPercentage}%` : ''} />
            <KeyValue label="Diploma percentage" value={p.diplomaPercentage !== null ? `${p.diplomaPercentage}%` : 'Not applicable'} />
            <KeyValue label="CGPA" value={p.cgpa} />
            <KeyValue label="Active backlogs" value={p.activeBacklogs} />
            <KeyValue label="Total backlogs" value={p.totalBacklogs} />
            <KeyValue label="Address" value={p.address} />
            <KeyValue label="Registered on" value={formatDate(student.createdAt)} />
          </dl>
        </Card>
      )}

      {tab === 'skills' && <SkillsView p={p} />}

      {tab === 'resume' && (
        <Card>
          <CardHeader title="Uploaded resume" subtitle="View or download the candidate's resume" />
          {student.resume ? (
            <div className="flex flex-col gap-4 rounded-xl border border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600"><FileText className="h-6 w-6" /></div>
                <div>
                  <p className="font-medium text-slate-900">{student.resume.fileName}</p>
                  <p className="text-xs text-slate-500">{formatBytes(student.resume.size)} · Uploaded {formatDateTime(student.resume.uploadedAt)}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" icon={<Eye className="h-4 w-4" />} onClick={() => setViewRole('__resume')}>Preview</Button>
                <Button icon={<Download className="h-4 w-4" />} onClick={() => downloadResume(student.resume!.fileName, student.resume!.dataUrl, resumeSummary(student))}>Download</Button>
              </div>
            </div>
          ) : (
            <EmptyState icon={<FileText className="h-6 w-6" />} title="No resume uploaded" description="The student must upload a PDF, DOC or DOCX resume to complete the profile." />
          )}
        </Card>
      )}

      {tab === 'eligibility' && (
        <Card>
          <CardHeader title="Eligibility by job role" subtitle={`${eligibleCount} of ${evals.length} roles – evaluated dynamically from the student's profile`} />
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Company / Role</th>
                  <th className="px-4 py-2.5">Package</th>
                  <th className="px-4 py-2.5">Criteria met</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Reasons</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {evals.map((e) => (
                  <tr key={e.role.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setViewRole(e.role.id)}>
                    <td className="px-4 py-3"><p className="font-medium text-slate-900">{e.role.title}</p><p className="text-xs text-slate-500">{e.company?.name}</p></td>
                    <td className="px-4 py-3">{formatLpa(e.role.packageLpa)}</td>
                    <td className="px-4 py-3"><ProgressBar value={e.result.fulfilledPercent} className="w-32" tone={e.result.eligible ? 'green' : 'amber'} /></td>
                    <td className="px-4 py-3"><Badge tone={e.result.eligible ? 'green' : 'red'}>{e.result.eligible ? 'Eligible' : 'Not eligible'}</Badge></td>
                    <td className="max-w-xs px-4 py-3 text-xs text-slate-500">{e.result.reasons[0] ?? 'All criteria met'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'applications' && (
        <Card>
          <CardHeader title="Applications" />
          {apps.length === 0 ? (
            <EmptyState icon={<Eye className="h-6 w-6" />} title="No applications yet" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {apps.map((a) => {
                const role = jobRoleRepo.getById(a.jobRoleId);
                return (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-medium text-slate-900">{role?.title} · {companyRepo.getById(a.companyId)?.name}</p>
                      <p className="text-xs text-slate-500">Applied {formatDate(a.appliedAt)} · {formatLpa(role?.packageLpa ?? 0)}</p>
                    </div>
                    <Badge tone={statusTone(a.status)}>{a.status}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}

      {tab === 'performance' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="space-y-4">
            <CardHeader title="Overall" subtitle="Weighted performance score" />
            <p className="text-4xl font-semibold text-slate-900">{perf.overallScore.toFixed(1)}</p>
            <p className="text-sm text-slate-500">Average {perf.averagePercent.toFixed(1)}% across {perf.testScores.length} test(s) and {perf.assignmentScores.length} assignment(s)</p>
            {perf.components.map((c) => (
              <ProgressBar key={c.key} value={c.value ?? 0} label={`${c.label}${c.value === null ? ' (n/a)' : ''}`} tone={(c.value ?? 0) >= 70 ? 'green' : 'blue'} />
            ))}
          </Card>
          <Card className="lg:col-span-2">
            <CardHeader title="Score trend" />
            <div className="h-72">
              {perf.trend.length === 0 ? (
                <EmptyState icon={<Eye className="h-6 w-6" />} title="No graded work yet" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={perf.trend} margin={{ left: -15, right: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => [`${v}%`, 'Score']} />
                    <Bar dataKey="percent" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {perf.strengths.map((s) => <Badge key={s} tone="green">Strength: {s}</Badge>)}
              {perf.weaknesses.map((s) => <Badge key={s} tone="amber">Improve: {s}</Badge>)}
            </div>
          </Card>
        </div>
      )}

      {/* Eligibility or resume drill-down */}
      <Modal
        open={!!viewRole}
        onClose={() => setViewRole(null)}
        title={viewRole === '__resume' ? `Resume · ${student.resume?.fileName ?? ''}` : `Eligibility · ${selectedRole?.role.title ?? ''}`}
        size="lg"
      >
        {viewRole === '__resume' && student.resume ? (
          student.resume.dataUrl && student.resume.mimeType === 'application/pdf' ? (
            <iframe title="Resume" src={student.resume.dataUrl} className="h-[70vh] w-full rounded-lg border" />
          ) : (
            <pre className="max-h-[60vh] overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-5 text-sm">{resumeSummary(student)}</pre>
          )
        ) : selectedRole ? (
          <EligibilityPanel result={selectedRole.result} />
        ) : null}
      </Modal>

      <EditStudentModal
        open={editOpen}
        student={student}
        onClose={() => setEditOpen(false)}
        onSaved={() => {
          setEditOpen(false);
          toast.success('Student information updated. Eligibility recalculated.');
        }}
      />
    </div>
  );
}

function SkillsView({ p }: { p: StudentProfile }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader title="Technical skills" />
        <div className="flex flex-wrap gap-2">{p.technicalSkills.map((s) => <Chip key={s} tone="blue">{s}</Chip>)}</div>
        <CardHeader title="Programming languages" />
        <div className="flex flex-wrap gap-2">{p.programmingLanguages.map((s) => <Chip key={s}>{s}</Chip>)}</div>
      </Card>
      <Card>
        <CardHeader title="Projects" />
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{p.projects.map((s) => <li key={s}>{s}</li>)}</ul>
        <div className="mt-5" />
        <CardHeader title="Certifications & internships" />
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
          {[...p.certifications, ...p.internships].map((s) => <li key={s}>{s}</li>)}
          {p.certifications.length + p.internships.length === 0 && <li className="list-none text-slate-500">None listed</li>}
        </ul>
      </Card>
    </div>
  );
}

function resumeSummary(s: Student): string {
  const p = s.profile;
  return [
    `Name: ${p.fullName}`,
    `Registration No: ${p.registrationNumber}`,
    `Branch: ${p.department} · Batch ${p.graduationYear}`,
    `CGPA: ${p.cgpa ?? '-'} · 10th: ${p.tenthPercentage ?? '-'}% · 12th: ${p.twelfthPercentage ?? '-'}%`,
    `Skills: ${p.technicalSkills.join(', ')}`,
    `Languages: ${p.programmingLanguages.join(', ')}`,
    `Projects:\n - ${p.projects.join('\n - ')}`,
  ].join('\n');
}

function EditStudentModal({ open, student, onClose, onSaved }: { open: boolean; student: Student; onClose: () => void; onSaved: () => void }) {
  const p = student.profile;
  const [form, setForm] = useState({
    fullName: p.fullName,
    phone: p.phone,
    department: p.department,
    graduationYear: p.graduationYear ? String(p.graduationYear) : '',
    cgpa: p.cgpa !== null ? String(p.cgpa) : '',
    tenth: p.tenthPercentage !== null ? String(p.tenthPercentage) : '',
    twelfth: p.twelfthPercentage !== null ? String(p.twelfthPercentage) : '',
    activeBacklogs: p.activeBacklogs !== null ? String(p.activeBacklogs) : '',
    totalBacklogs: p.totalBacklogs !== null ? String(p.totalBacklogs) : '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const num = (v: string) => (v.trim() === '' ? null : Number(v));

  const save = () => {
    const cgpa = num(form.cgpa);
    const tenth = num(form.tenth);
    const twelfth = num(form.twelfth);
    const active = num(form.activeBacklogs);
    const total = num(form.totalBacklogs);
    const errs: FormErrors = {
      fullName: validators.required(form.fullName, 'Full name'),
      phone: validators.phone(form.phone),
      department: validators.required(form.department, 'Department'),
      graduationYear: validators.required(form.graduationYear, 'Graduation year'),
      cgpa: validators.range(cgpa, 0, 10, 'CGPA'),
      tenth: validators.range(tenth, 0, 100, '10th percentage'),
      twelfth: validators.range(twelfth, 0, 100, '12th percentage'),
      activeBacklogs: validators.range(active, 0, 20, 'Active backlogs'),
      totalBacklogs: validators.range(total, 0, 50, 'Total backlogs'),
    };
    setErrors(errs);
    if (hasErrors(errs)) return;
    studentService.updateProfile(student.id, {
      ...p,
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      department: form.department as StudentProfile['department'],
      graduationYear: Number(form.graduationYear),
      cgpa,
      tenthPercentage: tenth,
      twelfthPercentage: twelfth,
      activeBacklogs: active,
      totalBacklogs: total,
    });
    onSaved();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit student information"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save}>Save changes</Button>
        </>
      }
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" required error={errors.fullName}><Input value={form.fullName} onChange={(e) => set('fullName', e.target.value)} error={errors.fullName} /></Field>
        <Field label="Phone" required error={errors.phone}><Input value={form.phone} onChange={(e) => set('phone', e.target.value)} error={errors.phone} /></Field>
        <Field label="Department" required error={errors.department}>
          <Select value={form.department} onChange={(e) => set('department', e.target.value)} error={errors.department}>
            <option value="">Select</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </Select>
        </Field>
        <Field label="Graduation year" required error={errors.graduationYear}>
          <Select value={form.graduationYear} onChange={(e) => set('graduationYear', e.target.value)} error={errors.graduationYear}>
            <option value="">Select</option>
            {GRADUATION_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
        </Field>
        <Field label="CGPA" required error={errors.cgpa}><Input type="number" step="0.01" value={form.cgpa} onChange={(e) => set('cgpa', e.target.value)} error={errors.cgpa} /></Field>
        <Field label="10th %" required error={errors.tenth}><Input type="number" step="0.01" value={form.tenth} onChange={(e) => set('tenth', e.target.value)} error={errors.tenth} /></Field>
        <Field label="12th %" required error={errors.twelfth}><Input type="number" step="0.01" value={form.twelfth} onChange={(e) => set('twelfth', e.target.value)} error={errors.twelfth} /></Field>
        <span />
        <Field label="Active backlogs" required error={errors.activeBacklogs}><Input type="number" value={form.activeBacklogs} onChange={(e) => set('activeBacklogs', e.target.value)} error={errors.activeBacklogs} /></Field>
        <Field label="Total backlogs" required error={errors.totalBacklogs}><Input type="number" value={form.totalBacklogs} onChange={(e) => set('totalBacklogs', e.target.value)} error={errors.totalBacklogs} /></Field>
      </div>
      <p className="mt-4 text-xs text-slate-500">Changes take effect immediately and re-run eligibility for every open job role.</p>
    </Modal>
  );
}


