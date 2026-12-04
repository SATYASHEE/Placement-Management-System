import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { applicationRepo, companyRepo, jobRoleRepo, studentRepo } from '@/core/repositories';
import { useRepo } from '@/core/store';
import { COLLEGE_ADDRESS, COLLEGE_EMAIL, COLLEGE_NAME, COLLEGE_PHONE, COLLEGE_SHORT, PORTAL_NAME } from '@/core/constants';
import { formatLpa, formatPercent } from '@/core/utils';
import { reportService } from '@/reports/report.service';
import { validators, hasErrors, type FormErrors } from '@/core/validators';
import { Button, Card, CompanyLogo, Field, Input, Textarea } from '@/shared/components/ui';
import { useToast } from '@/shared/toast/ToastContext';

const FEATURES = [
  { icon: ShieldCheck, title: 'Automatic eligibility', text: 'Every company criterion is checked against your profile — CGPA, backlogs, branch, batch and percentages — with exact reasons.' },
  { icon: Building2, title: 'Companies & job roles', text: 'Browse TCS, Infosys, Wipro, Accenture, Capgemini, Cognizant and Deloitte with packages, deadlines and selection rounds.' },
  { icon: ClipboardCheck, title: 'Assignments & online tests', text: 'Submit assignments before deadlines and take timed MCQ tests with live scoring, rankings and feedback.' },
  { icon: BarChart3, title: 'Performance analytics', text: 'Track technical, aptitude, coding and interview scores with strengths, weaknesses and improvement trends.' },
  { icon: Users, title: 'Placement cell dashboard', text: 'Admins manage students, drives, recruitment rounds, shortlists and results from one console.' },
  { icon: FileText, title: 'Reports & exports', text: 'Department, company, year-wise and package analytics with one-click CSV exports for accreditation.' },
];

const PROCESS = [
  'Register with your college credentials',
  'Complete your academic & skills profile',
  'Upload your resume (PDF / DOC / DOCX)',
  'Check eligibility for every company',
  'Apply to roles you qualify for',
  'Complete assignments & online tests',
  'Attend interviews & rounds',
  'Get selected & receive your offer',
];

const NAV_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#process', label: 'Placement Process' },
  { href: '#companies', label: 'Recruiters' },
  { href: '#contact', label: 'Contact' },
];

export function LandingPage() {
  const toast = useToast();
  // Subscribe to data so live statistics stay current.
  const students = useRepo(studentRepo);
  const applications = useRepo(applicationRepo);
  const roles = useRepo(jobRoleRepo);
  const companies = useRepo(companyRepo);
  const stats = useMemo(() => reportService.adminStats(), [students, applications, roles]);

  const [contact, setContact] = useState({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState<FormErrors>({});

  const submitContact = (e: FormEvent) => {
    e.preventDefault();
    const errs: FormErrors = {
      name: validators.required(contact.name, 'Name'),
      email: validators.email(contact.email),
      message: contact.message.trim().length < 10 ? 'Please write at least 10 characters' : '',
    };
    setErrors(errs);
    if (hasErrors(errs)) return;
    toast.success('Thanks for reaching out! The placement cell will reply within 2 working days.');
    setContact({ name: '', email: '', message: '' });
  };

  const heroStats = [
    { label: 'Recruiting companies', value: stats.totalCompanies, icon: Building2 },
    { label: 'Students placed', value: stats.placedStudents, icon: GraduationCap },
    { label: 'Placement percentage', value: formatPercent(stats.placementPercent), icon: Trophy },
    { label: 'Average package', value: formatLpa(stats.averagePackage), icon: Briefcase },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#1e3a8a] to-[#2563eb] text-sm font-bold text-white shadow-md shadow-blue-900/20">
              {COLLEGE_SHORT}
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-[#0f1f4a]">{PORTAL_NAME}</p>
              <p className="hidden text-xs text-slate-500 sm:block">{COLLEGE_NAME}</p>
            </div>
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            {NAV_LINKS.map((l) => (
              <a key={l.href} href={l.href} className="hover:text-[#1e3a8a]">
                {l.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login/admin" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 sm:block">
              Admin Login
            </Link>
            <Link to="/login/student">
              <Button size="sm">Student Login</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0f1f4a] via-[#1e3a8a] to-[#2563eb] text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-96 w-96 rounded-full bg-indigo-400/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div className="flex flex-col justify-center">
            <span className="mb-5 inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-medium text-sky-100 ring-1 ring-white/20">
              <Sparkles className="h-3.5 w-3.5" /> Placement season 2026–27 is open
            </span>
            <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              Your career starts here.<br />
              <span className="bg-gradient-to-r from-sky-300 to-cyan-200 bg-clip-text text-transparent">Placement made transparent.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-sky-100/90">
              {COLLEGE_NAME} runs its entire recruitment cycle on one portal — profile building, automatic eligibility checks,
              company applications, assignments, online tests and placement tracking.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/login/student">
                <Button size="lg" className="bg-white text-[#1e3a8a] hover:bg-sky-50" icon={<GraduationCap className="h-5 w-5" />}>
                  Student Login
                </Button>
              </Link>
              <Link to="/login/admin">
                <Button size="lg" variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20" icon={<ShieldCheck className="h-5 w-5" />}>
                  Admin Login
                </Button>
              </Link>
              <Link to="/register" className="inline-flex items-center gap-1 self-center px-2 text-sm font-medium text-sky-200 hover:text-white">
                New student? Register <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="grid content-center gap-4 sm:grid-cols-2">
            {heroStats.map((s) => (
              <div key={s.label} className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur transition hover:bg-white/15">
                <s.icon className="mb-4 h-6 w-6 text-sky-200" />
                <p className="text-3xl font-bold tracking-tight">{s.value}</p>
                <p className="mt-1 text-sm text-sky-100/80">{s.label}</p>
              </div>
            ))}
            <p className="text-xs text-sky-200/70 sm:col-span-2">Statistics update live from the placement records in this browser.</p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-[#2563eb]">Platform features</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0f1f4a]">Everything the placement journey needs</h2>
            <p className="mt-3 text-slate-600">Built for students who want clarity and for placement officers who need control.</p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <Card key={f.title} className="group transition hover:-translate-y-1 hover:shadow-lg">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#1e3a8a] transition group-hover:bg-[#1e3a8a] group-hover:text-white">
                  <f.icon className="h-6 w-6" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.text}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Process */}
      <section id="process" className="scroll-mt-20 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-[#2563eb]">Placement process</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0f1f4a]">From registration to offer letter</h2>
          </div>
          <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS.map((step, i) => (
              <li key={step} className="relative rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#1e3a8a] to-[#2563eb] text-sm font-semibold text-white">
                  {i + 1}
                </span>
                <p className="mt-4 text-sm font-medium text-slate-800">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Recruiters */}
      <section id="companies" className="scroll-mt-20 bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-[#2563eb]">Our recruiters</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0f1f4a]">Companies visiting this season</h2>
          </div>
          <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
            {companies.map((c) => (
              <div key={c.id} className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
                <CompanyLogo text={c.logoText} color={c.logoColor} size="lg" />
                <p className="text-sm font-semibold text-slate-800">{c.name}</p>
                <p className="text-xs text-slate-500">{roles.filter((r) => r.companyId === c.id && r.active).length} open role(s)</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="scroll-mt-20 py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-[#2563eb]">Contact us</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0f1f4a]">Talk to the placement cell</h2>
            <p className="mt-3 text-slate-600">Questions about eligibility, recruiters or your registration? Send us a message.</p>
            <ul className="mt-8 space-y-4 text-sm text-slate-700">
              <li className="flex items-start gap-3"><MapPin className="mt-0.5 h-5 w-5 text-[#2563eb]" /> {COLLEGE_ADDRESS}</li>
              <li className="flex items-center gap-3"><Phone className="h-5 w-5 text-[#2563eb]" /> {COLLEGE_PHONE}</li>
              <li className="flex items-center gap-3"><Mail className="h-5 w-5 text-[#2563eb]" /> {COLLEGE_EMAIL}</li>
            </ul>
          </div>
          <Card className="p-6 sm:p-8">
            <form onSubmit={submitContact} noValidate className="grid gap-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Your name" required error={errors.name}>
                  <Input value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} error={errors.name} placeholder="Full name" />
                </Field>
                <Field label="Email" required error={errors.email}>
                  <Input type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} error={errors.email} placeholder="you@example.com" />
                </Field>
              </div>
              <Field label="Message" required error={errors.message}>
                <Textarea value={contact.message} onChange={(e) => setContact({ ...contact, message: e.target.value })} error={errors.message} placeholder="How can we help?" />
              </Field>
              <Button type="submit" className="w-full sm:w-auto" icon={<CheckCircle2 className="h-4 w-4" />}>
                Send message
              </Button>
            </form>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0f1f4a] text-sky-100/80">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <p className="text-base font-semibold text-white">{PORTAL_NAME}</p>
            <p className="mt-2 text-sm">{COLLEGE_NAME}</p>
            <p className="mt-1 text-xs text-sky-200/60">Frontend preview · Angular/Spring Boot/MySQL-ready architecture</p>
          </div>
          <div className="text-sm">
            <p className="font-semibold text-white">Quick links</p>
            <ul className="mt-3 space-y-2">
              {NAV_LINKS.map((l) => (
                <li key={l.href}><a href={l.href} className="hover:text-white">{l.label}</a></li>
              ))}
            </ul>
          </div>
          <div className="text-sm">
            <p className="font-semibold text-white">Portal access</p>
            <ul className="mt-3 space-y-2">
              <li><Link to="/login/student" className="hover:text-white">Student login</Link></li>
              <li><Link to="/register" className="hover:text-white">Register as student</Link></li>
              <li><Link to="/login/admin" className="hover:text-white">Admin login</Link></li>
              <li><Link to="/forgot-password" className="hover:text-white">Forgot password</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-sky-200/60">
          © {new Date().getFullYear()} {COLLEGE_SHORT} · All rights reserved
        </div>
      </footer>
    </div>
  );
}
