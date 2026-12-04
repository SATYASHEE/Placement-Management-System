import { useState } from 'react';
import { CalendarDays, Plus, Trash2, Users } from 'lucide-react';
import { applicationRepo, companyRepo, driveRepo, jobRoleRepo, studentRepo } from '@/core/repositories';
import { useRepo } from '@/core/store';
import { exportCsv, formatDate, formatDateTime } from '@/core/utils';
import { APPLICATION_STATUSES, ROUND_TYPES, type Application, type ApplicationStatus, type PlacementDrive, type RoundType } from '@/models/types';
import { placementService } from '@/admin/placement.service';
import { applicationService } from '@/applications/application.service';
import { eligibilityService } from '@/eligibility/eligibility.service';
import { Badge, Button, Card, CardHeader, CompanyLogo, EmptyState, Field, Input, Modal, PageHeader, Select, StatCard, Tabs, statusTone } from '@/shared/components/ui';
import { DataTable, type Column } from '@/shared/components/DataTable';
import { useToast } from '@/shared/toast/ToastContext';
import { cn } from '@/utils/cn';

type Tab = 'drives' | 'shortlist';

export function AdminPlacementPage() {
  const drives = useRepo(driveRepo);
  const companies = useRepo(companyRepo);
  const roles = useRepo(jobRoleRepo);
  const students = useRepo(studentRepo);
  const apps = useRepo(applicationRepo);
  const toast = useToast();

  const [tab, setTab] = useState<Tab>('drives');
  const [scheduling, setScheduling] = useState(false);
  const [companyId, setCompanyId] = useState('');
  const [jobRoleId, setJobRoleId] = useState('');
  const [driveDate, setDriveDate] = useState(new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10));
  const [venue, setVenue] = useState('Main Auditorium, Block A');
  const [formError, setFormError] = useState('');
  const [managingId, setManagingId] = useState<string | null>(null);
  const [roundName, setRoundName] = useState('');
  const [roundType, setRoundType] = useState<RoundType>('Technical');
  const [roundDate, setRoundDate] = useState('');
  const [shortlistRole, setShortlistRole] = useState('');
  const [scoreFor, setScoreFor] = useState<Application | null>(null);
  const [score, setScore] = useState('');
  const [remarks, setRemarks] = useState('');
  const [deletingDrive, setDeletingDrive] = useState<PlacementDrive | null>(null);

  const managing = drives.find((d) => d.id === managingId) ?? null;
  const companyRoles = roles.filter((r) => r.companyId === companyId && r.active);
  const activeShortRole = shortlistRole || roles[0]?.id || '';
  const shortRole = roles.find((r) => r.id === activeShortRole);
  const applicants = apps
    .filter((a) => a.jobRoleId === activeShortRole)
    .map((a) => ({ app: a, student: students.find((s) => s.id === a.studentId) }))
    .filter((r) => r.student);

  const counts = {
    upcoming: drives.filter((d) => d.status === 'Upcoming').length,
    ongoing: drives.filter((d) => d.status === 'Ongoing').length,
    completed: drives.filter((d) => d.status === 'Completed').length,
  };

  const schedule = () => {
    if (!companyId) return setFormError('Select a company.');
    if (!jobRoleId) return setFormError('Select a job role.');
    if (!driveDate) return setFormError('Pick a drive date.');
    setFormError('');
    try {
      placementService.createDrive({ companyId, jobRoleId, driveDate: new Date(`${driveDate}T09:00:00`).toISOString(), venue });
      toast.success('Placement drive scheduled. Students have been notified.');
      setScheduling(false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const addRound = () => {
    if (!managing) return;
    if (!roundName.trim()) return toast.error('Enter a round name.');
    placementService.addRound(managing.id, roundName, roundType, roundDate ? new Date(`${roundDate}T09:00:00`).toISOString() : managing.driveDate);
    setRoundName('');
    setRoundDate('');
    toast.success('Round added to the drive.');
  };

  const saveScore = () => {
    if (!scoreFor) return;
    const n = Number(score);
    if (score.trim() === '' || n < 0 || n > 100) return toast.error('Interview score must be between 0 and 100.');
    applicationService.setInterview(scoreFor.id, n, remarks.trim());
    toast.success('Interview result recorded.');
    setScoreFor(null);
  };

  const driveColumns: Column<PlacementDrive>[] = [
    {
      key: 'company',
      header: 'Company / role',
      sortValue: (d) => companies.find((c) => c.id === d.companyId)?.name ?? '',
      render: (d) => {
        const c = companies.find((x) => x.id === d.companyId);
        const r = roles.find((x) => x.id === d.jobRoleId);
        return (
          <div className="flex items-center gap-3">
            {c && <CompanyLogo text={c.logoText} color={c.logoColor} size="sm" />}
            <div><p className="font-medium text-slate-900">{c?.name}</p><p className="text-xs text-slate-500">{r?.title}</p></div>
          </div>
        );
      },
    },
    { key: 'date', header: 'Date', sortValue: (d) => d.driveDate, render: (d) => formatDateTime(d.driveDate) },
    { key: 'venue', header: 'Venue', render: (d) => <span className="text-slate-600">{d.venue}</span> },
    { key: 'rounds', header: 'Rounds', sortValue: (d) => d.rounds.length, render: (d) => <Badge tone="blue">{d.rounds.filter((r) => r.status === 'Completed').length}/{d.rounds.length} done</Badge> },
    {
      key: 'status',
      header: 'Status',
      render: (d) => (
        <Select
          value={d.status}
          className="h-9 py-1.5 text-xs"
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            placementService.update(d.id, { status: e.target.value as PlacementDrive['status'] });
            toast.success(`Drive marked ${e.target.value}.`);
          }}
          aria-label="Drive status"
        >
          <option value="Upcoming">Upcoming</option>
          <option value="Ongoing">Ongoing</option>
          <option value="Completed">Completed</option>
        </Select>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (d) => (
        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
          <Button size="sm" variant={managingId === d.id ? 'secondary' : 'ghost'} onClick={() => setManagingId(managingId === d.id ? null : d.id)}>Rounds</Button>
          <Button size="sm" variant="ghost" className="text-red-600" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDeletingDrive(d)}>Delete</Button>
        </div>
      ),
    },
  ];

  const shortColumns: Column<(typeof applicants)[number]>[] = [
    { key: 'name', header: 'Student', sortValue: (r) => r.student?.profile.fullName ?? '', render: (r) => <div><p className="font-medium text-slate-900">{r.student?.profile.fullName}</p><p className="text-xs text-slate-500">{r.student?.profile.registrationNumber} · {r.student?.profile.department}</p></div> },
    { key: 'cgpa', header: 'CGPA', sortValue: (r) => r.student?.profile.cgpa ?? 0, render: (r) => r.student?.profile.cgpa?.toFixed(2) ?? '—' },
    {
      key: 'elig',
      header: 'Eligible',
      render: (r) => {
        const ok = r.student && shortRole ? eligibilityService.evaluateRole(r.student, shortRole).eligible : false;
        return ok ? <Badge tone="green">Yes</Badge> : <Badge tone="red">No</Badge>;
      },
    },
    { key: 'score', header: 'Interview', sortValue: (r) => r.app.interviewScore ?? -1, render: (r) => (r.app.interviewScore !== null ? `${r.app.interviewScore}/100` : '—') },
    {
      key: 'status',
      header: 'Stage',
      sortValue: (r) => r.app.status,
      render: (r) => (
        <div className="flex items-center gap-2">
          <Badge tone={statusTone(r.app.status)}>{r.app.status}</Badge>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Update',
      render: (r) => (
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={r.app.status}
            className="h-9 w-48 py-1.5 text-xs"
            aria-label="Move to stage"
            onChange={(e) => {
              applicationService.updateStatus(r.app.id, e.target.value as ApplicationStatus);
              toast.success(`${r.student?.profile.fullName} → ${e.target.value}`);
            }}
          >
            {APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Button size="sm" variant="ghost" onClick={() => { setScoreFor(r.app); setScore(r.app.interviewScore !== null ? String(r.app.interviewScore) : ''); setRemarks(r.app.remarks); }}>Score</Button>
        </div>
      ),
    },
  ];

  const shortlisted = applicants.filter((a) => ['Resume Shortlisted', 'Interview Scheduled', 'Test Scheduled', 'Test Completed'].includes(a.app.status)).length;
  const selected = applicants.filter((a) => a.app.status === 'Selected').length;
  const rejected = applicants.filter((a) => a.app.status === 'Rejected').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Placement Management"
        description="Schedule drives, manage recruitment rounds, shortlist candidates and record final outcomes."
        actions={
          <>
            {tab === 'shortlist' && (
              <Button variant="outline" onClick={() => {
                if (!shortRole) return;
                exportCsv(`${shortRole.title}-placement-report.csv`.replace(/\s+/g, '-'), ['Student', 'Registration', 'Branch', 'CGPA', 'Eligible', 'Stage', 'Interview score', 'Remarks'], applicants.map((r) => [r.student?.profile.fullName ?? '', r.student?.profile.registrationNumber ?? '', r.student?.profile.department ?? '', r.student?.profile.cgpa ?? '', shortRole && r.student && eligibilityService.evaluateRole(r.student, shortRole).eligible ? 'Yes' : 'No', r.app.status, r.app.interviewScore ?? '', r.app.remarks]));
                toast.success('Placement report generated.');
              }}>Generate report (CSV)</Button>
            )}
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => { setFormError(''); setScheduling(true); }}>Schedule drive</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Upcoming drives" value={counts.upcoming} icon={<CalendarDays className="h-5 w-5" />} tone="violet" />
        <StatCard label="Ongoing" value={counts.ongoing} icon={<Users className="h-5 w-5" />} tone="green" />
        <StatCard label="Completed" value={counts.completed} icon={<CalendarDays className="h-5 w-5" />} tone="blue" />
      </div>

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { key: 'drives', label: 'Placement drives', count: drives.length },
          { key: 'shortlist', label: 'Shortlist & results' },
        ]}
      />

      {tab === 'drives' ? (
        <>
          <Card className="p-4">
            <DataTable columns={driveColumns} rows={[...drives].sort((a, b) => a.driveDate.localeCompare(b.driveDate))} rowKey={(d) => d.id} pageSize={6} emptyTitle="No drives scheduled" emptyDescription="Schedule a drive for a company's job role." />
          </Card>

          {managing && (
            <Card>
              <CardHeader
                title={`Recruitment rounds · ${companies.find((c) => c.id === managing.companyId)?.name}`}
                subtitle="Mark rounds as completed as the drive progresses. Students are notified of each round by the cell."
                action={<Button size="sm" variant="ghost" onClick={() => setManagingId(null)}>Close</Button>}
              />
              <ol className="space-y-3">
                {managing.rounds.map((r, i) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 p-4">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-900">{r.name}</p>
                      <p className="text-xs text-slate-500">{r.type} · {formatDate(r.date)}</p>
                    </div>
                    <button
                      onClick={() => placementService.toggleRound(managing.id, r.id)}
                      className={cn('rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition', r.status === 'Completed' ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' : 'bg-amber-50 text-amber-700 ring-amber-600/20')}
                    >
                      {r.status === 'Completed' ? '✓ Completed' : 'Pending – mark complete'}
                    </button>
                    <Button size="sm" variant="ghost" className="text-red-600" onClick={() => { placementService.removeRound(managing.id, r.id); toast.info('Round removed.'); }}>Remove</Button>
                  </li>
                ))}
                {managing.rounds.length === 0 && <li className="text-sm text-slate-500">No rounds yet – add the first round below.</li>}
              </ol>
              <div className="mt-5 grid gap-4 rounded-xl bg-slate-50 p-4 md:grid-cols-[1fr_180px_170px_auto] md:items-end">
                <Field label="Round name"><Input value={roundName} onChange={(e) => setRoundName(e.target.value)} placeholder="e.g. Group Discussion" /></Field>
                <Field label="Type">
                  <Select value={roundType} onChange={(e) => setRoundType(e.target.value as RoundType)}>
                    {ROUND_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </Select>
                </Field>
                <Field label="Date"><Input type="date" value={roundDate} onChange={(e) => setRoundDate(e.target.value)} /></Field>
                <Button onClick={addRound} icon={<Plus className="h-4 w-4" />}>Add round</Button>
              </div>
            </Card>
          )}
        </>
      ) : (
        <Card>
          <div className="mb-5 flex flex-wrap items-end gap-4">
            <Field label="Job role">
              <Select value={activeShortRole} onChange={(e) => setShortlistRole(e.target.value)} className="min-w-[320px]">
                {roles.map((r) => <option key={r.id} value={r.id}>{companies.find((c) => c.id === r.companyId)?.name} · {r.title}</option>)}
              </Select>
            </Field>
            <div className="flex gap-3 text-sm">
              <Badge tone="blue">{applicants.length} applicants</Badge>
              <Badge tone="violet">{shortlisted} in process</Badge>
              <Badge tone="green">{selected} selected</Badge>
              <Badge tone="red">{rejected} rejected</Badge>
            </div>
          </div>
          {shortRole ? (
            <DataTable columns={shortColumns} rows={applicants} rowKey={(r) => r.app.id} pageSize={8} emptyTitle="No applicants for this role" emptyDescription="Applicants appear here once students apply." />
          ) : (
            <EmptyState icon={<Users className="h-6 w-6" />} title="No job roles" />
          )}
        </Card>
      )}

      {/* Schedule drive */}
      <Modal
        open={scheduling}
        onClose={() => setScheduling(false)}
        title="Schedule placement drive"
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setScheduling(false)}>Cancel</Button>
            <Button onClick={schedule}>Schedule drive</Button>
          </>
        }
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Company" required error={formError && !companyId ? formError : undefined}>
            <Select value={companyId} onChange={(e) => { setCompanyId(e.target.value); setJobRoleId(''); }}>
              <option value="">Select company</option>
              {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Job role" required error={formError && companyId && !jobRoleId ? formError : undefined}>
            <Select value={jobRoleId} onChange={(e) => setJobRoleId(e.target.value)} disabled={!companyId}>
              <option value="">{companyId ? 'Select role' : 'Choose a company first'}</option>
              {companyRoles.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
            </Select>
          </Field>
          <Field label="Drive date" required><Input type="date" value={driveDate} onChange={(e) => setDriveDate(e.target.value)} /></Field>
          <Field label="Venue"><Input value={venue} onChange={(e) => setVenue(e.target.value)} /></Field>
        </div>
        <p className="mt-4 text-xs text-slate-500">Rounds are created from the job role's selection process and can be edited afterwards.</p>
      </Modal>

      {/* Interview score */}
      <Modal
        open={!!scoreFor}
        onClose={() => setScoreFor(null)}
        title="Record interview result"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setScoreFor(null)}>Cancel</Button>
            <Button onClick={saveScore}>Save result</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Interview score (0–100)" required><Input type="number" min={0} max={100} value={score} onChange={(e) => setScore(e.target.value)} /></Field>
          <Field label="Remarks"><Input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Communication, technical depth…" /></Field>
        </div>
      </Modal>

      <Modal
        open={!!deletingDrive}
        onClose={() => setDeletingDrive(null)}
        title="Delete drive?"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeletingDrive(null)}>Cancel</Button>
            <Button variant="danger" onClick={() => { if (deletingDrive) { placementService.deleteDrive(deletingDrive.id); toast.success('Drive deleted.'); } setDeletingDrive(null); }}>Delete</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">The drive and its rounds will be removed. Student applications are not affected.</p>
      </Modal>
    </div>
  );
}


