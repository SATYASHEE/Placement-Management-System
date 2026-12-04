import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Pencil, Plus, Trash2 } from 'lucide-react';
import { applicationRepo, companyRepo, jobRoleRepo, studentRepo, driveRepo } from '@/core/repositories';
import { useRepo } from '@/core/store';
import { exportCsv, formatDate, formatLpa } from '@/core/utils';
import { DEPARTMENTS, APPLICATION_STATUSES, type ApplicationStatus, type JobRole, type Department } from '@/models/types';
import { GRADUATION_YEARS } from '@/core/constants';
import { companyService, type JobRoleInput } from '@/companies/company.service';
import { applicationService } from '@/applications/application.service';
import { eligibilityService as ES } from '@/eligibility/eligibility.service';
import { hasErrors, splitList, validators, type FormErrors } from '@/core/validators';
import { Badge, Button, Card, CardHeader, CompanyLogo, EligibilityBadge, EmptyState, Field, Input, Modal, Select, Switch, Tabs, Textarea } from '@/shared/components/ui';
import { DataTable, type Column } from '@/shared/components/DataTable';
import { useToast } from '@/shared/toast/ToastContext';
import { cn } from '@/utils/cn';

type Tab = 'roles' | 'applicants';
type Elig = 'all' | 'eligible' | 'ineligible';

const EMPTY_ROLE = (companyId: string): JobRoleInput => ({
  companyId,
  title: '',
  description: '',
  requiredSkills: [],
  location: '',
  packageLpa: 4,
  openings: 10,
  deadline: '',
  selectionProcess: ['Technical Interview', 'HR Interview'],
  criteria: {
    minCgpa: 6,
    minTenth: 60,
    minTwelfth: 60,
    minDiploma: null,
    maxActiveBacklogs: 0,
    maxTotalBacklogs: null,
    allowedDepartments: [],
    graduationYears: [],
  },
  active: true,
});

export function AdminCompanyDetailPage() {
  const { id = '' } = useParams();
  const companies = useRepo(companyRepo);
  const roles = useRepo(jobRoleRepo);
  const apps = useRepo(applicationRepo);
  const students = useRepo(studentRepo);
  useRepo(driveRepo);
  const toast = useToast();

  const [tab, setTab] = useState<Tab>('roles');
  const [editing, setEditing] = useState<JobRoleInput | null>(null);
  const [editErrors, setEditErrors] = useState<FormErrors>({});
  const [deleting, setDeleting] = useState<JobRole | null>(null);
  const [roleId, setRoleId] = useState<string>('');
  const [elig, setElig] = useState<Elig>('all');

  const company = companies.find((c) => c.id === id);
  if (!company) {
    return <EmptyState icon={<ArrowLeft className="h-6 w-6" />} title="Company not found" action={<Link to="/admin/companies" className="text-sm font-medium text-[#2563eb]">Back to companies</Link>} />;
  }

  const companyRoles = roles.filter((r) => r.companyId === company.id);
  const activeRoleId = roleId && companyRoles.some((r) => r.id === roleId) ? roleId : (companyRoles[0]?.id ?? '');
  const selectedRole = companyRoles.find((r) => r.id === activeRoleId);

  const applicants = (() => {
    if (!selectedRole) return [];
    return apps
      .filter((a) => a.jobRoleId === selectedRole.id)
      .map((a) => {
        const student = students.find((s) => s.id === a.studentId);
        const result = student ? ES.evaluateRole(student, selectedRole) : null;
        return { app: a, student, result };
      })
      .filter((row) => row.student)
      .filter((row) => elig === 'all' || (elig === 'eligible' ? row.result?.eligible : !row.result?.eligible));
  })();

  const openNewRole = () => {
    setEditErrors({});
    setEditing(EMPTY_ROLE(company.id));
  };
  const openEditRole = (r: JobRole) => {
    setEditErrors({});
    setEditing({ ...r, criteria: { ...r.criteria, allowedDepartments: [...r.criteria.allowedDepartments], graduationYears: [...r.criteria.graduationYears] } });
  };

  const saveRole = () => {
    if (!editing) return;
    const c = editing.criteria;
    const errs: FormErrors = {
      title: validators.required(editing.title, 'Job title'),
      location: validators.required(editing.location, 'Location'),
      deadline: validators.required(editing.deadline, 'Application deadline'),
      description: editing.description.trim().length < 10 ? 'Add a description (10+ characters)' : '',
      requiredSkills: editing.requiredSkills.length ? '' : 'Add at least one required skill',
      selectionProcess: editing.selectionProcess.length ? '' : 'Add at least one selection round',
      packageLpa: editing.packageLpa > 0 && editing.packageLpa <= 100 ? '' : 'Package must be between 0 and 100 LPA',
      openings: editing.openings >= 1 ? '' : 'Openings must be at least 1',
      minCgpa: validators.range(c.minCgpa, 0, 10, 'Minimum CGPA'),
      minTenth: validators.range(c.minTenth, 0, 100, 'Minimum 10th %'),
      minTwelfth: validators.range(c.minTwelfth, 0, 100, 'Minimum 12th %'),
    };
    setEditErrors(errs);
    if (hasErrors(errs)) return;
    const saved = companyService.saveRole({ ...editing, title: editing.title.trim(), location: editing.location.trim() });
    toast.success(editing.id ? `${saved.title} updated. Eligibility criteria are live.` : `${saved.title} published to students.`);
    setEditing(null);
  };

  const setC = (patch: Partial<JobRoleInput['criteria']>) => setEditing((e) => (e ? { ...e, criteria: { ...e.criteria, ...patch } } : e));
  const toggleIn = <T,>(list: T[], item: T): T[] => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

  const roleColumns: Column<JobRole>[] = [
    { key: 'title', header: 'Job role', sortValue: (r) => r.title, render: (r) => <div><p className="font-medium text-slate-900">{r.title}</p><p className="text-xs text-slate-500">{r.location}</p></div> },
    { key: 'pkg', header: 'Package', sortValue: (r) => r.packageLpa, render: (r) => formatLpa(r.packageLpa) },
    { key: 'open', header: 'Openings', sortValue: (r) => r.openings, render: (r) => r.openings },
    { key: 'deadline', header: 'Deadline', sortValue: (r) => r.deadline, render: (r) => <span className={new Date(r.deadline) < new Date() ? 'text-red-600' : ''}>{formatDate(r.deadline)}</span> },
    { key: 'criteria', header: 'Criteria', render: (r) => <span className="text-xs text-slate-600">CGPA ≥ {r.criteria.minCgpa.toFixed(1)} · {r.criteria.maxActiveBacklogs === 0 ? 'no backlogs' : `≤${r.criteria.maxActiveBacklogs} backlogs`}</span> },
    {
      key: 'eligible',
      header: 'Eligible / applied',
      sortValue: (r) => apps.filter((a) => a.jobRoleId === r.id).length,
      render: (r) => {
        const eligible = students.filter((s) => s.active && ES.evaluateRole(s, r).eligible).length;
        return <span className="text-sm"><span className="font-medium text-emerald-700">{eligible}</span> <span className="text-slate-400">/</span> {apps.filter((a) => a.jobRoleId === r.id).length}</span>;
      },
    },
    { key: 'status', header: 'Status', render: (r) => <Badge tone={r.active && new Date(r.deadline) > new Date() ? 'green' : 'slate'}>{r.active && new Date(r.deadline) > new Date() ? 'Open' : 'Closed'}</Badge> },
    {
      key: 'actions',
      header: '',
      render: (r) => (
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" icon={<Pencil className="h-4 w-4" />} onClick={() => openEditRole(r)}>Edit</Button>
          <Button size="sm" variant="ghost" className="text-red-600" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDeleting(r)}>Delete</Button>
        </div>
      ),
    },
  ];

  const applicantColumns: Column<(typeof applicants)[number]>[] = [
    { key: 'name', header: 'Student', sortValue: (r) => r.student?.profile.fullName ?? '', render: (r) => <div><p className="font-medium text-slate-900">{r.student?.profile.fullName}</p><p className="text-xs text-slate-500">{r.student?.profile.registrationNumber}</p></div> },
    { key: 'dept', header: 'Branch', sortValue: (r) => r.student?.profile.department ?? '', render: (r) => r.student?.profile.department },
    { key: 'cgpa', header: 'CGPA', sortValue: (r) => r.student?.profile.cgpa ?? 0, render: (r) => r.student?.profile.cgpa?.toFixed(2) ?? '—' },
    { key: 'bl', header: 'Backlogs', sortValue: (r) => r.student?.profile.activeBacklogs ?? 0, render: (r) => r.student?.profile.activeBacklogs ?? '—' },
    {
      key: 'eligible',
      header: 'Eligibility',
      sortValue: (r) => (r.result?.eligible ? 1 : 0),
      render: (r) => (
        <div className="space-y-1">
          <EligibilityBadge eligible={!!r.result?.eligible} />
          {!r.result?.eligible && r.result?.reasons[0] && <p className="max-w-[220px] text-xs text-slate-500">{r.result.reasons[0]}</p>}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Pipeline stage',
      sortValue: (r) => r.app.status,
      render: (r) => (
        <Select
          value={r.app.status}
          onChange={(e) => {
            applicationService.updateStatus(r.app.id, e.target.value as ApplicationStatus);
            toast.success(`${r.student?.profile.fullName} moved to ${e.target.value}.`);
          }}
          className="h-9 min-w-[190px] py-1.5 text-xs"
          aria-label="Update pipeline stage"
        >
          {APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
      ),
    },
    { key: 'applied', header: 'Applied', sortValue: (r) => r.app.appliedAt, render: (r) => formatDate(r.app.appliedAt) },
  ];

  const downloadApplicants = () => {
    if (!selectedRole) return;
    exportCsv(
      `${company.name}-${selectedRole.title}-applicants.csv`.replace(/\s+/g, '-'),
      ['Name', 'Registration No', 'Branch', 'CGPA', 'Active Backlogs', 'Eligible', 'Reasons', 'Current Stage', 'Applied On'],
      applicants.map((r) => [r.student?.profile.fullName ?? '', r.student?.profile.registrationNumber ?? '', r.student?.profile.department ?? '', r.student?.profile.cgpa ?? '', r.student?.profile.activeBacklogs ?? '', r.result?.eligible ? 'Yes' : 'No', r.result?.reasons.join('; ') ?? '', r.app.status, formatDate(r.app.appliedAt)]),
    );
    toast.success(`Downloaded ${applicants.length} applicant(s).`);
  };

  return (
    <div className="space-y-6">
      <Link to="/admin/companies" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" /> All companies</Link>

      <Card className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <CompanyLogo text={company.logoText} color={company.logoColor} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold text-slate-900">{company.name}</h1>
          <p className="text-sm text-slate-500">{company.industry} · {company.location}</p>
          <p className="mt-2 text-sm text-slate-600">{company.description}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <Badge tone="blue">{companyRoles.length} job role(s)</Badge>
          <Badge tone="violet">{apps.filter((a) => a.companyId === company.id).length} applicants</Badge>
          <Badge tone={company.active ? 'green' : 'slate'}>{company.active ? 'Active' : 'Inactive'}</Badge>
        </div>
      </Card>

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { key: 'roles', label: 'Job roles & eligibility', count: companyRoles.length },
          { key: 'applicants', label: 'Applicants', count: apps.filter((a) => a.companyId === company.id).length },
        ]}
      />

      {tab === 'roles' ? (
        <Card className="p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 px-2">
            <CardHeader title="Job roles" subtitle="Each role carries its own eligibility criteria, deadline and selection process." />
            <Button icon={<Plus className="h-4 w-4" />} onClick={openNewRole}>Create job role</Button>
          </div>
          <DataTable columns={roleColumns} rows={companyRoles} rowKey={(r) => r.id} pageSize={6} emptyTitle="No job roles yet" emptyDescription="Create the first role to open applications for students." />
        </Card>
      ) : (
        <Card>
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <Field label="Job role">
              <Select value={activeRoleId} onChange={(e) => setRoleId(e.target.value)} className="min-w-[260px]">
                {companyRoles.length === 0 && <option value="">No roles</option>}
                {companyRoles.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
              </Select>
            </Field>
            <Field label="Show">
              <Select value={elig} onChange={(e) => setElig(e.target.value as Elig)}>
                <option value="all">All applicants</option>
                <option value="eligible">Eligible</option>
                <option value="ineligible">Not eligible</option>
              </Select>
            </Field>
            <div className="ml-auto">
              <Button variant="outline" icon={<Download className="h-4 w-4" />} onClick={downloadApplicants} disabled={!selectedRole || applicants.length === 0}>Download applicant list</Button>
            </div>
          </div>
          {selectedRole ? (
            <>
              <div className="mb-4 grid gap-3 sm:grid-cols-3">
                <MiniStat label="Applicants" value={applicants.length} />
                <MiniStat label="Eligible" value={applicants.filter((a) => a.result?.eligible).length} tone="text-emerald-700" />
                <MiniStat label="Not eligible" value={applicants.filter((a) => !a.result?.eligible).length} tone="text-red-600" />
              </div>
              <DataTable columns={applicantColumns} rows={applicants} rowKey={(r) => r.app.id} pageSize={8} emptyTitle="No applicants" emptyDescription="Students who apply to this role will appear here." />
            </>
          ) : (
            <EmptyState icon={<Plus className="h-6 w-6" />} title="Create a job role first" />
          )}
        </Card>
      )}

      {/* Create / edit role */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? `Edit role · ${editing.title}` : `New job role · ${company.name}`}
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={saveRole}>{editing?.id ? 'Save & update criteria' : 'Publish role'}</Button>
          </>
        }
      >
        {editing && (
          <div className="space-y-8">
            <section className="grid gap-5 sm:grid-cols-2">
              <Field label="Job title" required error={editErrors.title}><Input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} error={editErrors.title} /></Field>
              <Field label="Location" required error={editErrors.location}><Input value={editing.location} onChange={(e) => setEditing({ ...editing, location: e.target.value })} error={editErrors.location} /></Field>
              <Field label="Package (LPA)" required error={editErrors.packageLpa}><Input type="number" step="0.25" value={editing.packageLpa} onChange={(e) => setEditing({ ...editing, packageLpa: Number(e.target.value) })} error={editErrors.packageLpa} /></Field>
              <Field label="Openings" required error={editErrors.openings}><Input type="number" min={1} value={editing.openings} onChange={(e) => setEditing({ ...editing, openings: Number(e.target.value) })} error={editErrors.openings} /></Field>
              <Field label="Application deadline" required error={editErrors.deadline}><Input type="date" value={editing.deadline ? editing.deadline.slice(0, 10) : ''} onChange={(e) => setEditing({ ...editing, deadline: e.target.value ? new Date(`${e.target.value}T23:59:00`).toISOString() : '' })} error={editErrors.deadline} /></Field>
              <Field label="Required skills" required error={editErrors.requiredSkills} hint="Comma separated">
                <Input value={editing.requiredSkills.join(', ')} onChange={(e) => setEditing({ ...editing, requiredSkills: splitList(e.target.value, /,/) })} error={editErrors.requiredSkills} />
              </Field>
              <Field label="Selection process" required error={editErrors.selectionProcess} hint="Rounds in order, comma separated">
                <Input value={editing.selectionProcess.join(', ')} onChange={(e) => setEditing({ ...editing, selectionProcess: splitList(e.target.value, /,/) })} error={editErrors.selectionProcess} />
              </Field>
              <Field label="Description" required error={editErrors.description} className="sm:col-span-2"><Textarea value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} error={editErrors.description} /></Field>
              <Switch checked={editing.active} onChange={(v) => setEditing({ ...editing, active: v })} label="Role is active" description="Inactive roles are hidden from students." />
            </section>

            <section>
              <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Eligibility criteria</h4>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Min CGPA" required error={editErrors.minCgpa}><Input type="number" step="0.1" value={editing.criteria.minCgpa} onChange={(e) => setC({ minCgpa: Number(e.target.value) })} error={editErrors.minCgpa} /></Field>
                <Field label="Min 10th %" required error={editErrors.minTenth}><Input type="number" value={editing.criteria.minTenth} onChange={(e) => setC({ minTenth: Number(e.target.value) })} error={editErrors.minTenth} /></Field>
                <Field label="Min 12th %" required error={editErrors.minTwelfth}><Input type="number" value={editing.criteria.minTwelfth} onChange={(e) => setC({ minTwelfth: Number(e.target.value) })} error={editErrors.minTwelfth} /></Field>
                <Field label="Min diploma % (optional)" hint="Leave blank to skip">
                  <Input type="number" value={editing.criteria.minDiploma ?? ''} onChange={(e) => setC({ minDiploma: e.target.value === '' ? null : Number(e.target.value) })} />
                </Field>
                <Field label="Max active backlogs" hint="0 = no active backlogs"><Input type="number" min={0} value={editing.criteria.maxActiveBacklogs} onChange={(e) => setC({ maxActiveBacklogs: Number(e.target.value) })} /></Field>
                <Field label="Max total backlogs (optional)" hint="Blank = no limit">
                  <Input type="number" min={0} value={editing.criteria.maxTotalBacklogs ?? ''} onChange={(e) => setC({ maxTotalBacklogs: e.target.value === '' ? null : Number(e.target.value) })} />
                </Field>
              </div>

              <div className="mt-6 grid gap-6 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-sm font-medium text-slate-700">Eligible branches <span className="text-xs text-slate-400">(none selected = all)</span></p>
                  <div className="flex flex-wrap gap-2">
                    {DEPARTMENTS.map((d: Department) => (
                      <label key={d} className={cn('cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium', editing.criteria.allowedDepartments.includes(d) ? 'border-[#2563eb] bg-blue-50 text-[#1e3a8a]' : 'border-slate-300 text-slate-600')}>
                        <input type="checkbox" className="sr-only" checked={editing.criteria.allowedDepartments.includes(d)} onChange={() => setC({ allowedDepartments: toggleIn(editing.criteria.allowedDepartments, d) })} />
                        {d}
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-sm font-medium text-slate-700">Eligible batches <span className="text-xs text-slate-400">(none selected = all)</span></p>
                  <div className="flex flex-wrap gap-2">
                    {GRADUATION_YEARS.map((y) => (
                      <label key={y} className={cn('cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium', editing.criteria.graduationYears.includes(y) ? 'border-[#2563eb] bg-blue-50 text-[#1e3a8a]' : 'border-slate-300 text-slate-600')}>
                        <input type="checkbox" className="sr-only" checked={editing.criteria.graduationYears.includes(y)} onChange={() => setC({ graduationYears: toggleIn(editing.criteria.graduationYears, y) })} />
                        {y}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Changing criteria notifies all students and re-evaluates eligibility immediately.</p>
            </section>
          </div>
        )}
      </Modal>

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete job role?"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="danger" onClick={() => { if (deleting) { companyService.deleteRole(deleting.id); toast.success(`${deleting.title} deleted.`); } setDeleting(null); }}>Delete role</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">Applications and drives linked to <span className="font-semibold">{deleting?.title}</span> will also be removed.</p>
      </Modal>
    </div>
  );
}

function MiniStat({ label, value, tone = 'text-slate-900' }: { label: string; value: number; tone?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className={cn('mt-1 text-2xl font-semibold', tone)}>{value}</p>
    </div>
  );
}


