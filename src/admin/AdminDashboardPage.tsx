import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Award, Briefcase, Building2, CalendarDays, CheckCircle2, GraduationCap, ShieldCheck, ShieldX, TrendingUp, UserX, Users, Wallet } from 'lucide-react';
import { applicationRepo, assignmentRepo, attemptRepo, companyRepo, driveRepo, jobRoleRepo, notificationRepo, studentRepo, submissionRepo, testRepo } from '@/core/repositories';
import { useRepo } from '@/core/store';
import { formatDate, formatLpa, formatPercent } from '@/core/utils';
import { CHART_COLORS } from '@/core/constants';
import { reportService } from '@/reports/report.service';
import { placementService } from '@/admin/placement.service';
import { ADMIN_READER_ID, NOTIFICATION_LABELS, notificationService } from '@/notifications/notification.service';
import { Badge, Card, CardHeader, CompanyLogo, EmptyState, PageHeader, StatCard, statusTone } from '@/shared/components/ui';

export function AdminDashboardPage() {
  // Subscribe to all data used by the dashboard so charts refresh on every change.
  useRepo(studentRepo); useRepo(companyRepo); useRepo(jobRoleRepo); useRepo(applicationRepo); useRepo(driveRepo);
  useRepo(assignmentRepo); useRepo(submissionRepo); useRepo(testRepo); useRepo(attemptRepo);
  const notifications = useRepo(notificationRepo);

  const s = reportService.adminStats();
  const dept = reportService.departmentStats();
  const companyStats = reportService.companyStats();
  const monthly = reportService.monthlyApplications();
  const drives = placementService.drives().filter((d) => d.status !== 'Completed').slice(0, 5);
  const alerts = notificationService.visibleTo('admin', ADMIN_READER_ID).slice(0, 5);
  const placementPie = [
    { name: 'Placed', value: s.placedStudents },
    { name: 'Not placed', value: s.notPlacedStudents },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Placement Dashboard"
        description="Live overview of students, eligibility, applications and placement outcomes for the current season."
        actions={
          <>
            <Link to="/admin/placements" className="inline-flex h-10 items-center rounded-lg bg-[#1e3a8a] px-4 text-sm font-medium text-white shadow-sm hover:bg-[#1e40af]">Schedule drive</Link>
            <Link to="/admin/reports" className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">View reports</Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Registered students" value={s.totalStudents} icon={<Users className="h-5 w-5" />} tone="blue" />
        <StatCard label="Companies" value={s.totalCompanies} icon={<Building2 className="h-5 w-5" />} tone="sky" />
        <StatCard label="Eligible students" value={s.eligibleStudents} icon={<ShieldCheck className="h-5 w-5" />} tone="green" hint="Eligible for ≥ 1 open role" />
        <StatCard label="Ineligible students" value={s.ineligibleStudents} icon={<ShieldX className="h-5 w-5" />} tone="red" />
        <StatCard label="Students placed" value={s.placedStudents} icon={<GraduationCap className="h-5 w-5" />} tone="green" />
        <StatCard label="Not placed" value={s.notPlacedStudents} icon={<UserX className="h-5 w-5" />} tone="amber" />
        <StatCard label="Job applications" value={s.totalApplications} icon={<Briefcase className="h-5 w-5" />} tone="violet" />
        <StatCard label="Upcoming drives" value={s.upcomingDrives} icon={<CalendarDays className="h-5 w-5" />} tone="navy" />
        <StatCard label="Placement percentage" value={formatPercent(s.placementPercent)} icon={<TrendingUp className="h-5 w-5" />} tone="green" />
        <StatCard label="Average package" value={formatLpa(s.averagePackage)} icon={<Wallet className="h-5 w-5" />} tone="blue" />
        <StatCard label="Highest package" value={formatLpa(s.highestPackage)} icon={<Award className="h-5 w-5" />} tone="amber" />
        <StatCard label="Active job roles" value={jobRoleRepo.getAll().filter((r) => r.active).length} icon={<CheckCircle2 className="h-5 w-5" />} tone="sky" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card>
          <CardHeader title="Placement status" subtitle="Students placed vs not placed" />
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={placementPie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                  <Cell fill="#10b981" />
                  <Cell fill="#cbd5e1" />
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="Department-wise placement" subtitle="Students vs placed per branch" />
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dept} margin={{ left: -10, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="students" name="Students" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="placed" name="Placed" fill="#1e3a8a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="Company-wise applications & selections" />
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={companyStats} margin={{ left: -10, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="company" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="applicants" name="Applicants" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="selected" name="Selected" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="Applications trend" subtitle="Last 6 months" />
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly} margin={{ left: -15, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="count" name="Applications" stroke="#2563eb" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Upcoming placement drives"
            action={<Link to="/admin/placements" className="text-xs font-medium text-[#2563eb] hover:underline">Manage</Link>}
          />
          {drives.length === 0 ? (
            <EmptyState icon={<CalendarDays className="h-5 w-5" />} title="No upcoming drives" description="Schedule a drive from the Placement Drives page." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {drives.map((d) => {
                const c = companyRepo.getById(d.companyId);
                const r = jobRoleRepo.getById(d.jobRoleId);
                return (
                  <li key={d.id} className="flex items-center gap-4 py-3">
                    {c && <CompanyLogo text={c.logoText} color={c.logoColor} size="sm" />}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">{c?.name} · {r?.title}</p>
                      <p className="text-xs text-slate-500">{formatDate(d.driveDate)} · {d.venue} · {d.rounds.length} rounds</p>
                    </div>
                    <Badge tone={d.status === 'Ongoing' ? 'green' : 'violet'}>{d.status}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Admin alerts" subtitle={`${notificationService.unreadCount(alerts, ADMIN_READER_ID)} unread`} action={<Link to="/admin/notifications" className="text-xs font-medium text-[#2563eb] hover:underline">All</Link>} />
          {alerts.length === 0 ? (
            <EmptyState icon={<CheckCircle2 className="h-5 w-5" />} title="All clear" />
          ) : (
            <ul className="space-y-3">
              {alerts.map((n) => (
                <li key={n.id} className="text-sm">
                  <p className="font-medium text-slate-900">{n.title}</p>
                  <p className="text-xs text-slate-500">{NOTIFICATION_LABELS[n.type]} · {n.message}</p>
                </li>
              ))}
            </ul>
          )}
          {notifications.length === 0 && null}
        </Card>
      </div>

      <Card>
        <CardHeader title="Package distribution by company" subtitle="Highest and average LPA from selected offers" />
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={reportService.packageStats().filter((p) => p.offers > 0)} margin={{ left: -10, right: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="company" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} unit=" L" />
              <Tooltip formatter={(v) => [`${v} LPA`]} />
              <Legend />
              <Bar dataKey="highest" name="Highest" radius={[4, 4, 0, 0]}>
                {reportService.packageStats().filter((p) => p.offers > 0).map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Bar>
              <Bar dataKey="average" name="Average" fill="#94a3b8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {companyStats.every((c) => c.selected === 0) && <p className="mt-2 text-center text-xs text-slate-500">No selections recorded yet.</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          {companyStats.map((c) => {
            const co = companyRepo.getById(c.id);
            return co ? <Badge key={c.id} tone={statusTone('Applied')}>{co.name}: {c.applicants} applicants</Badge> : null;
          })}
        </div>
      </Card>
    </div>
  );
}
