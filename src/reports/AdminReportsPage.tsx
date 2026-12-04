import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, FileBarChart } from 'lucide-react';
import { applicationRepo, assignmentRepo, attemptRepo, companyRepo, jobRoleRepo, studentRepo, submissionRepo, testRepo } from '@/core/repositories';
import { useRepo } from '@/core/store';
import { exportCsv, formatLpa } from '@/core/utils';
import { CHART_COLORS } from '@/core/constants';
import { reportService } from '@/reports/report.service';
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader, Select, StatCard, Tabs } from '@/shared/components/ui';
import { DataTable, type Column } from '@/shared/components/DataTable';
import { useToast } from '@/shared/toast/ToastContext';
import { Award, Building2, GraduationCap, ShieldCheck, Wallet } from 'lucide-react';

type Section = 'department' | 'company' | 'year' | 'packages' | 'eligibility' | 'assessments' | 'selection';
type SelFilter = 'Selected' | 'Rejected' | 'All';

type SelRow = { name: string; reg: string; dept: string; company: string; role: string; pkg: number; status: string; score: number | ''; updated: string };

export function AdminReportsPage() {
  useRepo(studentRepo); useRepo(applicationRepo); useRepo(companyRepo); useRepo(jobRoleRepo);
  useRepo(testRepo); useRepo(attemptRepo); useRepo(assignmentRepo); useRepo(submissionRepo);
  const toast = useToast();
  const [section, setSection] = useState<Section>('department');
  const [selFilter, setSelFilter] = useState<SelFilter>('Selected');

  const stats = reportService.adminStats();
  const dept = reportService.departmentStats();
  const companies = reportService.companyStats();
  const years = reportService.yearStats();
  const pkgs = reportService.packageStats();
  const elig = reportService.eligibilityStats();
  const tests = reportService.testPerformance();
  const assigns = reportService.assignmentPerformance();
  const selRows: SelRow[] = reportService.selectionRows(selFilter).map((r) => ({
    name: String(r[0]), reg: String(r[1]), dept: String(r[2]), company: String(r[3]), role: String(r[4]), pkg: Number(r[5]), status: String(r[6]), score: (r[7] === '' ? '' : Number(r[7])), updated: String(r[8]),
  }));

  const sections: { key: Section; label: string }[] = [
    { key: 'department', label: 'Department-wise' },
    { key: 'company', label: 'Company-wise' },
    { key: 'year', label: 'Year-wise' },
    { key: 'packages', label: 'Packages' },
    { key: 'eligibility', label: 'Eligibility' },
    { key: 'assessments', label: 'Assessments' },
    { key: 'selection', label: 'Selected & rejected' },
  ];

  const exportSection = () => {
    switch (section) {
      case 'department':
        exportCsv('department-placement.csv', ['Branch', 'Students', 'Eligible', 'Placed', 'Placement %', 'Avg package (LPA)', 'Highest (LPA)'], dept.map((d) => [d.name, d.students, d.eligible, d.placed, d.percent, d.avgPackage, d.highestPackage]));
        break;
      case 'company':
        exportCsv('company-placement.csv', ['Company', 'Applicants', 'Selected', 'Rejected', 'Avg package (LPA)', 'Highest (LPA)'], companies.map((c) => [c.company, c.applicants, c.selected, c.rejected, c.avgPackage, c.highestPackage]));
        break;
      case 'year':
        exportCsv('year-wise-placement.csv', ['Batch', 'Students', 'Placed', 'Placement %'], years.map((y) => [y.year, y.students, y.placed, y.percent]));
        break;
      case 'packages':
        exportCsv('package-report.csv', ['Company', 'Offers', 'Highest (LPA)', 'Average (LPA)'], pkgs.map((p) => [p.company, p.offers, p.highest, p.average]));
        break;
      case 'eligibility':
        exportCsv('eligibility-report.csv', ['Student', 'Registration', 'Branch', 'CGPA', 'Active backlogs', 'Eligibility', 'Eligible roles'], reportService.eligibilityRows());
        break;
      case 'assessments':
        exportCsv('assessment-performance.csv', ['Test', 'Company', 'Category', 'Attempts', 'Average %', 'Pass rate %'], tests.map((t) => [t.title, t.company, t.category, t.attempts, t.avgPercent, t.passRate]));
        break;
      case 'selection':
        exportCsv(`${selFilter.toLowerCase()}-candidates.csv`, ['Name', 'Registration', 'Branch', 'Company', 'Role', 'Package (LPA)', 'Status', 'Interview score', 'Updated'], reportService.selectionRows(selFilter));
        break;
    }
    toast.success('Report exported to CSV.');
  };

  const selColumns: Column<SelRow>[] = [
    { key: 'name', header: 'Student', sortValue: (r) => r.name, render: (r) => <div><p className="font-medium text-slate-900">{r.name}</p><p className="text-xs text-slate-500">{r.reg}</p></div> },
    { key: 'dept', header: 'Branch', sortValue: (r) => r.dept, render: (r) => r.dept },
    { key: 'company', header: 'Company / role', sortValue: (r) => r.company, render: (r) => <div><p>{r.company}</p><p className="text-xs text-slate-500">{r.role}</p></div> },
    { key: 'pkg', header: 'Package', sortValue: (r) => r.pkg, render: (r) => formatLpa(r.pkg) },
    { key: 'status', header: 'Status', sortValue: (r) => r.status, render: (r) => <Badge tone={r.status === 'Selected' ? 'green' : 'red'}>{r.status}</Badge> },
    { key: 'score', header: 'Interview', sortValue: (r) => (r.score === '' ? -1 : r.score), render: (r) => (r.score === '' ? '—' : `${r.score}/100`) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        description="Department, company, year and package analytics, eligibility and assessment reports – each exportable as CSV."
        actions={<Button icon={<Download className="h-4 w-4" />} onClick={exportSection}>Export this report (CSV)</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Placement rate" value={`${stats.placementPercent}%`} icon={<GraduationCap className="h-5 w-5" />} tone="green" hint={`${stats.placedStudents} of ${stats.totalStudents} students`} />
        <StatCard label="Average package" value={formatLpa(stats.averagePackage)} icon={<Wallet className="h-5 w-5" />} tone="blue" />
        <StatCard label="Highest package" value={formatLpa(stats.highestPackage)} icon={<Award className="h-5 w-5" />} tone="amber" />
        <StatCard label="Companies participating" value={stats.totalCompanies} icon={<Building2 className="h-5 w-5" />} tone="violet" hint={`${stats.eligibleStudents} eligible students`} />
      </div>

      <Tabs<Section> value={section} onChange={setSection} items={sections.map((s) => ({ key: s.key, label: s.label }))} />

      {section === 'department' && (
        <div className="grid gap-6 xl:grid-cols-5">
          <Card className="xl:col-span-3">
            <CardHeader title="Placement by branch" subtitle="Students, eligible and placed" />
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dept} margin={{ left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="students" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="eligible" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="placed" fill="#1e3a8a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card className="xl:col-span-2 p-0">
            <div className="p-5 pb-0"><CardHeader title="Branch table" /></div>
            <div className="p-5 pt-0">
              <table className="min-w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="py-2">Branch</th><th>Placed</th><th>%</th><th>Avg LPA</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {dept.map((d) => (<tr key={d.code}><td className="py-2 font-medium">{d.code}</td><td>{d.placed}/{d.students}</td><td>{d.percent}%</td><td>{d.avgPackage || '—'}</td></tr>))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {section === 'company' && (
        <Card>
          <CardHeader title="Company-wise statistics" subtitle="Applicants, selections and rejections per recruiter" />
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={companies} margin={{ left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="company" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="applicants" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="selected" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="rejected" fill="#f87171" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-6"><ReportTable rows={companies} cols={[['Company', 'company'], ['Applicants', 'applicants'], ['Selected', 'selected'], ['Rejected', 'rejected'], ['Avg LPA', 'avgPackage'], ['Highest LPA', 'highestPackage']]} /></div>
        </Card>
      )}

      {section === 'year' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="Batch-wise placement" />
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={years}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="students" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="placed" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card>
            <CardHeader title="Placement percentage by batch" />
            <ReportTable rows={years} cols={[['Batch', 'year'], ['Students', 'students'], ['Placed', 'placed'], ['Placement %', 'percent']]} />
          </Card>
        </div>
      )}

      {section === 'packages' && (
        <Card>
          <CardHeader title="Highest & average packages" subtitle="From selected offers per company" />
          {pkgs.every((p) => p.offers === 0) ? (
            <EmptyState icon={<Wallet className="h-6 w-6" />} title="No offers yet" description="Packages appear here once candidates are selected." />
          ) : (
            <>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pkgs.filter((p) => p.offers > 0)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="company" />
                    <YAxis unit=" L" />
                    <Tooltip formatter={(v) => [`${v} LPA`]} />
                    <Legend />
                    <Bar dataKey="highest" name="Highest" radius={[4, 4, 0, 0]}>{pkgs.filter((p) => p.offers > 0).map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}</Bar>
                    <Bar dataKey="average" name="Average" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-6"><ReportTable rows={pkgs} cols={[['Company', 'company'], ['Offers', 'offers'], ['Highest LPA', 'highest'], ['Average LPA', 'average']]} /></div>
            </>
          )}
        </Card>
      )}

      {section === 'eligibility' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="Eligible vs ineligible students" subtitle="Eligible for at least one open role" />
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={[{ name: 'Eligible', value: stats.eligibleStudents }, { name: 'Not eligible', value: stats.ineligibleStudents }]} dataKey="value" innerRadius={60} outerRadius={100} paddingAngle={3}>
                    <Cell fill="#10b981" />
                    <Cell fill="#f87171" />
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card>
            <CardHeader title="Eligibility by branch" />
            <ReportTable rows={elig} cols={[['Branch', 'code'], ['Eligible', 'eligible'], ['Not eligible', 'ineligible']]} />
            <p className="mt-4 flex items-center gap-2 text-xs text-slate-500"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Eligibility is computed from each student's profile against every active job role.</p>
          </Card>
        </div>
      )}

      {section === 'assessments' && (
        <div className="grid gap-6">
          <Card>
            <CardHeader title="Online test performance" />
            <ReportTable rows={tests} cols={[['Test', 'title'], ['Company', 'company'], ['Category', 'category'], ['Attempts', 'attempts'], ['Average %', 'avgPercent'], ['Pass rate %', 'passRate']]} />
          </Card>
          <Card>
            <CardHeader title="Assignment performance" />
            <ReportTable rows={assigns} cols={[['Assignment', 'title'], ['Assigned', 'assigned'], ['Submitted', 'submitted'], ['Evaluated', 'evaluated'], ['Average %', 'avgPercent']]} />
          </Card>
        </div>
      )}

      {section === 'selection' && (
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <CardHeader title="Selected & rejected candidates" subtitle="Final outcomes recorded by the placement cell" />
            <Select value={selFilter} onChange={(e) => setSelFilter(e.target.value as SelFilter)} className="w-48" aria-label="Outcome filter">
              <option value="Selected">Selected only</option>
              <option value="Rejected">Rejected only</option>
              <option value="All">Selected & rejected</option>
            </Select>
          </div>
          <DataTable columns={selColumns} rows={selRows} rowKey={(r) => `${r.reg}-${r.company}-${r.role}`} pageSize={8} emptyTitle="No outcomes yet" emptyDescription="Mark candidates as selected or rejected from Placement Management." />
        </Card>
      )}

      <p className="flex items-center gap-2 text-xs text-slate-400"><FileBarChart className="h-3.5 w-3.5" /> Figures are calculated live from the placement records in this browser.</p>
    </div>
  );
}

function ReportTable<T extends object>({ rows, cols }: { rows: T[]; cols: [string, keyof T & string][] }) {
  if (rows.length === 0) return <EmptyState icon={<FileBarChart className="h-6 w-6" />} title="No data" />;
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="min-w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>{cols.map(([label]) => <th key={label} className="whitespace-nowrap px-4 py-2.5 font-semibold">{label}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, i) => (
            <tr key={i} className="hover:bg-slate-50">
              {cols.map(([label, key]) => (
                <td key={label} className="whitespace-nowrap px-4 py-2.5 text-slate-700">{String((row as Record<string, unknown>)[key] ?? '—')}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
