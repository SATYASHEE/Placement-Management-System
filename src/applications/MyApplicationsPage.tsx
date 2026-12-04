import { useMemo, useState } from 'react';
import { Briefcase, CheckCircle2, Clock, Search, XCircle } from 'lucide-react';
import { sessionStore, studentRepo, jobRoleRepo, companyRepo, applicationRepo } from '@/core/repositories';
import { useRepo, useValue } from '@/core/store';
import { formatDate, formatDateTime, formatLpa } from '@/core/utils';
import { APPLICATION_STATUSES, type Application, type ApplicationStatus } from '@/models/types';
import { ApplicationTimeline } from '@/shared/components/ApplicationTimeline';
import { Badge, Card, CardHeader, CompanyLogo, EmptyState, Input, PageHeader, ProgressBar, Select, StatCard, statusTone } from '@/shared/components/ui';
import { DataTable, type Column } from '@/shared/components/DataTable';

export function MyApplicationsPage() {
  const session = useValue(sessionStore);
  useRepo(studentRepo);
  const roles = useRepo(jobRoleRepo);
  const companies = useRepo(companyRepo);
  const apps = useRepo(applicationRepo);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | ApplicationStatus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const mine = useMemo(() => apps.filter((a) => a.studentId === session?.userId).sort((a, b) => b.appliedAt.localeCompare(a.appliedAt)), [apps, session]);

  const enriched = mine.map((a) => {
    const role = roles.find((r) => r.id === a.jobRoleId);
    const company = companies.find((c) => c.id === a.companyId);
    return { app: a, role, company };
  });

  const filtered = enriched.filter((e) => {
    const q = search.trim().toLowerCase();
    if (q && !`${e.company?.name} ${e.role?.title}`.toLowerCase().includes(q)) return false;
    return status === 'all' || e.app.status === status;
  });

  const selected = enriched.find((e) => e.app.id === selectedId) ?? enriched[0];
  const selectedApp: Application | undefined = selected?.app;
  const inProgress = mine.filter((a) => !['Selected', 'Rejected'].includes(a.status)).length;
  const selectedCount = mine.filter((a) => a.status === 'Selected').length;
  const rejectedCount = mine.filter((a) => a.status === 'Rejected').length;

  const columns: Column<(typeof enriched)[number]>[] = [
    {
      key: 'company',
      header: 'Company / Role',
      sortValue: (e) => `${e.company?.name} ${e.role?.title}`,
      render: (e) => (
        <div className="flex items-center gap-3">
          {e.company && <CompanyLogo text={e.company.logoText} color={e.company.logoColor} size="sm" />}
          <div className="min-w-0">
            <p className="font-medium text-slate-900">{e.role?.title}</p>
            <p className="text-xs text-slate-500">{e.company?.name}</p>
          </div>
        </div>
      ),
    },
    { key: 'applied', header: 'Applied', sortValue: (e) => e.app.appliedAt, render: (e) => formatDate(e.app.appliedAt) },
    { key: 'pkg', header: 'Package', sortValue: (e) => e.role?.packageLpa ?? 0, render: (e) => formatLpa(e.role?.packageLpa ?? 0) },
    {
      key: 'progress',
      header: 'Progress',
      sortValue: (e) => APPLICATION_STATUSES.indexOf(e.app.status),
      render: (e) => <ProgressBar value={((APPLICATION_STATUSES.indexOf(e.app.status) + 1) / APPLICATION_STATUSES.length) * 100} className="w-28" />,
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (e) => e.app.status,
      render: (e) => (
        <Badge tone={statusTone(e.app.status)} icon={e.app.status === 'Selected' ? <CheckCircle2 className="h-3 w-3" /> : e.app.status === 'Rejected' ? <XCircle className="h-3 w-3" /> : undefined}>
          {e.app.status}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="My Applications" description="Track every company you've applied to, from resume screening to the final offer." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total applications" value={mine.length} icon={<Briefcase className="h-5 w-5" />} tone="blue" />
        <StatCard label="In progress" value={inProgress} icon={<Clock className="h-5 w-5" />} tone="amber" />
        <StatCard label="Selected" value={selectedCount} icon={<CheckCircle2 className="h-5 w-5" />} tone="green" />
        <StatCard label="Rejected" value={rejectedCount} icon={<XCircle className="h-5 w-5" />} tone="red" />
      </div>

      {mine.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6" />}
          title="You haven't applied yet"
          description="Explore eligible companies and apply in one click."
          action={<a href="#/student/companies" className="rounded-lg bg-[#1e3a8a] px-4 py-2 text-sm font-medium text-white">Browse companies</a>}
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_200px]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input placeholder="Search applications" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
              </div>
              <Select value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
                <option value="all">All statuses</option>
                {APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
            <DataTable
              columns={columns}
              rows={filtered}
              rowKey={(e) => e.app.id}
              pageSize={6}
              onRowClick={(e) => setSelectedId(e.app.id)}
              emptyTitle="No matching applications"
              emptyDescription="Adjust the search or status filter."
            />
          </Card>

          <Card>
            {selectedApp && selected ? (
              <>
                <CardHeader
                  title={selected.role?.title ?? 'Application'}
                  subtitle={`${selected.company?.name} · Applied ${formatDateTime(selectedApp.appliedAt)}`}
                  action={<Badge tone={statusTone(selectedApp.status)}>{selectedApp.status}</Badge>}
                />
                {selectedApp.interviewScore !== null && (
                  <div className="mb-4 rounded-xl bg-violet-50 p-3 text-sm text-violet-900">
                    Interview score: <span className="font-semibold">{selectedApp.interviewScore}/100</span>
                    {selectedApp.remarks && <p className="mt-1 text-xs text-violet-800">{selectedApp.remarks}</p>}
                  </div>
                )}
                <ApplicationTimeline application={selectedApp} />
                {['Applied', 'Resume Shortlisted'].includes(selectedApp.status) && (
                  <p className="mt-6 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
                    Next: complete the assignments and tests the placement cell issues for this role.
                  </p>
                )}
              </>
            ) : (
              <EmptyState icon={<Briefcase className="h-6 w-6" />} title="Select an application" description="Click a row to see its placement timeline." />
            )}
          </Card>
        </div>
      )}
      <p className="text-center text-xs text-slate-400">Showing {filtered.length} of {mine.length} applications</p>
    </div>
  );
}
