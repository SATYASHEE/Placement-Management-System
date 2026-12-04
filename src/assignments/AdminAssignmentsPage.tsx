import { useState } from 'react';
import { CheckCircle2, ClipboardList, Eye, Plus, Trash2 } from 'lucide-react';
import { assignmentRepo, companyRepo, jobRoleRepo, studentRepo, submissionRepo, applicationRepo } from '@/core/repositories';
import { useRepo } from '@/core/store';
import { exportCsv, formatDate, formatDateTime, formatBytes, toDateTimeInput, fromDateTimeInput } from '@/core/utils';
import { assignmentService, type AssignmentInput } from '@/assignments/assignment.service';
import { hasErrors, splitList, validators, type FormErrors } from '@/core/validators';
import type { Assignment, Submission } from '@/models/types';
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, StatCard, Textarea } from '@/shared/components/ui';
import { DataTable, type Column } from '@/shared/components/DataTable';
import { useToast } from '@/shared/toast/ToastContext';
import { cn } from '@/utils/cn';

type Audience = 'all' | 'selected' | 'applicants';

interface FormState {
  title: string;
  description: string;
  instructions: string;
  attachments: string;
  dueDate: string;
  maxMarks: string;
  audience: Audience;
  studentIds: string[];
  roleId: string;
}

const EMPTY: FormState = {
  title: '',
  description: '',
  instructions: '',
  attachments: '',
  dueDate: '',
  maxMarks: '20',
  audience: 'all',
  studentIds: [],
  roleId: '',
};

export function AdminAssignmentsPage() {
  const assignments = useRepo(assignmentRepo);
  const submissions = useRepo(submissionRepo);
  const students = useRepo(studentRepo);
  const roles = useRepo(jobRoleRepo);
  const companies = useRepo(companyRepo);
  useRepo(applicationRepo);
  const toast = useToast();

  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<FormErrors>({});
  const [viewing, setViewing] = useState<Assignment | null>(null);
  const [evaluating, setEvaluating] = useState<{ sub: Submission; max: number } | null>(null);
  const [marks, setMarks] = useState('');
  const [feedback, setFeedback] = useState('');
  const [deleting, setDeleting] = useState<Assignment | null>(null);

  const totalSubs = submissions.length;
  const evaluatedCount = submissions.filter((s) => s.status === 'Evaluated').length;
  const now = Date.now();

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  const save = () => {
    const errs: FormErrors = {
      title: validators.required(form.title, 'Title'),
      description: form.description.trim().length < 10 ? 'Add a description (10+ characters)' : '',
      dueDate: form.dueDate ? '' : 'Due date is required',
      maxMarks: Number(form.maxMarks) > 0 && Number(form.maxMarks) <= 100 ? '' : 'Max marks must be 1–100',
      roleId: form.audience === 'applicants' && !form.roleId ? 'Select a job role' : '',
      studentIds: form.audience === 'selected' && form.studentIds.length === 0 ? 'Select at least one student' : '',
    };
    setErrors(errs);
    if (hasErrors(errs)) return;

    let assignedTo: string[] = [];
    let targetLabel = 'All Students';
    let companyId: string | null = null;
    if (form.audience === 'all') assignedTo = students.map((s) => s.id);
    if (form.audience === 'selected') {
      assignedTo = form.studentIds;
      targetLabel = `Selected students (${form.studentIds.length})`;
    }
    if (form.audience === 'applicants') {
      const role = roles.find((r) => r.id === form.roleId);
      const company = companies.find((c) => c.id === role?.companyId);
      assignedTo = [...new Set(applicantIdsOf(form.roleId))];
      targetLabel = `Applicants – ${role?.title ?? 'role'}`;
      companyId = company?.id ?? null;
    }

    const input: AssignmentInput = {
      title: form.title.trim(),
      description: form.description.trim(),
      instructions: splitList(form.instructions, /\n/),
      attachments: splitList(form.attachments, /,/).map((name) => ({ name, size: '—' })),
      dueDate: fromDateTimeInput(form.dueDate),
      maxMarks: Number(form.maxMarks),
      targetLabel,
      assignedTo,
      companyId,
    };
    try {
      assignmentService.create(input);
      toast.success(`Assignment published to ${assignedTo.length} student(s).`);
      setCreating(false);
      setForm(EMPTY);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const submitEvaluation = () => {
    if (!evaluating) return;
    const m = Number(marks);
    if (marks.trim() === '' || Number.isNaN(m)) return toast.error('Enter marks for this submission.');
    try {
      assignmentService.evaluate(evaluating.sub.id, m, feedback);
      toast.success('Evaluation saved. The student has been notified.');
      setEvaluating(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const columns: Column<Assignment>[] = [
    {
      key: 'title',
      header: 'Assignment',
      sortValue: (a) => a.title,
      render: (a) => (
        <div>
          <p className="font-medium text-slate-900">{a.title}</p>
          <p className="text-xs text-slate-500">{a.targetLabel}</p>
        </div>
      ),
    },
    { key: 'due', header: 'Due', sortValue: (a) => a.dueDate, render: (a) => <span className={new Date(a.dueDate).getTime() < now ? 'text-red-600' : ''}>{formatDateTime(a.dueDate)}</span> },
    { key: 'max', header: 'Marks', sortValue: (a) => a.maxMarks, render: (a) => a.maxMarks },
    {
      key: 'subs',
      header: 'Submissions',
      sortValue: (a) => submissionRepo.getAll().filter((s) => s.assignmentId === a.id).length,
      render: (a) => {
        const subs = submissions.filter((s) => s.assignmentId === a.id);
        return (
          <div className="text-sm">
            <span className="font-medium">{subs.length}</span> <span className="text-slate-400">/ {a.assignedTo.length}</span>
            <p className="text-xs text-emerald-700">{subs.filter((s) => s.status === 'Evaluated').length} evaluated</p>
          </div>
        );
      },
    },
    {
      key: 'state',
      header: 'Window',
      render: (a) => <Badge tone={new Date(a.dueDate).getTime() < now ? 'slate' : 'green'}>{new Date(a.dueDate).getTime() < now ? 'Closed' : 'Open'}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      render: (a) => (
        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
          <Button size="sm" variant="ghost" icon={<Eye className="h-4 w-4" />} onClick={() => setViewing(a)}>Submissions</Button>
          <Button size="sm" variant="ghost" className="text-red-600" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDeleting(a)}>Delete</Button>
        </div>
      ),
    },
  ];

  const subColumns: Column<Submission>[] = [
    {
      key: 'student',
      header: 'Student',
      sortValue: (s) => students.find((x) => x.id === s.studentId)?.profile.fullName ?? '',
      render: (s) => {
        const st = students.find((x) => x.id === s.studentId);
        return <div><p className="font-medium text-slate-900">{st?.profile.fullName}</p><p className="text-xs text-slate-500">{st?.profile.registrationNumber}</p></div>;
      },
    },
    { key: 'file', header: 'File', render: (s) => <span className="text-xs">{s.fileName} <span className="text-slate-400">({formatBytes(s.fileSize)})</span></span> },
    { key: 'at', header: 'Submitted', sortValue: (s) => s.submittedAt, render: (s) => formatDateTime(s.submittedAt) },
    { key: 'status', header: 'Status', sortValue: (s) => s.status, render: (s) => <Badge tone={s.status === 'Evaluated' ? 'green' : 'sky'}>{s.status}</Badge> },
    { key: 'marks', header: 'Marks', sortValue: (s) => s.marks ?? -1, render: (s) => (s.marks !== null ? `${s.marks}/${viewing?.maxMarks ?? ''}` : '—') },
    {
      key: 'eval',
      header: '',
      render: (s) => (
        <Button
          size="sm"
          variant="secondary"
          icon={<CheckCircle2 className="h-4 w-4" />}
          onClick={() => {
            setMarks(s.marks !== null ? String(s.marks) : '');
            setFeedback(s.feedback);
            setEvaluating({ sub: s, max: viewing?.maxMarks ?? 100 });
          }}
        >
          {s.status === 'Evaluated' ? 'Re-evaluate' : 'Evaluate'}
        </Button>
      ),
    },
  ];

  const viewingSubs = viewing ? submissions.filter((s) => s.assignmentId === viewing.id) : [];
  const studentsMissing = viewing ? viewing.assignedTo.filter((id) => !viewingSubs.some((s) => s.studentId === id)) : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assignments"
        description="Create assignments for all students, selected students or the applicants of a job role. Review and evaluate submissions."
        actions={
          <>
            <Button variant="outline" onClick={() => { exportCsv('assignments.csv', ['Title', 'Target', 'Due', 'Max marks', 'Assigned', 'Submitted', 'Evaluated'], assignments.map((a) => { const subs = submissions.filter((s) => s.assignmentId === a.id); return [a.title, a.targetLabel, formatDate(a.dueDate), a.maxMarks, a.assignedTo.length, subs.length, subs.filter((s) => s.status === 'Evaluated').length]; })); toast.success('Assignment summary exported.'); }}>Export summary</Button>
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setErrors({}); setForm(EMPTY); setCreating(true); }}>Create assignment</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Assignments" value={assignments.length} icon={<ClipboardList className="h-5 w-5" />} tone="blue" />
        <StatCard label="Submissions" value={totalSubs} icon={<ClipboardList className="h-5 w-5" />} tone="sky" />
        <StatCard label="Evaluated" value={evaluatedCount} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" hint={`${totalSubs - evaluatedCount} awaiting review`} />
      </div>

      <Card className="p-4">
        <DataTable columns={columns} rows={[...assignments].sort((a, b) => b.createdAt.localeCompare(a.createdAt))} rowKey={(a) => a.id} pageSize={8} emptyTitle="No assignments yet" emptyDescription="Create an assignment to share with students." />
      </Card>

      {/* Create */}
      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Create assignment"
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreating(false)}>Cancel</Button>
            <Button onClick={save} icon={<Plus className="h-4 w-4" />}>Publish assignment</Button>
          </>
        }
      >
        <div className="grid gap-5 lg:grid-cols-2">
          <Field label="Title" required error={errors.title} className="lg:col-span-2"><Input value={form.title} onChange={(e) => set('title', e.target.value)} error={errors.title} placeholder="e.g. Binary Search Tree Implementation" /></Field>
          <Field label="Description" required error={errors.description} className="lg:col-span-2"><Textarea value={form.description} onChange={(e) => set('description', e.target.value)} error={errors.description} /></Field>
          <Field label="Instructions" hint="One instruction per line"><Textarea value={form.instructions} onChange={(e) => set('instructions', e.target.value)} /></Field>
          <Field label="Attachments" hint="File names, comma separated"><Textarea value={form.attachments} onChange={(e) => set('attachments', e.target.value)} placeholder="brief.pdf, sample_data.csv" /></Field>
          <Field label="Due date & time" required error={errors.dueDate}><Input type="datetime-local" value={form.dueDate || toDateTimeInput(new Date(Date.now() + 7 * 86_400_000).toISOString())} onChange={(e) => set('dueDate', e.target.value)} error={errors.dueDate} /></Field>
          <Field label="Max marks" required error={errors.maxMarks}><Input type="number" min={1} max={100} value={form.maxMarks} onChange={(e) => set('maxMarks', e.target.value)} error={errors.maxMarks} /></Field>
          <Field label="Assign to">
            <Select value={form.audience} onChange={(e) => set('audience', e.target.value as Audience)}>
              <option value="all">All students</option>
              <option value="selected">Selected students</option>
              <option value="applicants">Applicants of a job role</option>
            </Select>
          </Field>
          {form.audience === 'applicants' && (
            <Field label="Job role" required error={errors.roleId}>
              <Select value={form.roleId} onChange={(e) => set('roleId', e.target.value)} error={errors.roleId}>
                <option value="">Select role</option>
                {roles.map((r) => <option key={r.id} value={r.id}>{companies.find((c) => c.id === r.companyId)?.name} · {r.title}</option>)}
              </Select>
            </Field>
          )}
          {form.audience === 'selected' && (
            <div className="lg:col-span-2">
              <p className="mb-2 text-sm font-medium text-slate-700">Choose students <span className="text-slate-400">({form.studentIds.length} selected)</span></p>
              {errors.studentIds && <p className="mb-2 text-xs text-red-600">{errors.studentIds}</p>}
              <div className="grid max-h-56 gap-2 overflow-y-auto rounded-xl border border-slate-200 p-3 sm:grid-cols-2">
                {students.map((s) => {
                  const on = form.studentIds.includes(s.id);
                  return (
                    <label key={s.id} className={cn('flex cursor-pointer items-center gap-3 rounded-lg border p-2.5 text-sm', on ? 'border-[#2563eb] bg-blue-50' : 'border-slate-200 hover:bg-slate-50')}>
                      <input type="checkbox" checked={on} onChange={() => set('studentIds', on ? form.studentIds.filter((x) => x !== s.id) : [...form.studentIds, s.id])} className="h-4 w-4 rounded text-[#2563eb]" />
                      <span className="min-w-0"><span className="block truncate font-medium text-slate-800">{s.profile.fullName}</span><span className="text-xs text-slate-500">{s.profile.registrationNumber}</span></span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Submissions */}
      <Modal open={!!viewing} onClose={() => setViewing(null)} title={`Submissions · ${viewing?.title ?? ''}`} size="xl">
        {viewing && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-4">
              <MiniStat label="Assigned" value={viewing.assignedTo.length} />
              <MiniStat label="Submitted" value={viewingSubs.length} />
              <MiniStat label="Evaluated" value={viewingSubs.filter((s) => s.status === 'Evaluated').length} />
              <MiniStat label="Not submitted" value={studentsMissing.length} tone="text-red-600" />
            </div>
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={() => exportCsv(`${viewing.title}-marks.csv`.replace(/\s+/g, '-'), ['Name', 'Registration', 'Status', 'Marks', 'Feedback'], viewing.assignedTo.map((id) => { const st = students.find((x) => x.id === id); const s = viewingSubs.find((x) => x.studentId === id); return [st?.profile.fullName ?? '', st?.profile.registrationNumber ?? '', s?.status ?? 'Not submitted', s?.marks ?? '', s?.feedback ?? '']; }))}>Export marks CSV</Button>
            </div>
            {viewingSubs.length === 0 ? (
              <EmptyState icon={<ClipboardList className="h-6 w-6" />} title="No submissions yet" />
            ) : (
              <DataTable columns={subColumns} rows={viewingSubs} rowKey={(s) => s.id} pageSize={6} />
            )}
          </div>
        )}
      </Modal>

      {/* Evaluate */}
      <Modal
        open={!!evaluating}
        onClose={() => setEvaluating(null)}
        title="Evaluate submission"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setEvaluating(null)}>Cancel</Button>
            <Button variant="success" onClick={submitEvaluation}>Save evaluation</Button>
          </>
        }
      >
        {evaluating && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">File: <span className="font-medium text-slate-900">{evaluating.sub.fileName}</span></p>
            <Field label={`Marks (out of ${evaluating.max})`} required>
              <Input type="number" min={0} max={evaluating.max} value={marks} onChange={(e) => setMarks(e.target.value)} />
            </Field>
            <Field label="Feedback">
              <Textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Strengths, gaps and next steps" />
            </Field>
          </div>
        )}
      </Modal>

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete assignment?"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="danger" onClick={() => { if (deleting) { assignmentService.remove(deleting.id); toast.success('Assignment deleted.'); } setDeleting(null); }}>Delete</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">All submissions for <span className="font-semibold">{deleting?.title}</span> will be removed as well.</p>
      </Modal>
    </div>
  );
}

/** Applicant ids for a job role (kept outside render to keep the handler readable). */
function applicantIdsOf(roleId: string): string[] {
  return applicationRepo.getAll().filter((a) => a.jobRoleId === roleId).map((a) => a.studentId);
}

function MiniStat({ label, value, tone = 'text-slate-900' }: { label: string; value: number; tone?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className={cn('mt-1 text-2xl font-semibold', tone)}>{value}</p>
    </div>
  );
}


