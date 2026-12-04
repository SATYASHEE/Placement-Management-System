import { useMemo, useState } from 'react';
import { Building2, CalendarDays, Clock, Filter, Layers, MapPin, Search, ShieldAlert, Users, X } from 'lucide-react';
import { sessionStore, studentRepo, jobRoleRepo, companyRepo, applicationRepo } from '@/core/repositories';
import { useRepo, useValue } from '@/core/store';
import { DEPARTMENTS, DEPARTMENT_NAMES, type Company, type JobRole } from '@/models/types';
import { countdown, formatDate, formatLpa } from '@/core/utils';
import { eligibilityService, type EligibilityResult } from '@/eligibility/eligibility.service';
import { EligibilityPanel } from '@/eligibility/EligibilityPanel';
import { applicationService } from '@/applications/application.service';
import { calculateProfileCompletion } from '@/student/student.service';
import { Badge, Button, Card, CompanyLogo, EligibilityBadge, EmptyState, Input, Modal, PageHeader, Select } from '@/shared/components/ui';
import { useToast } from '@/shared/toast/ToastContext';
import type { Student } from '@/models/types';

type Eligibility = 'all' | 'eligible' | 'ineligible';
type Deadline = 'all' | '7' | '30' | 'closed';

interface Row {
  role: JobRole;
  company: Company | undefined;
  result: EligibilityResult;
  applied: boolean;
  open: boolean;
  daysLeft: number;
}

export function CompaniesPage() {
  const session = useValue(sessionStore);
  const toast = useToast();
  const students = useRepo(studentRepo);
  const roles = useRepo(jobRoleRepo);
  const companies = useRepo(companyRepo);
  const applications = useRepo(applicationRepo);
  const student: Student | undefined = students.find((s) => s.id === session?.userId);

  const [search, setSearch] = useState('');
  const [dept, setDept] = useState('all');
  const [minPkg, setMinPkg] = useState('0');
  const [elig, setElig] = useState<Eligibility>('all');
  const [deadline, setDeadline] = useState<Deadline>('all');
  const [sortBy, setSortBy] = useState<'package' | 'deadline' | 'cgpa'>('package');
  const [whyRow, setWhyRow] = useState<Row | null>(null);
  const [confirmRow, setConfirmRow] = useState<Row | null>(null);

  const rows: Row[] = useMemo(() => {
    if (!student) return [];
    return roles
      .filter((r) => r.active)
      .map((role) => {
        const result = eligibilityService.evaluateRole(student, role);
        const deadlineMs = new Date(role.deadline).getTime();
        return {
          role,
          company: companies.find((c) => c.id === role.companyId),
          result,
          applied: applications.some((a) => a.studentId === student.id && a.jobRoleId === role.id),
          open: deadlineMs > Date.now(),
          daysLeft: Math.ceil((deadlineMs - Date.now()) / 86_400_000),
        };
      });
  }, [student, roles, companies, applications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (q && !`${r.company?.name} ${r.role.title}`.toLowerCase().includes(q)) return false;
      if (dept !== 'all' && !r.role.criteria.allowedDepartments.includes(dept as never) && r.role.criteria.allowedDepartments.length > 0) return false;
      if (Number(minPkg) > r.role.packageLpa) return false;
      if (elig === 'eligible' && !r.result.eligible) return false;
      if (elig === 'ineligible' && r.result.eligible) return false;
      if (deadline === 'closed' && r.open) return false;
      if ((deadline === '7' || deadline === '30') && (!r.open || r.daysLeft > Number(deadline))) return false;
      return true;
    });
    return list.sort((a, b) => {
      if (sortBy === 'package') return b.role.packageLpa - a.role.packageLpa;
      if (sortBy === 'cgpa') return b.role.criteria.minCgpa - a.role.criteria.minCgpa;
      return new Date(a.role.deadline).getTime() - new Date(b.role.deadline).getTime();
    });
  }, [rows, search, dept, minPkg, elig, deadline, sortBy]);

  if (!student) return <EmptyState icon={<Building2 className="h-6 w-6" />} title="No student profile found" />;

  const completion = calculateProfileCompletion(student.profile, student.resume);
  const eligibleCount = rows.filter((r) => r.result.eligible).length;
  const clearFilters = () => {
    setSearch('');
    setDept('all');
    setMinPkg('0');
    setElig('all');
    setDeadline('all');
  };

  const confirmApply = () => {
    if (!confirmRow) return;
    try {
      applicationService.apply(student.id, confirmRow.role.id);
      toast.success(`Application submitted for ${confirmRow.role.title} at ${confirmRow.company?.name}.`);
    } catch (e) {
      toast.error((e as Error).message);
    }
    setConfirmRow(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Companies & Job Roles"
        description={`${rows.length} open roles from ${companies.length} recruiters · ${eligibleCount} you are eligible for`}
      />

      {!completion.complete && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-3 text-sm text-amber-900">
            <ShieldAlert className="h-5 w-5 text-amber-600" />
            Complete your profile ({completion.percent}%) before you can apply. Missing: {completion.missing.slice(0, 3).join(', ')}
            {completion.missing.length > 3 ? '…' : ''}
          </div>
          <a href="#/student/profile"><Button size="sm" variant="secondary">Complete profile</Button></a>
        </div>
      )}

      {/* Filters */}
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <div className="relative md:col-span-2 xl:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input placeholder="Search company or job role" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" aria-label="Search companies" />
          </div>
          <Select value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Department filter">
            <option value="all">All branches</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d} – {DEPARTMENT_NAMES[d]}</option>)}
          </Select>
          <Select value={minPkg} onChange={(e) => setMinPkg(e.target.value)} aria-label="Minimum package">
            <option value="0">Any package</option>
            <option value="3">≥ 3 LPA</option>
            <option value="4">≥ 4 LPA</option>
            <option value="6">≥ 6 LPA</option>
            <option value="7">≥ 7 LPA</option>
          </Select>
          <Select value={elig} onChange={(e) => setElig(e.target.value as Eligibility)} aria-label="Eligibility filter">
            <option value="all">All eligibility</option>
            <option value="eligible">Eligible only</option>
            <option value="ineligible">Not eligible</option>
          </Select>
          <Select value={deadline} onChange={(e) => setDeadline(e.target.value as Deadline)} aria-label="Deadline filter">
            <option value="all">Any deadline</option>
            <option value="7">Closing in 7 days</option>
            <option value="30">Closing in 30 days</option>
            <option value="closed">Closed</option>
          </Select>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Filter className="h-4 w-4" /> {filtered.length} result(s)
            <button onClick={clearFilters} className="ml-2 inline-flex items-center gap-1 text-xs font-medium text-[#2563eb] hover:underline">
              <X className="h-3 w-3" /> Clear filters
            </button>
          </div>
          <Select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="w-auto" aria-label="Sort">
            <option value="package">Sort: Highest package</option>
            <option value="deadline">Sort: Closing soonest</option>
            <option value="cgpa">Sort: Lowest CGPA required</option>
          </Select>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No roles match your filters"
          description="Try a different package range or clear the filters."
          action={<Button variant="outline" onClick={clearFilters}>Clear filters</Button>}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((row) => (
            <JobCard
              key={row.role.id}
              row={row}
              profileComplete={completion.complete}
              onApply={() => setConfirmRow(row)}
              onWhy={() => setWhyRow(row)}
            />
          ))}
        </div>
      )}

      {/* Why not eligible */}
      <Modal open={!!whyRow} onClose={() => setWhyRow(null)} title={`Eligibility · ${whyRow?.role.title ?? ''}`} size="lg">
        {whyRow && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              {whyRow.company?.name} · {formatLpa(whyRow.role.packageLpa)} · Min CGPA {whyRow.role.criteria.minCgpa.toFixed(1)}
            </p>
            <EligibilityPanel result={whyRow.result} />
          </div>
        )}
      </Modal>

      {/* Confirm application */}
      <Modal
        open={!!confirmRow}
        onClose={() => setConfirmRow(null)}
        title="Confirm your application"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmRow(null)}>Cancel</Button>
            <Button onClick={confirmApply}>Confirm & apply</Button>
          </>
        }
      >
        {confirmRow && (
          <div className="space-y-3 text-sm text-slate-700">
            <p>You are applying for <span className="font-semibold">{confirmRow.role.title}</span> at <span className="font-semibold">{confirmRow.company?.name}</span>.</p>
            <ul className="space-y-1 rounded-xl bg-slate-50 p-4 text-xs">
              <li>Package: {formatLpa(confirmRow.role.packageLpa)}</li>
              <li>Deadline: {formatDate(confirmRow.role.deadline)}</li>
              <li>Selection rounds: {confirmRow.role.selectionProcess.join(' → ')}</li>
            </ul>
            <p className="text-xs text-slate-500">Your current profile and resume will be shared with the recruiter.</p>
          </div>
        )}
      </Modal>
    </div>
  );
}

function JobCard({ row, profileComplete, onApply, onWhy }: { row: Row; profileComplete: boolean; onApply: () => void; onWhy: () => void }) {
  const { role, company, result, applied, open } = row;
  const cd = countdown(role.deadline);
  const canApply = result.eligible && profileComplete && open && !applied;

  return (
    <Card className="flex flex-col gap-4 transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {company && <CompanyLogo text={company.logoText} color={company.logoColor} />}
          <div className="min-w-0">
            <p className="truncate text-xs font-medium uppercase tracking-wide text-slate-500">{company?.name}</p>
            <h3 className="truncate text-base font-semibold text-slate-900">{role.title}</h3>
          </div>
        </div>
        <EligibilityBadge eligible={result.eligible} />
      </div>

      <p className="line-clamp-3 text-sm leading-relaxed text-slate-600">{role.description}</p>

      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">Required skills</p>
        <div className="flex flex-wrap gap-1.5">
          {role.requiredSkills.map((s) => <Badge key={s} tone="blue">{s}</Badge>)}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-sm">
        <Info icon={<Layers className="h-4 w-4" />} label="Package" value={formatLpa(role.packageLpa)} strong />
        <Info icon={<Users className="h-4 w-4" />} label="Openings" value={String(role.openings)} />
        <Info icon={<MapPin className="h-4 w-4" />} label="Location" value={role.location} />
        <Info icon={<Clock className="h-4 w-4" />} label="Min CGPA" value={role.criteria.minCgpa.toFixed(1)} />
        <Info icon={<CalendarDays className="h-4 w-4" />} label="Deadline" value={formatDate(role.deadline)} />
        <Info icon={<Clock className="h-4 w-4" />} label="Status" value={open ? cd.label : 'Closed'} />
      </div>

      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">Eligible branches</p>
        <div className="flex flex-wrap gap-1.5">
          {role.criteria.allowedDepartments.length ? role.criteria.allowedDepartments.map((d) => <Badge key={d} tone="slate">{d}</Badge>) : <Badge tone="slate">All branches</Badge>}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">Selection process</p>
        <p className="text-xs text-slate-600">{role.selectionProcess.join('  →  ')}</p>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <span className="text-xs text-slate-500">{result.fulfilledPercent}% criteria met</span>
        {applied ? (
          <Badge tone="green">✓ Applied</Badge>
        ) : !open ? (
          <Button size="sm" variant="ghost" disabled>Applications closed</Button>
        ) : canApply ? (
          <Button size="sm" onClick={onApply}>Apply now</Button>
        ) : (
          <Button size="sm" variant="outline" onClick={onWhy}>
            {profileComplete ? 'Why can\'t I apply?' : 'Complete profile to apply'}
          </Button>
        )}
      </div>
    </Card>
  );
}

function Info({ icon, label, value, strong }: { icon: React.ReactNode; label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex min-w-0 items-start gap-2">
      <span className="mt-0.5 text-slate-400">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-wide text-slate-500">{label}</p>
        <p className={strong ? 'truncate font-semibold text-slate-900' : 'truncate text-slate-700'}>{value}</p>
      </div>
    </div>
  );
}

