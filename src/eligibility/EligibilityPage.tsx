import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ShieldCheck, ShieldX, Sparkles } from 'lucide-react';
import { sessionStore, studentRepo, jobRoleRepo, companyRepo, applicationRepo } from '@/core/repositories';
import { useRepo, useValue } from '@/core/store';
import { formatDate, formatLpa } from '@/core/utils';
import { eligibilityService } from '@/eligibility/eligibility.service';
import { EligibilityPanel } from '@/eligibility/EligibilityPanel';
import { applicationService } from '@/applications/application.service';
import { Badge, Button, Card, CardHeader, CompanyLogo, EligibilityBadge, EmptyState, PageHeader, StatCard, Tabs } from '@/shared/components/ui';
import { useToast } from '@/shared/toast/ToastContext';
import { cn } from '@/utils/cn';

type Filter = 'all' | 'eligible' | 'ineligible';

export function EligibilityPage() {
  const session = useValue(sessionStore);
  const toast = useToast();
  const studentsList = useRepo(studentRepo);
  const roles = useRepo(jobRoleRepo);
  const companies = useRepo(companyRepo);
  const applications = useRepo(applicationRepo);
  const student = studentsList.find((s) => s.id === session?.userId);

  const [filter, setFilter] = useState<Filter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const rows = useMemo(() => {
    if (!student) return [];
    return roles
      .filter((r) => r.active)
      .map((role) => ({ role, company: companies.find((c) => c.id === role.companyId), result: eligibilityService.evaluateRole(student, role) }));
  }, [student, roles, companies]);

  if (!student) return <EmptyState icon={<ShieldX className="h-6 w-6" />} title="No student profile found" />;

  const eligibleCount = rows.filter((r) => r.result.eligible).length;
  const avgFulfilled = rows.length ? Math.round(rows.reduce((s, r) => s + r.result.fulfilledPercent, 0) / rows.length) : 0;
  const filtered = rows.filter((r) => filter === 'all' || (filter === 'eligible' ? r.result.eligible : !r.result.eligible));
  const selected = rows.find((r) => r.role.id === selectedId) ?? filtered[0];
  const alreadyApplied = selected ? applications.some((a) => a.studentId === student.id && a.jobRoleId === selected.role.id) : false;
  const open = selected ? new Date(selected.role.deadline).getTime() > Date.now() : false;

  const apply = () => {
    if (!selected) return;
    try {
      applicationService.apply(student.id, selected.role.id);
      toast.success(`Applied to ${selected.role.title} at ${selected.company?.name}.`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Eligibility"
        description="Every company criterion is evaluated against your profile automatically. Update your profile to re-check instantly."
        actions={
          <Link to="/student/profile" className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Update profile <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Eligible roles" value={eligibleCount} icon={<ShieldCheck className="h-5 w-5" />} tone="green" hint={`of ${rows.length} active roles`} />
        <StatCard label="Not eligible" value={rows.length - eligibleCount} icon={<ShieldX className="h-5 w-5" />} tone="red" hint="See reasons on each role" />
        <StatCard label="Average criteria met" value={`${avgFulfilled}%`} icon={<Sparkles className="h-5 w-5" />} tone="sky" hint="Across all roles" />
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<ShieldX className="h-6 w-6" />} title="No active job roles" description="Check back when companies publish new roles." />
      ) : (
        <div className="grid gap-6 xl:grid-cols-5">
          {/* Role list */}
          <Card className="xl:col-span-2 p-0">
            <div className="border-b border-slate-100 p-4">
              <Tabs<Filter>
                value={filter}
                onChange={setFilter}
                items={[
                  { key: 'all', label: 'All', count: rows.length },
                  { key: 'eligible', label: 'Eligible', count: eligibleCount },
                  { key: 'ineligible', label: 'Not eligible', count: rows.length - eligibleCount },
                ]}
              />
            </div>
            <ul className="max-h-[640px] divide-y divide-slate-100 overflow-y-auto">
              {filtered.map((r) => (
                <li key={r.role.id}>
                  <button
                    onClick={() => setSelectedId(r.role.id)}
                    className={cn('flex w-full items-center gap-3 px-4 py-4 text-left transition hover:bg-slate-50', selected?.role.id === r.role.id && 'bg-blue-50/70')}
                  >
                    {r.company && <CompanyLogo text={r.company.logoText} color={r.company.logoColor} size="sm" />}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{r.role.title}</p>
                      <p className="truncate text-xs text-slate-500">{r.company?.name} · {formatLpa(r.role.packageLpa)}</p>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div className={cn('h-full rounded-full', r.result.eligible ? 'bg-emerald-500' : 'bg-red-400')} style={{ width: `${r.result.fulfilledPercent}%` }} />
                      </div>
                    </div>
                    <EligibilityBadge eligible={r.result.eligible} />
                  </button>
                </li>
              ))}
              {filtered.length === 0 && <li className="p-6 text-center text-sm text-slate-500">No roles in this category.</li>}
            </ul>
          </Card>

          {/* Detail */}
          <Card className="xl:col-span-3">
            {selected ? (
              <>
                <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    {selected.company && <CompanyLogo text={selected.company.logoText} color={selected.company.logoColor} size="lg" />}
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900">{selected.role.title}</h2>
                      <p className="text-sm text-slate-500">{selected.company?.name} · {selected.role.location} · {formatLpa(selected.role.packageLpa)}</p>
                      <p className="mt-1 text-xs text-slate-500">Deadline {formatDate(selected.role.deadline)}</p>
                    </div>
                  </div>
                  {alreadyApplied ? (
                    <Badge tone="green" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>Applied</Badge>
                  ) : selected.result.eligible && open ? (
                    <Button onClick={apply} icon={<Sparkles className="h-4 w-4" />}>Apply now</Button>
                  ) : (
                    <Badge tone="slate">{!open ? 'Applications closed' : 'Apply unlocked after eligibility'}</Badge>
                  )}
                </div>

                <CardHeader title="Criteria comparison" subtitle="Required vs your current profile" />
                <EligibilityPanel result={selected.result} />

                <div className="mt-6">
                  <p className="mb-2 text-sm font-semibold text-slate-800">Role criteria</p>
                  <div className="flex flex-wrap gap-2">
                    {eligibilityService.summarize(selected.role.criteria).map((c) => (
                      <Badge key={c} tone="blue">{c}</Badge>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <EmptyState icon={<ShieldCheck className="h-6 w-6" />} title="Select a role" description="Choose a job role on the left to see its eligibility breakdown." />
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
