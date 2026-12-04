import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, Award, CheckCircle2, TrendingUp, Target } from 'lucide-react';
import { sessionStore, studentRepo, submissionRepo, attemptRepo, assignmentRepo, testRepo, applicationRepo } from '@/core/repositories';
import { useRepo, useValue } from '@/core/store';
import { formatDate } from '@/core/utils';
import { performanceService } from '@/performance/performance.service';
import { Badge, Card, CardHeader, EmptyState, PageHeader, ProgressBar, StatCard } from '@/shared/components/ui';
import { DataTable, type Column } from '@/shared/components/DataTable';
import { CHART_COLORS } from '@/core/constants';

type AssignRow = { title: string; marks: number; max: number; percent: number };
type TestRow = { title: string; category: string; percent: number; passed: boolean; date: string };

export function StudentPerformancePage() {
  const session = useValue(sessionStore);
  useRepo(studentRepo); useRepo(submissionRepo); useRepo(attemptRepo); useRepo(assignmentRepo); useRepo(testRepo); useRepo(applicationRepo);
  const studentId = session?.userId ?? '';
  const perf = useMemo(() => performanceService.build(studentId), [studentId, session]);

  const hasData = perf.components.some((c) => c.value !== null);
  const radarData = perf.components.map((c) => ({ subject: c.label, score: Math.round(c.value ?? 0) }));
  const assignData = perf.assignmentScores.map((a) => ({ name: a.title.length > 18 ? `${a.title.slice(0, 18)}…` : a.title, percent: Math.round(a.percent) }));

  const assignCols: Column<AssignRow>[] = [
    { key: 't', header: 'Assignment', sortValue: (r) => r.title, render: (r) => <span className="font-medium text-slate-900">{r.title}</span> },
    { key: 'm', header: 'Marks', sortValue: (r) => r.marks, render: (r) => `${r.marks}/${r.max}` },
    { key: 'p', header: 'Score', sortValue: (r) => r.percent, render: (r) => <ProgressBar value={r.percent} tone={r.percent >= 60 ? 'green' : 'amber'} className="w-32" label={`${Math.round(r.percent)}%`} /> },
  ];
  const testCols: Column<TestRow>[] = [
    { key: 't', header: 'Test', sortValue: (r) => r.title, render: (r) => <span className="font-medium text-slate-900">{r.title}</span> },
    { key: 'c', header: 'Category', sortValue: (r) => r.category, render: (r) => <Badge tone="blue">{r.category}</Badge> },
    { key: 'd', header: 'Date', sortValue: (r) => r.date, render: (r) => formatDate(r.date) },
    { key: 'p', header: 'Score', sortValue: (r) => r.percent, render: (r) => `${r.percent.toFixed(1)}%` },
    { key: 'r', header: 'Result', sortValue: (r) => (r.passed ? 1 : 0), render: (r) => <Badge tone={r.passed ? 'green' : 'red'}>{r.passed ? 'Passed' : 'Not passed'}</Badge> },
  ];

  if (!hasData) {
    return (
      <div className="space-y-6">
        <PageHeader title="Performance" description="Scores from assignments, online tests and interviews." />
        <EmptyState icon={<Activity className="h-6 w-6" />} title="No performance data yet" description="Complete an online test or get an assignment evaluated to see your analytics." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Performance" description="Your overall placement readiness, broken down by assessment type." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="flex items-center gap-5">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full" style={{ background: `conic-gradient(#2563eb ${perf.overallScore * 3.6}deg, #e2e8f0 0deg)` }}>
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-lg font-bold text-slate-900">{Math.round(perf.overallScore)}</div>
          </div>
          <div><p className="text-sm text-slate-500">Overall score</p><p className="text-xs text-slate-400">Weighted across all components</p></div>
        </Card>
        <StatCard label="Average percentage" value={`${perf.averagePercent.toFixed(1)}%`} icon={<TrendingUp className="h-5 w-5" />} tone="blue" />
        <StatCard label="Tests attempted" value={perf.testScores.length} icon={<Target className="h-5 w-5" />} tone="violet" hint={`${perf.testScores.filter((t) => t.passed).length} passed`} />
        <StatCard label="Assignments graded" value={perf.assignmentScores.length} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <CardHeader title="Score breakdown" subtitle="Weights in brackets" />
          <div className="space-y-5">
            {perf.components.map((c, i) => (
              <div key={c.key}>
                <ProgressBar value={c.value ?? 0} label={`${c.label} (${c.weight}%)`} tone={(c.value ?? 0) >= 70 ? 'green' : (c.value ?? 0) >= 50 ? 'blue' : 'amber'} />
                <p className="mt-1 text-xs text-slate-500" style={{ color: CHART_COLORS[i % CHART_COLORS.length] }}>
                  {c.value === null ? 'Not attempted yet' : `${c.value.toFixed(1)} / 100`}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="Improvement over time" subtitle="Percentage per assignment and test, chronologically" />
          <div className="h-72">
            {perf.trend.length < 2 ? (
              <EmptyState icon={<TrendingUp className="h-5 w-5" />} title="Not enough data for a trend" description="Score at least two assessments to see your improvement." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={perf.trend} margin={{ left: -15, right: 12, top: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => [`${v}%`, 'Score']} />
                  <Line type="monotone" dataKey="percent" stroke="#1e3a8a" strokeWidth={3} dot={{ r: 4, fill: '#2563eb' }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="xl:col-span-1">
          <CardHeader title="Skill radar" subtitle="Component scores out of 100" />
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="70%">
                <PolarGrid stroke="#cbd5e1" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Radar name="Score" dataKey="score" stroke="#2563eb" fill="#38bdf8" fillOpacity={0.35} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="Assignment scores" subtitle="Percent per evaluated assignment" />
          <div className="h-72">
            {assignData.length === 0 ? (
              <EmptyState icon={<Award className="h-5 w-5" />} title="No graded assignments yet" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={assignData} margin={{ left: -15, right: 12, top: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => [`${v}%`, 'Score']} />
                  <Legend />
                  <Bar dataKey="percent" name="Score %" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Strengths" />
          {perf.strengths.length ? (
            <div className="flex flex-wrap gap-2">{perf.strengths.map((s) => <Badge key={s} tone="green">{s}</Badge>)}</div>
          ) : (
            <p className="text-sm text-slate-500">Scores of 70% or higher in a category appear here.</p>
          )}
        </Card>
        <Card>
          <CardHeader title="Areas to improve" />
          {perf.weaknesses.length ? (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">{perf.weaknesses.map((s) => <Badge key={s} tone="amber">{s}</Badge>)}</div>
              <p className="text-xs text-slate-500">Scores below 60% are flagged. Practise these topics in the next mock test.</p>
            </div>
          ) : (
            <p className="text-sm text-slate-500">No weak areas flagged – keep up the momentum!</p>
          )}
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Assignment history" />
          <DataTable columns={assignCols} rows={perf.assignmentScores.map((a) => ({ ...a }))} rowKey={(r) => r.title} pageSize={5} emptyTitle="No graded assignments" />
        </Card>
        <Card>
          <CardHeader title="Test history" />
          <DataTable columns={testCols} rows={perf.testScores.map((t) => ({ ...t, category: t.category }))} rowKey={(r) => `${r.title}-${r.date}`} pageSize={5} emptyTitle="No test attempts" />
        </Card>
      </div>
    </div>
  );
}
