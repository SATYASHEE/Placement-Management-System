import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ClipboardList, Clock, Download, FileUp, Paperclip, Send, Trophy } from 'lucide-react';
import { sessionStore, assignmentRepo, submissionRepo } from '@/core/repositories';
import { useRepo, useValue } from '@/core/store';
import { SUBMISSION_EXTENSIONS, MAX_SUBMISSION_BYTES } from '@/core/constants';
import { countdown, downloadText, formatBytes, formatDate, formatDateTime } from '@/core/utils';
import { assignmentService, type AssignmentState } from '@/assignments/assignment.service';
import { Badge, Button, Card, CardHeader, EmptyState, Modal, PageHeader, ProgressBar, Tabs } from '@/shared/components/ui';
import { useToast } from '@/shared/toast/ToastContext';
import { cn } from '@/utils/cn';

const STATE_TONE: Record<AssignmentState, 'amber' | 'red' | 'sky' | 'green'> = {
  Pending: 'amber',
  Overdue: 'red',
  Submitted: 'sky',
  Evaluated: 'green',
};

/** Shows the assignment list, or a single assignment detail with upload when an :id is present. */
export function StudentAssignmentsPage() {
  const { id } = useParams();
  return id ? <AssignmentDetail id={id} /> : <AssignmentList />;
}

function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

function AssignmentList() {
  const session = useValue(sessionStore);
  useRepo(assignmentRepo);
  useRepo(submissionRepo);
  const now = useNow();
  const [tab, setTab] = useState<'all' | AssignmentState>('all');
  const studentId = session?.userId ?? '';

  const items = assignmentService.listForStudent(studentId).map((a) => {
    const sub = assignmentService.submissionFor(a.id, studentId);
    return { a, sub, state: assignmentService.stateOf(a, sub, now) };
  });
  const count = (s: AssignmentState) => items.filter((i) => i.state === s).length;
  const visible = tab === 'all' ? items : items.filter((i) => i.state === tab);

  const evaluated = items.filter((i) => i.sub?.status === 'Evaluated' && i.sub.marks !== null);
  const avgPct = evaluated.length ? Math.round(evaluated.reduce((s, i) => s + ((i.sub?.marks ?? 0) / i.a.maxMarks) * 100, 0) / evaluated.length) : null;

  return (
    <div className="space-y-6">
      <PageHeader title="Assignments" description="Review instructions, upload your solution before the deadline and track evaluation feedback." />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex items-center gap-4"><Clock className="h-8 w-8 text-amber-500" /><div><p className="text-sm text-slate-500">Pending</p><p className="text-2xl font-semibold">{count('Pending') + count('Overdue')}</p></div></Card>
        <Card className="flex items-center gap-4"><CheckCircle2 className="h-8 w-8 text-sky-500" /><div><p className="text-sm text-slate-500">Submitted</p><p className="text-2xl font-semibold">{count('Submitted')}</p></div></Card>
        <Card className="flex items-center gap-4"><Trophy className="h-8 w-8 text-emerald-500" /><div><p className="text-sm text-slate-500">Average score</p><p className="text-2xl font-semibold">{avgPct !== null ? `${avgPct}%` : '—'}</p></div></Card>
      </div>

      <Tabs<'all' | AssignmentState>
        value={tab}
        onChange={setTab}
        items={[
          { key: 'all', label: 'All', count: items.length },
          { key: 'Pending', label: 'Pending', count: count('Pending') },
          { key: 'Overdue', label: 'Overdue', count: count('Overdue') },
          { key: 'Submitted', label: 'Submitted', count: count('Submitted') },
          { key: 'Evaluated', label: 'Evaluated', count: count('Evaluated') },
        ]}
      />

      {visible.length === 0 ? (
        <EmptyState icon={<ClipboardList className="h-6 w-6" />} title="No assignments here" description="New assignments from the placement cell will appear here." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {visible.map(({ a, sub, state }) => {
            const cd = countdown(a.dueDate, now);
            return (
              <Card key={a.id} className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold text-slate-900">{a.title}</h3>
                    <p className="text-xs text-slate-500">{a.targetLabel}</p>
                  </div>
                  <Badge tone={STATE_TONE[state]}>{state}</Badge>
                </div>
                <p className="line-clamp-2 text-sm text-slate-600">{a.description}</p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
                  <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> Due {formatDate(a.dueDate)}</span>
                  {state === 'Pending' && <Badge tone={cd.ms < 2 * 86_400_000 ? 'red' : 'amber'}>{cd.label}</Badge>}
                  <span>{a.maxMarks} marks</span>
                  {sub?.status === 'Evaluated' && <span className="font-semibold text-emerald-700">Score {sub.marks}/{a.maxMarks}</span>}
                </div>
                <div className="mt-auto flex justify-end">
                  <Link to={`/student/assignments/${a.id}`}>
                    <Button size="sm" variant={state === 'Pending' ? 'primary' : 'outline'}>{state === 'Pending' ? 'Open & submit' : 'View details'}</Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AssignmentDetail({ id }: { id: string }) {
  const session = useValue(sessionStore);
  useRepo(assignmentRepo);
  useRepo(submissionRepo);
  const navigate = useNavigate();
  const toast = useToast();
  const now = useNow(1000);
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const studentId = session?.userId ?? '';
  const a = assignmentService.getAssignment(id);
  if (!a || !a.assignedTo.includes(studentId)) {
    return (
      <EmptyState
        icon={<ClipboardList className="h-6 w-6" />}
        title="Assignment not found"
        description="It may not be assigned to you."
        action={<Link to="/student/assignments" className="text-sm font-medium text-[#2563eb]">Back to assignments</Link>}
      />
    );
  }

  const sub = assignmentService.submissionFor(a.id, studentId);
  const state = assignmentService.stateOf(a, sub, now);
  const cd = countdown(a.dueDate, now);
  const canSubmit = !sub && state === 'Pending';

  const pickFile = (f: File | undefined) => {
    if (!f) return;
    const ext = f.name.slice(f.name.lastIndexOf('.')).toLowerCase();
    if (!SUBMISSION_EXTENSIONS.includes(ext)) return toast.error('Allowed formats: PDF, DOC, DOCX or ZIP.');
    if (f.size > MAX_SUBMISSION_BYTES) return toast.error('Submission must be 5 MB or smaller.');
    setFile(f);
  };

  const submit = () => {
    if (!file) return toast.warning('Choose your solution file first.');
    setSubmitting(true);
    setTimeout(() => {
      try {
        assignmentService.submit(a.id, studentId, file);
        toast.success('Assignment submitted successfully!');
        setFile(null);
      } catch (e) {
        toast.error((e as Error).message);
      } finally {
        setSubmitting(false);
        setConfirmOpen(false);
      }
    }, 600);
  };

  const downloadAttachment = (name: string) => {
    downloadText(name, `Placeholder for "${name}" from assignment "${a.title}".\nIn the production system this file is served by the backend.`, 'text/plain;charset=utf-8');
    toast.info(`Downloading ${name}`);
  };

  return (
    <div className="space-y-6">
      <button onClick={() => navigate('/student/assignments')} className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" /> All assignments
      </button>

      <PageHeader title={a.title} description={`${a.targetLabel} · ${a.maxMarks} marks`} actions={<Badge tone={STATE_TONE[state]}>{state}</Badge>} />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHeader title="Description" />
            <p className="text-sm leading-relaxed text-slate-700">{a.description}</p>
          </Card>
          <Card>
            <CardHeader title="Instructions" />
            <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
              {a.instructions.map((i) => <li key={i}>{i}</li>)}
            </ol>
          </Card>
          <Card>
            <CardHeader title="Attachments" subtitle="Download reference material before you start" />
            <ul className="divide-y divide-slate-100">
              {a.attachments.map((f) => (
                <li key={f.name} className="flex items-center justify-between py-3">
                  <span className="flex items-center gap-3 text-sm text-slate-800"><Paperclip className="h-4 w-4 text-slate-400" /> {f.name} <span className="text-xs text-slate-400">{f.size}</span></span>
                  <Button size="sm" variant="outline" icon={<Download className="h-4 w-4" />} onClick={() => downloadAttachment(f.name)}>Download</Button>
                </li>
              ))}
              {a.attachments.length === 0 && <li className="py-3 text-sm text-slate-500">No attachments.</li>}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Deadline" />
            <p className="text-sm text-slate-600">Due {formatDateTime(a.dueDate)}</p>
            <p className={cn('mt-2 text-2xl font-semibold', cd.overdue ? 'text-red-600' : 'text-slate-900')}>{sub ? 'Submitted' : cd.label}</p>
            {!sub && !cd.overdue && <ProgressBar className="mt-4" value={Math.max(0, Math.min(100, 100 - (cd.ms / (14 * 86_400_000)) * 100))} tone={cd.ms < 2 * 86_400_000 ? 'red' : 'blue'} />}
          </Card>

          <Card>
            <CardHeader title="Your submission" />
            {sub ? (
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                  <FileUp className="h-5 w-5 text-[#2563eb]" />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{sub.fileName}</p>
                    <p className="text-xs text-slate-500">{formatBytes(sub.fileSize)} · {formatDateTime(sub.submittedAt)}</p>
                  </div>
                </div>
                <Badge tone={sub.status === 'Evaluated' ? 'green' : 'sky'}>{sub.status}</Badge>
                {sub.status === 'Evaluated' && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="text-sm font-semibold text-emerald-800">Marks: {sub.marks} / {a.maxMarks}</p>
                    <ProgressBar className="mt-2" value={((sub.marks ?? 0) / a.maxMarks) * 100} tone="green" />
                    <p className="mt-3 text-sm text-slate-700"><span className="font-medium">Feedback:</span> {sub.feedback || 'No written feedback.'}</p>
                  </div>
                )}
                {sub.status === 'Submitted' && <p className="text-xs text-slate-500">Awaiting evaluation by the placement cell. You can't resubmit once the deadline passes.</p>}
              </div>
            ) : canSubmit ? (
              <div className="space-y-4">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileRef.current?.click()}
                  onKeyDown={(e) => e.key === 'Enter' && fileRef.current?.click()}
                  className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-slate-300 p-6 text-center hover:border-[#2563eb] hover:bg-blue-50/40"
                >
                  <FileUp className="h-7 w-7 text-[#2563eb]" />
                  <p className="text-sm font-medium text-slate-800">{file ? file.name : 'Click to choose your solution'}</p>
                  <p className="text-xs text-slate-500">{file ? formatBytes(file.size) : 'PDF, DOC, DOCX or ZIP · max 5 MB'}</p>
                </div>
                <input ref={fileRef} type="file" accept={SUBMISSION_EXTENSIONS.join(',')} className="hidden" onChange={(e) => pickFile(e.target.files?.[0])} aria-label="Choose solution file" />
                <Button className="w-full" disabled={!file} icon={<Send className="h-4 w-4" />} onClick={() => setConfirmOpen(true)}>
                  Submit assignment
                </Button>
              </div>
            ) : (
              <p className="text-sm text-slate-500">The submission window has closed. Contact the placement cell if you need an extension.</p>
            )}
          </Card>
        </div>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Submit assignment?"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Review again</Button>
            <Button loading={submitting} onClick={submit} icon={<CheckCircle2 className="h-4 w-4" />}>Yes, submit</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          You're submitting <span className="font-medium text-slate-900">{file?.name}</span>. You can't change it after the placement cell evaluates it.
        </p>
      </Modal>
    </div>
  );
}
