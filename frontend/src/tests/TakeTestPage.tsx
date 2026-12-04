import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Clock, Flag, ListChecks, Trophy, XCircle } from 'lucide-react';
import { sessionStore, testRepo, attemptRepo, applicationRepo } from '@/core/repositories';
import { useRepo, useValue } from '@/core/store';
import { formatClock } from '@/core/utils';
import { testService } from '@/tests/test.service';
import type { TestAttempt } from '@/models/types';
import { Badge, Button, Card, EmptyState, Modal, ProgressBar } from '@/shared/components/ui';
import { useToast } from '@/shared/toast/ToastContext';
import { cn } from '@/utils/cn';

type Phase = 'intro' | 'running' | 'result';

/** Timed MCQ runner with question palette, navigation, auto-submit and result review. */
export function TakeTestPage() {
  const { id = '' } = useParams();
  const session = useValue(sessionStore);
  useRepo(testRepo);
  useRepo(attemptRepo);
  useRepo(applicationRepo);
  const toast = useToast();
  const test = testRepo.getById(id);
  const studentId = session?.userId ?? '';

  const [phase, setPhase] = useState<Phase>('intro');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [current, setCurrent] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [result, setResult] = useState<TestAttempt | null>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (phase !== 'running') return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const remaining = Math.max(0, Math.floor((deadline - now) / 1000));

  const submit = useCallback(
    (auto: boolean) => {
      if (!test || submittingRef.current) return;
      submittingRef.current = true;
      try {
        const attempt = testService.submit(test.id, studentId, answers, Math.round((Date.now() - startedAt) / 1000), auto);
        setResult(attempt);
        setPhase('result');
        setConfirmOpen(false);
        if (auto) toast.warning('Time is up! Your answers were submitted automatically.');
        else toast.success('Test submitted successfully.');
      } catch (e) {
        submittingRef.current = false;
        toast.error((e as Error).message);
      }
    },
    [test, studentId, answers, startedAt, toast],
  );

  useEffect(() => {
    if (phase === 'running' && remaining === 0) submit(true);
  }, [phase, remaining, submit]);

  if (!test) {
    return <EmptyState icon={<ListChecks className="h-6 w-6" />} title="Test not found" action={<Link to="/student/tests" className="text-sm font-medium text-[#2563eb]">Back to tests</Link>} />;
  }

  const state = testService.stateOf(test, now);
  const existing = testService.attemptFor(test.id, studentId);

  if (phase !== 'result' && existing) {
    return (
      <EmptyState
        icon={<CheckCircle2 className="h-6 w-6" />}
        title="You've already attempted this test"
        description={`Score ${existing.score}/${existing.totalMarks} (${existing.percentage}%)`}
        action={<Link to="/student/tests" className="text-sm font-medium text-[#2563eb]">Back to tests</Link>}
      />
    );
  }

  if (phase === 'intro' && state !== 'Live') {
    return (
      <EmptyState
        icon={<Clock className="h-6 w-6" />}
        title={state === 'Upcoming' ? 'This test has not started yet' : 'This test has ended'}
        description={`Window: ${new Date(test.startAt).toLocaleString('en-IN')} – ${new Date(test.endAt).toLocaleString('en-IN')}`}
        action={<Link to="/student/tests" className="text-sm font-medium text-[#2563eb]">Back to tests</Link>}
      />
    );
  }

  const start = () => {
    const t = Date.now();
    setStartedAt(t);
    setNow(t);
    setDeadline(Math.min(t + test.durationMin * 60_000, new Date(test.endAt).getTime()));
    setCurrent(0);
    setPhase('running');
  };

  if (phase === 'intro') {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Link to="/student/tests" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" /> Back to tests</Link>
        <Card className="p-8">
          <Badge tone="green">Live · {test.category}</Badge>
          <h1 className="mt-3 text-2xl font-bold text-slate-900">{test.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{test.companyName}</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Info label="Duration" value={`${test.durationMin} minutes`} />
            <Info label="Questions" value={String(test.questions.length)} />
            <Info label="Total marks" value={`${test.totalMarks} (pass: ${test.passingMarks})`} />
          </div>
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4" /> Before you begin</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
              <li>The timer starts as soon as you press Start and cannot be paused.</li>
              <li>Your test auto-submits when time runs out.</li>
              <li>You can attempt this test only once.</li>
            </ul>
          </div>
          <div className="mt-8 flex justify-end">
            <Button size="lg" onClick={start} icon={<ArrowRight className="h-5 w-5" />}>Start test</Button>
          </div>
        </Card>
      </div>
    );
  }

  if (phase === 'result' && result) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Card className="p-8 text-center">
          <div className={cn('mx-auto flex h-16 w-16 items-center justify-center rounded-2xl', result.passed ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600')}>
            {result.passed ? <Trophy className="h-8 w-8" /> : <XCircle className="h-8 w-8" />}
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">{result.passed ? 'Congratulations, you passed!' : 'Test submitted'}</h1>
          <p className="mt-1 text-sm text-slate-500">{test.title}</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-4">
            <Info label="Score" value={`${result.score} / ${result.totalMarks}`} />
            <Info label="Percentage" value={`${result.percentage}%`} />
            <Info label="Time taken" value={formatClock(result.timeTakenSec)} />
            <Info label="Result" value={result.passed ? 'Passed' : 'Not passed'} />
          </div>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/student/tests"><Button variant="outline">Back to tests</Button></Link>
            <Link to="/student/performance"><Button>View performance</Button></Link>
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 text-base font-semibold">Answer review</h2>
          <ol className="space-y-4">
            {test.questions.map((q, i) => {
              const chosen = result.answers[q.id];
              const ok = chosen === q.answerIndex;
              return (
                <li key={q.id} className="rounded-xl border border-slate-200 p-4">
                  <p className="text-sm font-medium text-slate-900">Q{i + 1}. {q.text}</p>
                  <p className="mt-2 text-xs">
                    <Badge tone={chosen === undefined ? 'slate' : ok ? 'green' : 'red'}>{chosen === undefined ? 'Not answered' : ok ? 'Correct' : 'Incorrect'}</Badge>
                    <span className="ml-2 text-slate-500">Correct answer: {q.options[q.answerIndex]}</span>
                  </p>
                </li>
              );
            })}
          </ol>
        </Card>
      </div>
    );
  }

  // Running phase
  const q = test.questions[current];
  const answeredCount = Object.keys(answers).length;
  const unanswered = test.questions.length - answeredCount;
  const low = remaining <= 60;

  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <div className="space-y-4 xl:col-span-2">
        <Card className="p-6 sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <Badge tone="blue">Question {current + 1} of {test.questions.length}</Badge>
            <span className="text-xs text-slate-500">{q.marks} mark(s)</span>
          </div>
          <h2 className="text-lg font-medium leading-relaxed text-slate-900">{q.text}</h2>
          <div className="mt-6 space-y-3" role="radiogroup" aria-label="Answer options">
            {q.options.map((opt, oi) => {
              const selected = answers[q.id] === oi;
              return (
                <button
                  key={opt}
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
                  className={cn('flex w-full items-center gap-4 rounded-xl border-2 p-4 text-left text-sm transition', selected ? 'border-[#2563eb] bg-blue-50 text-slate-900' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50')}
                >
                  <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold', selected ? 'border-[#2563eb] bg-[#2563eb] text-white' : 'border-slate-300 text-slate-500')}>
                    {String.fromCharCode(65 + oi)}
                  </span>
                  {opt}
                </button>
              );
            })}
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <Button variant="outline" icon={<ChevronLeft className="h-4 w-4" />} disabled={current === 0} onClick={() => setCurrent((c) => c - 1)}>Previous</Button>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setAnswers((a) => { const next = { ...a }; delete next[q.id]; return next; })} disabled={answers[q.id] === undefined}>Clear response</Button>
              {current < test.questions.length - 1 ? (
                <Button onClick={() => setCurrent((c) => c + 1)} icon={<ChevronRight className="h-4 w-4" />}>Save & next</Button>
              ) : (
                <Button variant="success" onClick={() => setConfirmOpen(true)} icon={<Flag className="h-4 w-4" />}>Review & submit</Button>
              )}
            </div>
          </div>
        </Card>
      </div>

      <div className="space-y-4">
        <Card className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Time remaining</p>
          <p className={cn('mt-2 font-mono text-4xl font-bold tabular-nums', low ? 'text-red-600 animate-pulse' : 'text-slate-900')}>{formatClock(remaining)}</p>
          <ProgressBar className="mt-4" value={(remaining / (test.durationMin * 60)) * 100} tone={low ? 'red' : 'blue'} />
          <p className="mt-3 text-xs text-slate-500">{answeredCount} answered · {unanswered} remaining</p>
        </Card>

        <Card>
          <p className="mb-3 text-sm font-semibold text-slate-800">Question palette</p>
          <div className="grid grid-cols-5 gap-2">
            {test.questions.map((item, i) => {
              const answered = answers[item.id] !== undefined;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrent(i)}
                  aria-label={`Go to question ${i + 1}${answered ? ', answered' : ''}`}
                  className={cn(
                    'h-10 rounded-lg text-sm font-semibold transition',
                    i === current && 'ring-2 ring-[#2563eb] ring-offset-2',
                    answered ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                  )}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500">
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-emerald-500" /> Answered</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-slate-200" /> Not answered</span>
          </div>
          <Button className="mt-5 w-full" variant="success" onClick={() => setConfirmOpen(true)}>Submit test</Button>
        </Card>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Submit your test?"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Continue test</Button>
            <Button variant="success" onClick={() => submit(false)} icon={<CheckCircle2 className="h-4 w-4" />}>Submit now</Button>
          </>
        }
      >
        <div className="space-y-2 text-sm text-slate-600">
          <p>You have answered <span className="font-semibold text-slate-900">{answeredCount}</span> of {test.questions.length} questions.</p>
          {unanswered > 0 && <p className="text-amber-700">{unanswered} question(s) are unanswered and will score zero.</p>}
          <p>You won't be able to change answers after submitting.</p>
        </div>
      </Modal>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <p className="text-[11px] uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 font-semibold text-slate-900">{value}</p>
    </div>
  );
}
