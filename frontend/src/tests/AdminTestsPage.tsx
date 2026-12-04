import { useState } from 'react';
import { Award, Download, ListChecks, Pencil, Plus, Trash2, Trophy } from 'lucide-react';
import { applicationRepo, attemptRepo, companyRepo, studentRepo, testRepo } from '@/core/repositories';
import { useRepo } from '@/core/store';
import { exportCsv, formatClock, formatDate, formatDateTime, fromDateTimeInput, toDateTimeInput } from '@/core/utils';
import { TEST_CATEGORIES, type OnlineTest, type TestAttempt, type TestCategory } from '@/models/types';
import { testService, type TestInput, type TestState } from '@/tests/test.service';
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, StatCard, Tabs, ProgressBar } from '@/shared/components/ui';
import { DataTable, type Column } from '@/shared/components/DataTable';
import { useToast } from '@/shared/toast/ToastContext';

type Tab = 'tests' | 'results';

interface FormState {
  title: string;
  companyId: string;
  category: TestCategory;
  durationMin: string;
  totalMarks: string;
  passingMarks: string;
  numQuestions: string;
  startAt: string;
  endAt: string;
}

const STATE_TONE: Record<TestState, 'violet' | 'green' | 'slate'> = { Upcoming: 'violet', Live: 'green', Ended: 'slate' };

const blankForm = (): FormState => {
  const start = Date.now() + 86_400_000;
  return {
    title: '',
    companyId: '',
    category: 'Technical',
    durationMin: '30',
    totalMarks: '20',
    passingMarks: '12',
    numQuestions: '10',
    startAt: toDateTimeInput(new Date(start).toISOString()),
    endAt: toDateTimeInput(new Date(start + 3 * 86_400_000).toISOString()),
  };
};

export function AdminTestsPage() {
  const tests = useRepo(testRepo);
  const attempts = useRepo(attemptRepo);
  const companies = useRepo(companyRepo);
  const students = useRepo(studentRepo);
  useRepo(applicationRepo);
  const toast = useToast();

  const [tab, setTab] = useState<Tab>('tests');
  const [editing, setEditing] = useState<OnlineTest | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormState>(blankForm);
  const [resultTestId, setResultTestId] = useState<string>('');
  const [deleting, setDeleting] = useState<OnlineTest | null>(null);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  const openCreate = () => {
    setEditing(null);
    setForm(blankForm());
    setCreating(true);
  };
  const openEdit = (t: OnlineTest) => {
    setEditing(t);
    setForm({
      title: t.title,
      companyId: t.companyId ?? '',
      category: t.category,
      durationMin: String(t.durationMin),
      totalMarks: String(t.totalMarks),
      passingMarks: String(t.passingMarks),
      numQuestions: String(t.questions.length),
      startAt: toDateTimeInput(t.startAt),
      endAt: toDateTimeInput(t.endAt),
    });
    setCreating(true);
  };

  const save = () => {
    const input: TestInput = {
      id: editing?.id,
      title: form.title,
      companyId: form.companyId || null,
      category: form.category,
      durationMin: Number(form.durationMin),
      totalMarks: Number(form.totalMarks),
      passingMarks: Number(form.passingMarks),
      numQuestions: Number(form.numQuestions),
      startAt: fromDateTimeInput(form.startAt),
      endAt: fromDateTimeInput(form.endAt),
    };
    const error = testService.validate(input);
    if (error) return toast.error(error);
    try {
      if (editing) testService.update(editing.id, input);
      else testService.create(input);
      toast.success(editing ? 'Test updated and schedule saved.' : 'Test created and scheduled. Eligible students have been notified.');
      setCreating(false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const testColumns: Column<OnlineTest>[] = [
    { key: 'title', header: 'Test', sortValue: (t) => t.title, render: (t) => <div><p className="font-medium text-slate-900">{t.title}</p><p className="text-xs text-slate-500">{t.companyName} · {t.category}</p></div> },
    { key: 'start', header: 'Schedule', sortValue: (t) => t.startAt, render: (t) => <span className="text-xs text-slate-600">{formatDateTime(t.startAt)}<br />to {formatDateTime(t.endAt)}</span> },
    { key: 'cfg', header: 'Config', render: (t) => <span className="text-xs text-slate-600">{t.durationMin} min · {t.questions.length} Q · {t.totalMarks} marks (pass {t.passingMarks})</span> },
    { key: 'state', header: 'Status', sortValue: (t) => testService.stateOf(t), render: (t) => <Badge tone={STATE_TONE[testService.stateOf(t)]}>{testService.stateOf(t)}</Badge> },
    { key: 'att', header: 'Attempts', sortValue: (t) => attempts.filter((a) => a.testId === t.id).length, render: (t) => attempts.filter((a) => a.testId === t.id).length },
    {
      key: 'actions',
      header: '',
      render: (t) => (
        <div className="flex flex-wrap gap-1" onClick={(e) => e.stopPropagation()}>
          <Button size="sm" variant="ghost" icon={<Trophy className="h-4 w-4" />} onClick={() => { setResultTestId(t.id); setTab('results'); }}>Results</Button>
          <Button size="sm" variant="ghost" icon={<Pencil className="h-4 w-4" />} onClick={() => openEdit(t)}>Edit</Button>
          <Button size="sm" variant="ghost" className="text-red-600" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDeleting(t)}>Delete</Button>
        </div>
      ),
    },
  ];

  const selectedTest = tests.find((t) => t.id === resultTestId) ?? tests[0];
  const ranking = selectedTest ? testService.rankingFor(selectedTest.id) : [];
  const avgPct = ranking.length ? ranking.reduce((s, a) => s + a.percentage, 0) / ranking.length : 0;
  const passRate = ranking.length ? (ranking.filter((a) => a.passed).length / ranking.length) * 100 : 0;

  type RankRow = { rank: number; attempt: TestAttempt };
  const rankRows: RankRow[] = ranking.map((attempt, i) => ({ rank: i + 1, attempt }));
  const rankColumns: Column<RankRow>[] = [
    { key: 'rank', header: 'Rank', sortValue: (r) => r.rank, render: (r) => <span className={r.rank <= 3 ? 'font-bold text-[#1e3a8a]' : ''}>#{r.rank}</span> },
    {
      key: 'name',
      header: 'Student',
      sortValue: (r) => students.find((s) => s.id === r.attempt.studentId)?.profile.fullName ?? '',
      render: (r) => {
        const st = students.find((s) => s.id === r.attempt.studentId);
        return <div><p className="font-medium text-slate-900">{st?.profile.fullName}</p><p className="text-xs text-slate-500">{st?.profile.registrationNumber} · {st?.profile.department}</p></div>;
      },
    },
    { key: 'score', header: 'Score', sortValue: (r) => r.attempt.score, render: (r) => `${r.attempt.score}/${r.attempt.totalMarks}` },
    { key: 'pct', header: 'Percentage', sortValue: (r) => r.attempt.percentage, render: (r) => <ProgressBar value={r.attempt.percentage} className="w-28" label={`${r.attempt.percentage}%`} tone={r.attempt.passed ? 'green' : 'amber'} /> },
    { key: 'time', header: 'Time', sortValue: (r) => r.attempt.timeTakenSec, render: (r) => formatClock(r.attempt.timeTakenSec) },
    { key: 'result', header: 'Result', sortValue: (r) => (r.attempt.passed ? 1 : 0), render: (r) => <Badge tone={r.attempt.passed ? 'green' : 'red'}>{r.attempt.passed ? 'Passed' : 'Not passed'}</Badge> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Online Tests"
        description="Create timed MCQ tests for companies or the whole batch, schedule them and rank students by performance."
        actions={
          tab === 'tests' ? (
            <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>Create test</Button>
          ) : selectedTest ? (
            <Button variant="outline" icon={<Download className="h-4 w-4" />} onClick={() => {
              exportCsv(`${selectedTest.title}-ranking.csv`.replace(/\s+/g, '-'), ['Rank', 'Name', 'Registration', 'Branch', 'Score', 'Total', 'Percentage', 'Time (sec)', 'Result'], rankRows.map((r) => { const st = students.find((s) => s.id === r.attempt.studentId); return [r.rank, st?.profile.fullName ?? '', st?.profile.registrationNumber ?? '', st?.profile.department ?? '', r.attempt.score, r.attempt.totalMarks, r.attempt.percentage, r.attempt.timeTakenSec, r.attempt.passed ? 'Passed' : 'Not passed']; }));
              toast.success('Ranking exported to CSV.');
            }}>Export ranking CSV</Button>
          ) : null
        }
      />

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { key: 'tests', label: 'Tests & schedule', count: tests.length },
          { key: 'results', label: 'Results & ranking' },
        ]}
      />

      {tab === 'tests' ? (
        <Card className="p-4">
          <DataTable columns={testColumns} rows={[...tests].sort((a, b) => b.startAt.localeCompare(a.startAt))} rowKey={(t) => t.id} pageSize={8} emptyTitle="No tests scheduled" emptyDescription="Create a test to let students practise and qualify." />
        </Card>
      ) : !selectedTest ? (
        <EmptyState icon={<ListChecks className="h-6 w-6" />} title="No tests yet" description="Create a test first to view its results." />
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-4">
            <Field label="Test">
              <Select value={selectedTest.id} onChange={(e) => setResultTestId(e.target.value)} className="min-w-[320px]">
                {tests.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </Select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <StatCard label="Attempts" value={ranking.length} icon={<ListChecks className="h-5 w-5" />} tone="blue" />
            <StatCard label="Average" value={`${avgPct.toFixed(1)}%`} icon={<Award className="h-5 w-5" />} tone="violet" />
            <StatCard label="Pass rate" value={`${passRate.toFixed(0)}%`} icon={<Trophy className="h-5 w-5" />} tone="green" />
            <StatCard label="Top score" value={ranking[0] ? `${ranking[0].score}/${ranking[0].totalMarks}` : '—'} icon={<Trophy className="h-5 w-5" />} tone="amber" />
          </div>
          <Card className="p-4">
            <div className="mb-3 px-2 text-sm text-slate-600">
              Ranking by score, ties broken by time taken · {formatDate(selectedTest.startAt)} – {formatDate(selectedTest.endAt)} · {selectedTest.companyName}
            </div>
            <DataTable columns={rankColumns} rows={rankRows} rowKey={(r) => r.attempt.id} pageSize={10} emptyTitle="No attempts yet" emptyDescription="Ranking appears once students submit this test." />
          </Card>
        </>
      )}

      {/* Create / edit */}
      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title={editing ? `Edit · ${editing.title}` : 'Create online test'}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreating(false)}>Cancel</Button>
            <Button onClick={save}>{editing ? 'Save schedule' : 'Create & schedule'}</Button>
          </>
        }
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Test title" required className="sm:col-span-2"><Input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Infosys – Aptitude Screening" /></Field>
          <Field label="Company" hint="Leave as general to open the test to all students">
            <Select value={form.companyId} onChange={(e) => set('companyId', e.target.value)}>
              <option value="">General / multi-company</option>
              {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Category">
            <Select value={form.category} onChange={(e) => set('category', e.target.value as TestCategory)}>
              {TEST_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </Field>
          <Field label="Duration (minutes)" required><Input type="number" min={5} max={240} value={form.durationMin} onChange={(e) => set('durationMin', e.target.value)} /></Field>
          <Field label="Number of questions" required><Input type="number" min={1} max={50} value={form.numQuestions} onChange={(e) => set('numQuestions', e.target.value)} /></Field>
          <Field label="Total marks" required><Input type="number" min={1} value={form.totalMarks} onChange={(e) => set('totalMarks', e.target.value)} /></Field>
          <Field label="Passing marks" required><Input type="number" min={0} value={form.passingMarks} onChange={(e) => set('passingMarks', e.target.value)} /></Field>
          <Field label="Start date & time" required><Input type="datetime-local" value={form.startAt} onChange={(e) => set('startAt', e.target.value)} /></Field>
          <Field label="End date & time" required><Input type="datetime-local" value={form.endAt} onChange={(e) => set('endAt', e.target.value)} /></Field>
        </div>
        <p className="mt-4 text-xs text-slate-500">
          Marks per question = total marks ÷ number of questions. Questions are drawn from the {form.category} question bank.
        </p>
      </Modal>

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete test?"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="danger" onClick={() => { if (deleting) { testService.remove(deleting.id); toast.success('Test deleted.'); } setDeleting(null); }}>Delete</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">All attempts for <span className="font-semibold">{deleting?.title}</span> will be deleted.</p>
      </Modal>
    </div>
  );
}
