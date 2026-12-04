import type { LucideIcon } from 'lucide-react';
import {
  Bell,
  Briefcase,
  Building2,
  ClipboardList,
  FileBarChart,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  Rocket,
  Settings,
  ShieldCheck,
  Target,
  TrendingUp,
  User,
  Users,
  FileText,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

export const STUDENT_NAV: NavItem[] = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/profile', label: 'My Profile & Resume', icon: User },
  { to: '/student/eligibility', label: 'Eligibility', icon: ShieldCheck },
  { to: '/student/companies', label: 'Companies & Jobs', icon: Building2 },
  { to: '/student/applications', label: 'My Applications', icon: Briefcase },
  { to: '/student/assignments', label: 'Assignments', icon: ClipboardList },
  { to: '/student/tests', label: 'Online Tests', icon: ListChecks },
  { to: '/student/performance', label: 'Performance', icon: TrendingUp },
  { to: '/student/notifications', label: 'Notifications', icon: Bell },
  { to: '/student/settings', label: 'Settings', icon: Settings },
];

export const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/students', label: 'Students', icon: Users },
  { to: '/admin/companies', label: 'Companies & Roles', icon: Building2 },
  { to: '/admin/assignments', label: 'Assignments', icon: FileText },
  { to: '/admin/tests', label: 'Online Tests', icon: ListChecks },
  { to: '/admin/placements', label: 'Placement Drives', icon: Rocket },
  { to: '/admin/reports', label: 'Reports & Analytics', icon: FileBarChart },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export const NAV_ICONS = { GraduationCap, Target };
