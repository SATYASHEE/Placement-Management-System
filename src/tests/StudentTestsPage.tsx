import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CalendarClock, CheckCircle2, Clock, ListChecks, Play, XCircle } from 'lucide-react';
import { sessionStore, testRepo, attemptRepo, applicationRepo } from '@/core/repositories';
import { useRepo, useValue } from '@/core/store';
import { exportCsv, formatDate, formatDateTime, formatClock } from '@/core/utils';
import { testService, type TestState } from '@/tests/test.service';
import type { OnlineTest, TestAttempt } from '@/models/types';
import { Badge, Button, Card, EmptyState, Modal, PageHeader, Tabs, StatCard } from '@/shared/components/ui';
import { DataTable, type Column } from '@/shared/components/DataTable';

const STATE_TONE: Record<TestState, 'violet' | 'green' | 'slate'> = { Upcoming: 'violet', Live: 'green', Ended: 'slate' };

export function StudentTestsPage() {
  const session = useValue(sessionStore);
  useRepo(testRepo);
  useRepo(attemptRepo);
  useRepo(applicationRepo);
  const studentId = session?.userId ?? '';
  const [tab, setTab] = useState<'upcoming' | 'live' | 'history'>('live');
  const [review, setReview] = useState<TestAttempt | null>(null);

  const tests = testService.visibleTo(studentId);
  const attempts = testService.attemptsFor(studentId);
  const upcoming = tests.filter((t) => testService.stateOf(t) === 'Upcoming');
  const live = tests.filter((t) => testService.stateOf(t) === 'Live');
  const reviewTest = review ? testRepo.getById(review.testId) : undefined;

  const avg = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length) : null;
  const passed = attempts.filter((a) => a.passed).length;

  const historyColumns: Column<TestAttempt>[] = [
    {
      key: 'test',
      header: 'Test',
      sortValue: (a) => testRepo.getById(a.testId)?.title ?? '',
      render: (a) => (
        <div>
          <p className="font-medium text-slate-900">{testRepo.getById(a.testId)?.title}</p>
          <p className="text-xs text-slate-500">{testRepo.getById(a.testId)?.companyName}</p>
        </div>
      ),
    },
    { key: 'date', header: 'Submitted', sortValue: (a) => a.submittedAt, render: (a) => formatDateTime(a.submittedAt) },
    { key: 'score', header: 'Score', sortValue: (a) => a.score, render: (a) => `${a.score}/${a.totalMarks}` },
    { key: 'pct', header: '%', sortValue: (a) => a.percentage, render: (a) => `${a.percentage}%` },
    { key: 'time', header: 'Time taken', sortValue: (a) => a.timeTakenSec, render: (a) => formatClock(a.timeTakenSec) + (a.autoSubmitted ? ' (auto)' : '') },
    {
      key: 'result',
      header: 'Result',
      sortValue: (a) => (a.passed ? 1 : 0),
      render: (a) => <Badge tone={a.passed ? 'green' : 'red'} icon={a.passed ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}>{a.passed ? 'Passed' : 'Not passed'}</Badge>,
    },
    {
      key: 'review',
      header: '',
      render: (a) => (
        <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setReview(a); }}>Review</Button>
      ),
    },
  ];

  const renderTestCard = (t: OnlineTest, state: TestState) => {
    const attempt = testService.attemptFor(t.id, studentId);
    return (
      <Card key={t.id} className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{t.companyName}</p>
            <h3 className="text-base font-semibold text-slate-900">{t.title}</h3>
          </div>
          <Badge tone={STATE_TONE[state]}>{attempt ? 'Attempted' : state}</Badge>
        </div>
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-sm">
          <Stat label="Duration" value={`${t.durationMin} min`} />
          <Stat label="Questions" value={String(t.questions.length)} />
          <Stat label="Total marks" value={String(t.totalMarks)} />
          <Stat label="Passing marks" value={String(t.passingMarks)} />
          <Stat label="Category" value={t.category} />
          <Stat label="Window" value={`${formatDate(t.startAt)} – ${formatDate(t.endAt)}`} />
        </div>
        <div className="mt-auto flex items-center justify-between gap-3">
          {attempt ? (
            <span className="text-sm">Score <span className="font-semibold">{attempt.score}/{attempt.totalMarks}</span> · {attempt.percentage}%</span>
          ) : state === 'Live' ? (
            <span className="flex items-center gap-1 text-xs text-emerald-700"><Clock className="h-3.5 w-3.5" /> Closes {formatDateTime(t.endAt)}</span>
          ) : state === 'Upcoming' ? (
            <span className="flex items-center gap-1 text-xs text-violet-700"><CalendarClock className="h-3.5 w-3.5" /> Opens {formatDateTime(t.startAt)}</span>
          ) : (
            <span className="text-xs text-slate-500">Test window closed</span>
          )}
          {attempt ? (
            <Button size="sm" variant="outline" onClick={() => setReview(attempt)}>View result</Button>
          ) : state === 'Live' ? (
            <Link to={`/student/tests/${t.id}/take`}><Button size="sm" icon={<Play className="h-4 w-4" />}>Start test</Button></Link>
          ) : (
            <Button size="sm" variant="ghost" disabled>{state === 'Upcoming' ? 'Not yet open' : 'Closed'}</Button>
          )}
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Online Tests"
        description="Timed multiple-choice assessments for companies you've applied to, plus general practice tests."
        actions={
          attempts.length > 0 ? (
            <Button
              variant="outline"
              onClick={() =>
                exportCsv(
                  'my-test-history.csv',
                  ['Test', 'Company', 'Submitted', 'Score', 'Total', 'Percentage', 'Result'],
                  attempts.map((a) => [testRepo.getById(a.testId)?.title ?? '', testRepo.getById(a.testId)?.companyName ?? '', formatDate(a.submittedAt), a.score, a.totalMarks, a.percentage, a.passed ? 'Passed' : 'Not passed']),
                )
              }
            >
              Export history (CSV)
            </Button>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Tests taken" value={attempts.length} icon={<ListChecks className="h-5 w-5" />} tone="blue" />
        <StatCard label="Average score" value={avg !== null ? `${avg}%` : '—'} icon={<Award className="h-5 w-5" />} tone="violet" />
        <StatCard label="Passed" value={`${passed} / ${attempts.length}`} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" />
      </div>

      <Tabs<'upcoming' | 'live' | 'history'>
        value={tab}
        onChange={setTab}
        items={[
          { key: 'live', label: 'Live now', count: live.filter((t) => !testService.attemptFor(t.id, studentId)).length },
          { key: 'upcoming', label: 'Upcoming', count: upcoming.length },
          { key: 'history', label: 'Test history', count: attempts.length },
        ]}
      />

      {tab === 'history' ? (
        <Card>
          <DataTable columns={historyColumns} rows={attempts} rowKey={(a) => a.id} pageSize={6} emptyTitle="No attempts yet" emptyDescription="Your completed tests and scores will appear here." />
        </Card>
      ) : tab === 'live' ? (
        live.length === 0 ? (
          <EmptyState icon={<ListChecks className="h-6 w-6" />} title="No tests are live right now" description="Check the upcoming tab for scheduled assessments." />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">{live.map((t) => renderTestCard(t, 'Live'))}</div>
        )
      ) : upcoming.length === 0 ? (
        <EmptyState icon={<CalendarClock className="h-6 w-6" />} title="Nothing scheduled" description="Tests you're eligible for will appear here." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">{upcoming.map((t) => renderTestCard(t, 'Upcoming'))}</div>
      )}

      <Modal open={!!review} onClose={() => setReview(null)} title={`Result · ${reviewTest?.title ?? ''}`} size="lg">
        {review && reviewTest && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-4">
              <Stat label="Score" value={`${review.score}/${review.totalMarks}`} />
              <Stat label="Percentage" value={`${review.percentage}%`} />
              <Stat label="Time taken" value={formatClock(review.timeTakenSec)} />
              <Stat label="Result" value={review.passed ? 'Passed' : 'Not passed'} />
            </div>
            <div className="space-y-4">
              {reviewTest.questions.map((q, i) => {
                const chosen = review.answers[q.id];
                const ok = chosen === q.answerIndex;
                return (
                  <div key={q.id} className="rounded-xl border border-slate-200 p-4">
                    <p className="flex items-start gap-2 text-sm font-medium text-slate-900">
                      <span className="text-slate-400">Q{i + 1}.</span> {q.text}
                      <Badge tone={chosen === undefined ? 'slate' : ok ? 'green' : 'red'} className="ml-auto shrink-0">{chosen === undefined ? 'Skipped' : ok ? `+${q.marks}` : '0'}</Badge>
                    </p>
                    <ul className="mt-2 space-y-1 text-sm">
                      {q.options.map((o, oi) => (
                        <li key={o} className={oi === q.answerIndex ? 'font-medium text-emerald-700' : oi === chosen ? 'text-red-600' : 'text-slate-600'}>
                          {oi === q.answerIndex ? '✓ ' : oi === chosen ? '✗ ' : '• '}
                          {o}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] uppercase tracking-wide text-slate-500">{label}</p>
      <p className="truncate font-medium text-slate-800">{value}</p>
    </div>
  );
}
