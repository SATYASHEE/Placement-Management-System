import { applicationRepo, assignmentRepo, attemptRepo, companyRepo, jobRoleRepo, studentRepo, submissionRepo, testRepo, driveRepo } from '@/core/repositories';
import { average, formatDate } from '@/core/utils';
import { eligibilityService } from '@/eligibility/eligibility.service';
import { DEPARTMENTS, DEPARTMENT_NAMES, type Application, type JobRole, type Student } from '@/models/types';

export interface AdminStats {
  totalStudents: number;
  totalCompanies: number;
  eligibleStudents: number;
  ineligibleStudents: number;
  placedStudents: number;
  notPlacedStudents: number;
  totalApplications: number;
  upcomingDrives: number;
  placementPercent: number;
  averagePackage: number;
  highestPackage: number;
}

const maxOf = (values: number[]) => (values.length ? Math.max(...values) : 0);

/** Aggregations for the admin dashboard, reports and CSV exports. */
export class ReportService {
  eligibleRolesFor(student: Student): JobRole[] {
    return jobRoleRepo.getAll().filter((r) => r.active && eligibilityService.evaluateRole(student, r).eligible);
  }

  placedStudentIds(): Set<string> {
    return new Set(applicationRepo.getAll().filter((a) => a.status === 'Selected').map((a) => a.studentId));
  }

  private packageOf(app: Application): number {
    return jobRoleRepo.getById(app.jobRoleId)?.packageLpa ?? 0;
  }

  adminStats(): AdminStats {
    const students = studentRepo.getAll();
    const placed = this.placedStudentIds();
    const eligible = students.filter((s) => this.eligibleRolesFor(s).length > 0).length;
    const selected = applicationRepo.getAll().filter((a) => a.status === 'Selected');
    const packages = selected.map((a) => this.packageOf(a));
    const placedCount = students.filter((s) => placed.has(s.id)).length;

    return {
      totalStudents: students.length,
      totalCompanies: companyRepo.getAll().length,
      eligibleStudents: eligible,
      ineligibleStudents: students.length - eligible,
      placedStudents: placedCount,
      notPlacedStudents: students.length - placedCount,
      totalApplications: applicationRepo.getAll().length,
      upcomingDrives: driveRepo.getAll().filter((d) => d.status !== 'Completed').length,
      placementPercent: students.length ? Math.round((placedCount / students.length) * 1000) / 10 : 0,
      averagePackage: Math.round(average(packages) * 100) / 100,
      highestPackage: maxOf(packages),
    };
  }

  departmentStats() {
    const students = studentRepo.getAll();
    const placed = this.placedStudentIds();
    return DEPARTMENTS.map((code) => {
      const group = students.filter((s) => s.profile.department === code);
      const placedInGroup = group.filter((s) => placed.has(s.id)).length;
      const packages = applicationRepo
        .getAll()
        .filter((a) => a.status === 'Selected' && group.some((s) => s.id === a.studentId))
        .map((a) => this.packageOf(a));
      return {
        code,
        name: DEPARTMENT_NAMES[code],
        students: group.length,
        eligible: group.filter((s) => this.eligibleRolesFor(s).length > 0).length,
        placed: placedInGroup,
        percent: group.length ? Math.round((placedInGroup / group.length) * 1000) / 10 : 0,
        avgPackage: Math.round(average(packages) * 100) / 100,
        highestPackage: maxOf(packages),
      };
    });
  }

  companyStats() {
    return companyRepo.getAll().map((c) => {
      const apps = applicationRepo.getAll().filter((a) => a.companyId === c.id);
      const selected = apps.filter((a) => a.status === 'Selected');
      const packages = selected.map((a) => this.packageOf(a));
      return {
        id: c.id,
        company: c.name,
        applicants: apps.length,
        selected: selected.length,
        rejected: apps.filter((a) => a.status === 'Rejected').length,
        avgPackage: Math.round(average(packages) * 100) / 100,
        highestPackage: maxOf(packages),
      };
    });
  }

  yearStats() {
    const students = studentRepo.getAll();
    const placed = this.placedStudentIds();
    const years = [...new Set(students.map((s) => s.profile.graduationYear ?? 0))].filter(Boolean).sort();
    return years.map((year) => {
      const group = students.filter((s) => s.profile.graduationYear === year);
      const placedCount = group.filter((s) => placed.has(s.id)).length;
      return {
        year: String(year),
        students: group.length,
        placed: placedCount,
        percent: group.length ? Math.round((placedCount / group.length) * 1000) / 10 : 0,
      };
    });
  }

  packageStats() {
    return companyRepo.getAll().map((c) => {
      const packages = applicationRepo
        .getAll()
        .filter((a) => a.companyId === c.id && a.status === 'Selected')
        .map((a) => this.packageOf(a));
      return {
        company: c.name,
        offers: packages.length,
        highest: maxOf(packages),
        average: Math.round(average(packages) * 100) / 100,
      };
    });
  }

  eligibilityStats() {
    const students = studentRepo.getAll();
    return DEPARTMENTS.map((code) => {
      const group = students.filter((s) => s.profile.department === code);
      const eligible = group.filter((s) => this.eligibleRolesFor(s).length > 0).length;
      return { code, eligible, ineligible: group.length - eligible };
    });
  }

  monthlyApplications() {
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const count = applicationRepo.getAll().filter((a) => {
        const applied = new Date(a.appliedAt);
        return applied.getMonth() === d.getMonth() && applied.getFullYear() === d.getFullYear();
      }).length;
      return { month: d.toLocaleString('en-IN', { month: 'short' }), count };
    });
  }

  testPerformance() {
    return testRepo.getAll().map((t) => {
      const attempts = attemptRepo.getAll().filter((a) => a.testId === t.id);
      return {
        id: t.id,
        title: t.title,
        company: t.companyName,
        category: t.category,
        attempts: attempts.length,
        avgPercent: Math.round(average(attempts.map((a) => a.percentage)) * 10) / 10,
        passRate: attempts.length ? Math.round((attempts.filter((a) => a.passed).length / attempts.length) * 1000) / 10 : 0,
      };
    });
  }

  assignmentPerformance() {
    return assignmentRepo.getAll().map((a) => {
      const subs = submissionRepo.getAll().filter((s) => s.assignmentId === a.id);
      const evaluated = subs.filter((s) => s.status === 'Evaluated' && s.marks !== null);
      return {
        id: a.id,
        title: a.title,
        assigned: a.assignedTo.length,
        submitted: subs.length,
        evaluated: evaluated.length,
        avgPercent: Math.round(average(evaluated.map((s) => ((s.marks ?? 0) / a.maxMarks) * 100)) * 10) / 10,
      };
    });
  }

  /** CSV rows for selected / rejected candidate reports. */
  selectionRows(filter: 'Selected' | 'Rejected' | 'All'): (string | number)[][] {
    return applicationRepo
      .getAll()
      .filter((a) => (filter === 'All' ? a.status === 'Selected' || a.status === 'Rejected' : a.status === filter))
      .map((a) => {
        const s = studentRepo.getById(a.studentId);
        const role = jobRoleRepo.getById(a.jobRoleId);
        return [
          s?.profile.fullName ?? '',
          s?.profile.registrationNumber ?? '',
          s?.profile.department ?? '',
          companyRepo.getById(a.companyId)?.name ?? '',
          role?.title ?? '',
          role?.packageLpa ?? 0,
          a.status,
          a.interviewScore ?? '',
          formatDate(a.history[a.history.length - 1]?.at),
        ];
      });
  }

  /** CSV rows: every student with their count of eligible roles. */
  eligibilityRows(): (string | number)[][] {
    return studentRepo.getAll().map((s) => {
      const eligibleRoles = this.eligibleRolesFor(s);
      return [
        s.profile.fullName,
        s.profile.registrationNumber,
        s.profile.department,
        s.profile.cgpa ?? '',
        s.profile.activeBacklogs ?? '',
        eligibleRoles.length > 0 ? 'Eligible' : 'Not Eligible',
        eligibleRoles.map((r) => r.title).join('; '),
      ];
    });
  }
}

export const reportService = new ReportService();
