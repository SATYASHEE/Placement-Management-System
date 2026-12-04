import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { applicationRepo, companyRepo, jobRoleRepo } from '@/core/repositories';
import { useRepo } from '@/core/store';
import { LOGO_COLORS } from '@/core/constants';
import { exportCsv } from '@/core/utils';
import { companyService } from '@/companies/company.service';
import { hasErrors, validators, type FormErrors } from '@/core/validators';
import type { Company } from '@/models/types';
import { Badge, Button, Card, CompanyLogo, Field, Input, Modal, PageHeader, Select, StatCard, Switch, Textarea, ActiveBadge } from '@/shared/components/ui';
import { DataTable, type Column } from '@/shared/components/DataTable';
import { useToast } from '@/shared/toast/ToastContext';

type CompanyForm = Omit<Company, 'id' | 'createdAt'> & { id?: string };

const EMPTY_COMPANY: CompanyForm = {
  name: '',
  logoText: '',
  logoColor: LOGO_COLORS[0],
  industry: '',
  website: '',
  location: '',
  hrEmail: '',
  description: '',
  active: true,
};

export function AdminCompaniesPage() {
  const companies = useRepo(companyRepo);
  const roles = useRepo(jobRoleRepo);
  const apps = useRepo(applicationRepo);
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [editing, setEditing] = useState<CompanyForm | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [deleting, setDeleting] = useState<Company | null>(null);

  const rows = companies
    .map((c) => ({
      c,
      roles: roles.filter((r) => r.companyId === c.id).length,
      applicants: apps.filter((a) => a.companyId === c.id).length,
    }))
    .filter(({ c }) => {
      const q = search.trim().toLowerCase();
      if (q && !`${c.name} ${c.industry} ${c.location}`.toLowerCase().includes(q)) return false;
      if (status !== 'all' && (status === 'active') !== c.active) return false;
      return true;
    });

  const openNew = () => {
    setErrors({});
    setEditing({ ...EMPTY_COMPANY, logoColor: LOGO_COLORS[companies.length % LOGO_COLORS.length] });
  };
  const openEdit = (c: Company) => {
    setErrors({});
    setEditing({ ...c });
  };

  const save = () => {
    if (!editing) return;
    const errs: FormErrors = {
      name: validators.required(editing.name, 'Company name'),
      industry: validators.required(editing.industry, 'Industry'),
      location: validators.required(editing.location, 'Location'),
      hrEmail: validators.email(editing.hrEmail),
      logoText: editing.logoText.trim().length >= 1 && editing.logoText.trim().length <= 3 ? '' : 'Logo text must be 1–3 characters',
      description: editing.description.trim().length < 10 ? 'Add a short description (10+ characters)' : '',
    };
    setErrors(errs);
    if (hasErrors(errs)) return;
    companyService.saveCompany({ ...editing, name: editing.name.trim(), logoText: editing.logoText.trim().toUpperCase() });
    toast.success(editing.id ? 'Company updated.' : 'Company added. Students have been notified.');
    setEditing(null);
  };

  const confirmDelete = () => {
    if (!deleting) return;
    companyService.deleteCompany(deleting.id);
    toast.success(`${deleting.name} and its job roles were removed.`);
    setDeleting(null);
  };

  const columns: Column<(typeof rows)[number]>[] = [
    {
      key: 'name',
      header: 'Company',
      sortValue: (r) => r.c.name,
      render: (r) => (
        <div className="flex items-center gap-3">
          <CompanyLogo text={r.c.logoText} color={r.c.logoColor} size="sm" />
          <div className="min-w-0">
            <Link to={`/admin/companies/${r.c.id}`} className="font-medium text-slate-900 hover:text-[#2563eb] hover:underline" onClick={(e) => e.stopPropagation()}>{r.c.name}</Link>
            <p className="truncate text-xs text-slate-500">{r.c.industry}</p>
          </div>
        </div>
      ),
    },
    { key: 'loc', header: 'Location', sortValue: (r) => r.c.location, render: (r) => r.c.location },
    { key: 'roles', header: 'Job roles', sortValue: (r) => r.roles, render: (r) => <Badge tone="blue">{r.roles}</Badge> },
    { key: 'applicants', header: 'Applicants', sortValue: (r) => r.applicants, render: (r) => r.applicants },
    { key: 'status', header: 'Status', sortValue: (r) => (r.c.active ? 1 : 0), render: (r) => <ActiveBadge active={r.c.active} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
          <Button size="sm" variant="ghost" icon={<Pencil className="h-4 w-4" />} onClick={() => openEdit(r.c)}>Edit</Button>
          <Button size="sm" variant="ghost" className="text-red-600" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDeleting(r.c)}>Delete</Button>
        </div>
      ),
    },
  ];

  const field = (key: keyof CompanyForm, value: string) => setEditing((e) => (e ? { ...e, [key]: value } : e));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Companies"
        description="Manage recruiters visiting campus. Open a company to manage its job roles, eligibility criteria and applicants."
        actions={
          <>
            <Button variant="outline" onClick={() => {
              exportCsv('companies.csv', ['Company', 'Industry', 'Location', 'HR Email', 'Job roles', 'Applicants', 'Status'], rows.map((r) => [r.c.name, r.c.industry, r.c.location, r.c.hrEmail, r.roles, r.applicants, r.c.active ? 'Active' : 'Inactive']));
              toast.success('Companies exported to CSV.');
            }}>Export CSV</Button>
            <Button icon={<Plus className="h-4 w-4" />} onClick={openNew}>Add company</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Companies" value={companies.length} icon={<Building2 className="h-5 w-5" />} tone="blue" />
        <StatCard label="Active job roles" value={roles.filter((r) => r.active).length} icon={<Building2 className="h-5 w-5" />} tone="green" />
        <StatCard label="Total applicants" value={apps.length} icon={<Building2 className="h-5 w-5" />} tone="violet" />
      </div>

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input placeholder="Search company, industry or location" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
        </div>
      </Card>

      <Card className="p-4">
        <DataTable columns={columns} rows={rows} rowKey={(r) => r.c.id} pageSize={8} emptyTitle="No companies yet" emptyDescription="Add a company to start creating job roles." />
      </Card>

      {/* Add / edit */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? `Edit ${editing.name}` : 'Add company'}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={save}>{editing?.id ? 'Save changes' : 'Add company'}</Button>
          </>
        }
      >
        {editing && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Company name" required error={errors.name}><Input value={editing.name} onChange={(e) => field('name', e.target.value)} error={errors.name} /></Field>
            <Field label="Industry" required error={errors.industry}><Input value={editing.industry} onChange={(e) => field('industry', e.target.value)} error={errors.industry} placeholder="IT Services" /></Field>
            <Field label="Headquarters / location" required error={errors.location}><Input value={editing.location} onChange={(e) => field('location', e.target.value)} error={errors.location} /></Field>
            <Field label="Website"><Input value={editing.website} onChange={(e) => field('website', e.target.value)} placeholder="https://" /></Field>
            <Field label="HR contact email" required error={errors.hrEmail}><Input value={editing.hrEmail} onChange={(e) => field('hrEmail', e.target.value)} error={errors.hrEmail} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Logo text" required error={errors.logoText} hint="1–3 letters"><Input maxLength={3} value={editing.logoText} onChange={(e) => field('logoText', e.target.value)} error={errors.logoText} /></Field>
              <Field label="Logo colour">
                <div className="flex flex-wrap gap-2 pt-1">
                  {LOGO_COLORS.map((c) => (
                    <button key={c} type="button" aria-label={`Colour ${c}`} onClick={() => field('logoColor', c)} className={`h-8 w-8 rounded-lg ring-offset-2 ${editing.logoColor === c ? 'ring-2 ring-slate-800' : ''}`} style={{ backgroundColor: c }} />
                  ))}
                </div>
              </Field>
            </div>
            <Field label="Description" required error={errors.description} className="sm:col-span-2"><Textarea value={editing.description} onChange={(e) => field('description', e.target.value)} error={errors.description} /></Field>
            <div className="sm:col-span-2"><Switch checked={editing.active} onChange={(v) => setEditing((e) => (e ? { ...e, active: v } : e))} label="Active for recruitment" description="Inactive companies are hidden from students." /></div>
          </div>
        )}
      </Modal>

      {/* Delete */}
      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete company?"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="danger" onClick={confirmDelete}>Delete company</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          This permanently removes <span className="font-semibold">{deleting?.name}</span>, its job roles, applications and placement drives.
        </p>
      </Modal>
    </div>
  );
}
