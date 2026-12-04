import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, Bar, BarChart, Cell, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Award, Bell, Briefcase, Building2, CalendarClock, CheckCircle2, ClipboardList, ListChecks, ShieldCheck, Target, UserCheck } from 'lucide-react';
import { sessionStore, studentRepo, jobRoleRepo, companyRepo, applicationRepo, assignmentRepo, submissionRepo, testRepo, attemptRepo, notificationRepo } from '@/core/repositories';
import { useRepo, useValue } from '@/core/store';
import { countdown, formatDate, formatLpa, timeAgo } from '@/core/utils';
import { calculateProfileCompletion } from '@/student/student.service';
import { eligibilityService } from '@/eligibility/eligibility.service';
import { applicationService } from '@/applications/application.service';
import { assignmentService } from '@/assignments/assignment.service';
import { testService } from '@/tests/test.service';
import { performanceService } from '@/performance/performance.service';
import { notificationService, NOTIFICATION_LABELS } from '@/notifications/notification.service';
import { Badge, Card, CardHeader, CompanyLogo, EligibilityBadge, EmptyState, PageHeader, ProgressBar, StatCard, statusTone } from '@/shared/components/ui';
import { cn } from '@/utils/cn';
import { CHART_COLORS } from '@/core/constants';

export function StudentDashboardPage() {
  const session = useValue(sessionStore);
  // Subscribe to every collection the dashboard reads.
  useRepo(studentRepo); useRepo(jobRoleRepo); useRepo(companyRepo); useRepo(applicationRepo);
  useRepo(assignmentRepo); useRepo(submissionRepo); useRepo(testRepo); useRepo(attemptRepo);
  const notifications = useRepo(notificationRepo);

  const studentId = session?.userId ?? '';
  const student = studentRepo.getById(studentId);

  const data = useMemo(() => {
    if (!student) return null;
    const completion = calculateProfileCompletion(student.profile, student.resume);
    const roles = jobRoleRepo.getAll().filter((r) => r.active);
    const eligibleRoles = roles.filter((r) => eligibilityService.evaluateRole(student, r).eligible);
    const eligibleCompanies = new Set(eligibleRoles.map((r) => r.companyId)).size;
    const firstReason = roles
      .map((r) => eligibilityService.evaluateRole(student, r))
      .find((r) => !r.eligible)?.reasons[0];
    const now = Date.now();
    const assignments = assignmentService
      .listForStudent(student.id)
      .filter((a) => assignmentService.stateOf(a, assignmentService.submissionFor(a.id, student.id), now) === 'Pending')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    const tests = testService.visibleTo(student.id).filter((t) => testService.stateOf(t, now) !== 'Ended' && !testService.attemptFor(t.id, student.id));
    const apps = applicationService.forStudent(student.id);
    const perf = performanceService.build(student.id);
    const recent = notificationService.visibleTo('student', student.id).slice(0, 4);
    const unread = notificationService.unreadCount(notificationService.visibleTo('student', student.id), student.id);
    const submitted = submissionRepo.getAll().some((s) => s.studentId === student.id);
    const attempted = attemptRepo.getAll().some((a) => a.studentId === student.id);
    const interviewing = apps.some((a) => a.status === 'Interview Scheduled' || a.status === 'Selected');
    const selected = apps.some((a) => a.status === 'Selected');
    return { completion, eligibleRoles, eligibleCompanies, firstReason, assignments, tests, apps, perf, recent, unread, submitted, attempted, interviewing, selected };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student, notifications, session]);

  if (!student || !data) {
    return <EmptyState icon={<UserCheck className="h-6 w-6" />} title="Student record not found" description="Please sign in again." />;
  }

  const eligible = data.eligibleRoles.length > 0;
  const firstName = student.profile.fullName.split(' ')[0];
  const journey = [
    { label: 'Registered', done: true },
    { label: 'Profile', done: data.completion.complete },
    { label: 'Resume', done: !!student.resume },
    { label: 'Eligible', done: eligible },
    { label: 'Applied', done: data.apps.length > 0 },
    { label: 'Assignment', done: data.submitted },
    { label: 'Test', done: data.attempted },
    { label: 'Interview', done: data.interviewing },
    { label: 'Selected', done: data.selected },
  ];
  const doneCount = journey.filter((j) => j.done).length;

  const componentChart = data.perf.components.map((c) => ({ name: c.label.replace(' Tests', ''), score: c.value ? Math.round(c.value) : 0 }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${firstName} 👋`}
        description={`${student.profile.department} · Batch ${student.profile.graduationYear} · ${student.profile.registrationNumber}`}
        actions={
          <>
            <Link to="/student/companies" className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1e3a8a] px-4 text-sm font-medium text-white shadow-sm hover:bg-[#1e40af]">
              <Briefcase className="h-4 w-4" /> Explore companies
            </Link>
          </>
        }
      />

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Profile completion</p>
            <UserCheck className="h-5 w-5 text-[#2563eb]" />
          </div>
          <p className="text-3xl font-semibold tracking-tight">{data.completion.percent}%</p>
          <ProgressBar value={data.completion.percent} tone={data.completion.complete ? 'green' : 'blue'} />
          <Link to="/student/profile" className="text-xs font-medium text-[#2563eb] hover:underline">
            {data.completion.complete ? 'Profile complete · Review' : `${data.completion.missing.length} item(s) pending · Complete now`}
          </Link>
        </Card>

        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Eligibility status</p>
            <ShieldCheck className="h-5 w-5 text-[#2563eb]" />
          </div>
          <div><EligibilityBadge eligible={eligible} /></div>
          <p className="text-xs text-slate-500">{eligible ? 'You meet criteria for at least one open role.' : (data.firstReason ?? 'Complete your profile to check eligibility.')}</p>
          <Link to="/student/eligibility" className="text-xs font-medium text-[#2563eb] hover:underline">View detailed eligibility →</Link>
        </Card>

        <StatCard label="Eligible companies" value={data.eligibleCompanies} icon={<Building2 className="h-5 w-5" />} hint={`${data.eligibleRoles.length} eligible job role(s)`} tone="green" />
        <StatCard label="My applications" value={data.apps.length} icon={<Briefcase className="h-5 w-5" />} hint={data.apps.filter((a) => a.status === 'Selected').length ? 'Congratulations — you have an offer!' : 'Track status in My Applications'} tone="sky" />
      </div>

      {/* Journey */}
      <Card>
        <CardHeader title="Your placement journey" subtitle={`${doneCount} of ${journey.length} milestones completed`} />
        <ol className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {journey.map((j, i) => (
            <li key={j.label} className="flex flex-col items-center gap-2 text-center">
              <span className={cn('flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ring-4 ring-white', j.done ? 'bg-emerald-500 text-white' : i === doneCount ? 'bg-[#2563eb] text-white' : 'bg-slate-200 text-slate-500')}>
                {j.done ? <CheckCircle2 className="h-5 w-5" /> : i + 1}
              </span>
              <span className={cn('text-xs font-medium', j.done ? 'text-slate-900' : 'text-slate-500')}>{j.label}</span>
            </li>
          ))}
        </ol>
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Upcoming assignments & tests */}
        <div className="space-y-6 xl:col-span-2">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader title="Upcoming assignments" action={<Link to="/student/assignments" className="text-xs font-medium text-[#2563eb] hover:underline">View all</Link>} />
              {data.assignments.length === 0 ? (
                <EmptyState icon={<ClipboardList className="h-5 w-5" />} title="No pending assignments" description="You're all caught up." />
              ) : (
                <ul className="space-y-3">
                  {data.assignments.slice(0, 3).map((a) => {
                    const cd = countdown(a.dueDate);
                    return (
                      <li key={a.id}>
                        <Link to={`/student/assignments/${a.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 hover:border-blue-200 hover:bg-blue-50/40">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">{a.title}</p>
                            <p className="text-xs text-slate-500">Due {formatDate(a.dueDate)} · {a.maxMarks} marks</p>
                          </div>
                          <Badge tone={cd.overdue ? 'red' : 'amber'}>{cd.label}</Badge>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            <Card>
              <CardHeader title="Upcoming tests" action={<Link to="/student/tests" className="text-xs font-medium text-[#2563eb] hover:underline">View all</Link>} />
              {data.tests.length === 0 ? (
                <EmptyState icon={<ListChecks className="h-5 w-5" />} title="No upcoming tests" description="New tests appear here when scheduled." />
              ) : (
                <ul className="space-y-3">
                  {data.tests.slice(0, 3).map((t) => {
                    const state = testService.stateOf(t);
                    return (
                      <li key={t.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">{t.title}</p>
                          <p className="text-xs text-slate-500">{state === 'Live' ? `Closes ${formatDate(t.endAt)}` : `Opens ${formatDate(t.startAt)}`} · {t.durationMin} min</p>
                        </div>
                        {state === 'Live' ? (
                          <Link to={`/student/tests/${t.id}/take`} className="shrink-0 rounded-lg bg-[#1e3a8a] px-3 py-1.5 text-xs font-medium text-white">Start</Link>
                        ) : (
                          <Badge tone="violet">Upcoming</Badge>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>

          {/* Performance */}
          <Card>
            <CardHeader title="Placement progress & performance" subtitle={`Overall score ${data.perf.overallScore.toFixed(1)} · Average ${data.perf.averagePercent.toFixed(1)}%`} action={<Link to="/student/performance" className="text-xs font-medium text-[#2563eb] hover:underline">Details</Link>} />
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="h-56">
                {data.perf.trend.length === 0 ? (
                  <EmptyState icon={<Target className="h-5 w-5" />} title="No scores yet" description="Complete assignments or tests to see your trend." />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.perf.trend} margin={{ left: -20, right: 8, top: 8 }}>
                      <defs>
                        <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563eb" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v) => [`${v}%`, 'Score']} />
                      <Area type="monotone" dataKey="percent" stroke="#2563eb" strokeWidth={2.5} fill="url(#trendFill)" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={componentChart} margin={{ left: -20, right: 8, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => [`${v}`, 'Score']} />
                    <Bar dataKey="score" radius={[6, 6, 0, 0]}>
                      {componentChart.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <Card>
            <CardHeader title="Application status" action={<Link to="/student/applications" className="text-xs font-medium text-[#2563eb] hover:underline">All</Link>} />
            {data.apps.length === 0 ? (
              <EmptyState icon={<Briefcase className="h-5 w-5" />} title="No applications yet" description="Apply to an eligible role to start your journey." />
            ) : (
              <ul className="space-y-3">
                {data.apps.slice(0, 4).map((a) => {
                  const role = jobRoleRepo.getById(a.jobRoleId);
                  const company = companyRepo.getById(a.companyId);
                  return (
                    <li key={a.id} className="flex items-center gap-3">
                      {company && <CompanyLogo text={company.logoText} color={company.logoColor} size="sm" />}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">{role?.title ?? 'Role'}</p>
                        <p className="text-xs text-slate-500">{company?.name} · {formatLpa(role?.packageLpa ?? 0)}</p>
                      </div>
                      <Badge tone={statusTone(a.status)}>{a.status}</Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Recent notifications"
              subtitle={`${data.unread} unread`}
              action={<Link to="/student/notifications" className="text-xs font-medium text-[#2563eb] hover:underline">View all</Link>}
            />
            {data.recent.length === 0 ? (
              <EmptyState icon={<Bell className="h-5 w-5" />} title="No notifications" />
            ) : (
              <ul className="space-y-3">
                {data.recent.map((n) => (
                  <li key={n.id} className="flex gap-3">
                    <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.readBy.includes(student.id) ? 'bg-slate-300' : 'bg-[#2563eb]')} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{n.title}</p>
                      <p className="text-xs text-slate-500">{NOTIFICATION_LABELS[n.type]} · {timeAgo(n.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Strengths & focus areas" />
            <div className="space-y-3 text-sm">
              <p className="flex items-center gap-2 text-slate-700"><Award className="h-4 w-4 text-emerald-600" />
                <span>{data.perf.strengths.length ? data.perf.strengths.join(', ') : 'Complete a few tests to reveal strengths'}</span>
              </p>
              <p className="flex items-center gap-2 text-slate-700"><CalendarClock className="h-4 w-4 text-amber-600" />
                <span>{data.perf.weaknesses.length ? `Improve: ${data.perf.weaknesses.join(', ')}` : 'No weak areas flagged'}</span>
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
