import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Eye, Search, Users, X } from 'lucide-react';
import { applicationRepo, jobRoleRepo, studentRepo } from '@/core/repositories';
import { useRepo } from '@/core/store';
import { DEPARTMENTS } from '@/models/types';
import { exportCsv } from '@/core/utils';
import { GRADUATION_YEARS } from '@/core/constants';
import { calculateProfileCompletion, studentService } from '@/student/student.service';
import { reportService } from '@/reports/report.service';
import { Avatar, Badge, Button, Card, PageHeader, ProgressBar, Select, Input, ActiveBadge, StatCard } from '@/shared/components/ui';
import { DataTable, type Column } from '@/shared/components/DataTable';
import { useToast } from '@/shared/toast/ToastContext';
import { Briefcase, ShieldCheck } from 'lucide-react';

interface Row {
  id: string;
  name: string;
  reg: string;
  email: string;
  dept: string;
  year: number;
  cgpa: number | null;
  backlogs: number | null;
  profile: number;
  eligibleCount: number;
  active: boolean;
  placed: boolean;
}

export function AdminStudentsPage() {
  const students = useRepo(studentRepo);
  useRepo(applicationRepo);
  useRepo(jobRoleRepo);
  const navigate = useNavigate();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [dept, setDept] = useState('all');
  const [year, setYear] = useState('all');
  const [status, setStatus] = useState('all');
  const [elig, setElig] = useState('all');
  const [placement, setPlacement] = useState('all');

  const placed = reportService.placedStudentIds();
  const rows: Row[] = useMemo(
    () =>
      students.map((s) => ({
        id: s.id,
        name: s.profile.fullName,
        reg: s.profile.registrationNumber,
        email: s.email,
        dept: s.profile.department,
        year: s.profile.graduationYear ?? 0,
        cgpa: s.profile.cgpa,
        backlogs: s.profile.activeBacklogs,
        profile: calculateProfileCompletion(s.profile, s.resume).percent,
        eligibleCount: reportService.eligibleRolesFor(s).length,
        active: s.active,
        placed: placed.has(s.id),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [students, placed.size],
  );

  const filtered = rows.filter((r) => {
    const q = search.trim().toLowerCase();
    if (q && !`${r.name} ${r.reg} ${r.email}`.toLowerCase().includes(q)) return false;
    if (dept !== 'all' && r.dept !== dept) return false;
    if (year !== 'all' && String(r.year) !== year) return false;
    if (status !== 'all' && (status === 'active') !== r.active) return false;
    if (elig === 'eligible' && r.eligibleCount === 0) return false;
    if (elig === 'ineligible' && r.eligibleCount > 0) return false;
    if (placement === 'placed' && !r.placed) return false;
    if (placement === 'notplaced' && r.placed) return false;
    return true;
  });

  const toggleActive = (id: string, active: boolean) => {
    studentService.setActive(id, !active);
    toast.success(`Account ${active ? 'deactivated' : 'activated'} successfully.`);
  };

  const columns: Column<Row>[] = [
    {
      key: 'name',
      header: 'Student',
      sortValue: (r) => r.name,
      render: (r) => (
        <div className="flex items-center gap-3">
          <Avatar name={r.name} size="sm" />
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900">{r.name}</p>
            <p className="truncate text-xs text-slate-500">{r.reg}</p>
          </div>
        </div>
      ),
    },
    { key: 'dept', header: 'Branch', sortValue: (r) => r.dept, render: (r) => <Badge tone="slate">{r.dept || '—'}</Badge> },
    { key: 'year', header: 'Batch', sortValue: (r) => r.year, render: (r) => r.year || '—' },
    { key: 'cgpa', header: 'CGPA', sortValue: (r) => r.cgpa ?? 0, render: (r) => r.cgpa?.toFixed(2) ?? '—' },
    { key: 'bl', header: 'Backlogs', sortValue: (r) => r.backlogs ?? 0, render: (r) => (r.backlogs ?? 0) > 0 ? <Badge tone="red">{r.backlogs}</Badge> : <span className="text-slate-500">0</span> },
    { key: 'profile', header: 'Profile', sortValue: (r) => r.profile, render: (r) => <ProgressBar value={r.profile} className="w-24" tone={r.profile === 100 ? 'green' : 'blue'} label={`${r.profile}%`} /> },
    {
      key: 'elig',
      header: 'Eligibility',
      sortValue: (r) => r.eligibleCount,
      render: (r) => (r.eligibleCount > 0 ? <Badge tone="green" icon={<ShieldCheck className="h-3 w-3" />}>{r.eligibleCount} role(s)</Badge> : <Badge tone="red">Not eligible</Badge>),
    },
    { key: 'placed', header: 'Placement', sortValue: (r) => (r.placed ? 1 : 0), render: (r) => (r.placed ? <Badge tone="green">Placed</Badge> : <Badge tone="slate">Not placed</Badge>) },
    { key: 'status', header: 'Account', sortValue: (r) => (r.active ? 1 : 0), render: (r) => <ActiveBadge active={r.active} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button size="sm" variant="ghost" icon={<Eye className="h-4 w-4" />} onClick={() => navigate(`/admin/students/${r.id}`)}>View</Button>
          <Button size="sm" variant="ghost" className={r.active ? 'text-red-600' : 'text-emerald-700'} onClick={() => toggleActive(r.id, r.active)}>
            {r.active ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  const clear = () => {
    setSearch('');
    setDept('all');
    setYear('all');
    setStatus('all');
    setElig('all');
    setPlacement('all');
  };

  const exportList = () => {
    exportCsv(
      'students.csv',
      ['Name', 'Registration No', 'Email', 'Branch', 'Batch', 'CGPA', 'Active Backlogs', 'Profile %', 'Eligible Roles', 'Placed', 'Account'],
      filtered.map((r) => [r.name, r.reg, r.email, r.dept, r.year, r.cgpa ?? '', r.backlogs ?? '', r.profile, r.eligibleCount, r.placed ? 'Yes' : 'No', r.active ? 'Active' : 'Inactive']),
    );
    toast.success(`Exported ${filtered.length} student record(s).`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Students"
        description="Search, filter and review every registered student. Open a profile to check eligibility, resume and performance."
        actions={<Button variant="outline" icon={<Download className="h-4 w-4" />} onClick={exportList}>Export CSV</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total students" value={rows.length} icon={<Users className="h-5 w-5" />} tone="blue" />
        <StatCard label="Eligible for ≥1 role" value={rows.filter((r) => r.eligibleCount > 0).length} icon={<ShieldCheck className="h-5 w-5" />} tone="green" />
        <StatCard label="Placed" value={rows.filter((r) => r.placed).length} icon={<Briefcase className="h-5 w-5" />} tone="violet" />
      </div>

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input placeholder="Search name, registration no or email" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" aria-label="Search students" />
          </div>
          <Select value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Branch">
            <option value="all">All branches</option>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </Select>
          <Select value={year} onChange={(e) => setYear(e.target.value)} aria-label="Batch">
            <option value="all">All batches</option>
            {GRADUATION_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
          <Select value={elig} onChange={(e) => setElig(e.target.value)} aria-label="Eligibility">
            <option value="all">Any eligibility</option>
            <option value="eligible">Eligible</option>
            <option value="ineligible">Not eligible</option>
          </Select>
          <Select value={placement} onChange={(e) => setPlacement(e.target.value)} aria-label="Placement">
            <option value="all">Any placement</option>
            <option value="placed">Placed</option>
            <option value="notplaced">Not placed</option>
          </Select>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
          <span>{filtered.length} student(s) match</span>
          <div className="flex items-center gap-3">
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-auto" aria-label="Account status">
              <option value="all">All accounts</option>
              <option value="active">Active only</option>
              <option value="inactive">Inactive only</option>
            </Select>
            <button onClick={clear} className="inline-flex items-center gap-1 text-xs font-medium text-[#2563eb] hover:underline"><X className="h-3 w-3" /> Reset</button>
          </div>
        </div>
      </Card>

      <Card className="p-0">
        <div className="p-4">
          <DataTable
            columns={columns}
            rows={filtered}
            rowKey={(r) => r.id}
            pageSize={10}
            onRowClick={(r) => navigate(`/admin/students/${r.id}`)}
            emptyTitle="No students match"
            emptyDescription="Adjust filters or reset the search."
          />
        </div>
      </Card>
    </div>
  );
}
