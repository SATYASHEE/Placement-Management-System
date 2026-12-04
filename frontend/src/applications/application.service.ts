import { applicationRepo, companyRepo, jobRoleRepo, studentRepo } from '@/core/repositories';
import { uid } from '@/core/utils';
import { eligibilityService } from '@/eligibility/eligibility.service';
import { notificationService } from '@/notifications/notification.service';
import type { Application, ApplicationStatus, NotificationType } from '@/models/types';

export const STATUS_NOTES: Record<ApplicationStatus, string> = {
  Applied: 'Application submitted',
  'Resume Shortlisted': 'Resume shortlisted by the company',
  'Assignment Pending': 'Assignment issued – submission pending',
  'Assignment Submitted': 'Assignment submitted by student',
  'Test Scheduled': 'Online test scheduled',
  'Test Completed': 'Online test completed',
  'Interview Scheduled': 'Interview scheduled',
  Selected: 'Selected for the role – congratulations!',
  Rejected: 'Application not selected for this round',
};

const TYPE_FOR_STATUS: Partial<Record<ApplicationStatus, NotificationType>> = {
  'Resume Shortlisted': 'company',
  'Assignment Pending': 'assignment',
  'Test Scheduled': 'test',
  'Test Completed': 'result',
  'Interview Scheduled': 'interview',
  Selected: 'selection',
  Rejected: 'result',
};

const HOUR_MS = 3_600_000;

export class ApplicationService {
  getById(id: string): Application | undefined {
    return applicationRepo.getById(id);
  }

  forStudent(studentId: string): Application[] {
    return applicationRepo
      .getAll()
      .filter((a) => a.studentId === studentId)
      .sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
  }

  forRole(roleId: string): Application[] {
    return applicationRepo.getAll().filter((a) => a.jobRoleId === roleId);
  }

  find(studentId: string, roleId: string): Application | undefined {
    return applicationRepo.getAll().find((a) => a.studentId === studentId && a.jobRoleId === roleId);
  }

  hasApplied(studentId: string, roleId: string): boolean {
    return this.find(studentId, roleId) !== undefined;
  }

  /** Applies a student to a job role after validating deadline, duplicates and eligibility. */
  apply(studentId: string, roleId: string): Application {
    const student = studentRepo.getById(studentId);
    const role = jobRoleRepo.getById(roleId);
    if (!student) throw new Error('Student not found.');
    if (!role || !role.active) throw new Error('This job role is no longer available.');
    if (new Date(role.deadline).getTime() < Date.now()) throw new Error('The application deadline has passed.');
    if (this.hasApplied(studentId, roleId)) throw new Error('You have already applied for this role.');

    const result = eligibilityService.evaluateRole(student, role);
    if (!result.eligible) {
      throw new Error(`You are not eligible for this role. ${result.reasons[0] ?? ''}`.trim());
    }

    const now = new Date().toISOString();
    const companyName = companyRepo.getById(role.companyId)?.name ?? 'the company';
    const app: Application = {
      id: uid('app'),
      studentId,
      jobRoleId: roleId,
      companyId: role.companyId,
      appliedAt: now,
      status: 'Applied',
      history: [{ status: 'Applied', at: now, note: STATUS_NOTES.Applied }],
      interviewScore: null,
      remarks: '',
    };
    applicationRepo.upsert(app);

    notificationService.push({
      type: 'company',
      title: 'Application submitted',
      message: `You applied for ${role.title} at ${companyName}.`,
      audience: studentId,
    });
    notificationService.push({
      type: 'company',
      title: 'New application received',
      message: `${student.profile.fullName} applied for ${role.title} (${companyName}).`,
      audience: 'admin',
    });
    return app;
  }

  /** Admin: moves an application to a new pipeline stage and notifies the student. */
  updateStatus(appId: string, status: ApplicationStatus, note?: string): Application {
    const app = applicationRepo.getById(appId);
    if (!app) throw new Error('Application not found.');
    const text = note?.trim() || STATUS_NOTES[status];
    const now = new Date().toISOString();
    const next: Application = {
      ...app,
      status,
      history: [...app.history, { status, at: now, note: text }],
    };
    applicationRepo.upsert(next);

    const role = jobRoleRepo.getById(app.jobRoleId);
    notificationService.push({
      type: TYPE_FOR_STATUS[status] ?? 'company',
      title: `Application update: ${status}`,
      message: `${role?.title ?? 'Job role'} at ${companyRepo.getById(app.companyId)?.name ?? 'company'} – ${text}.`,
      audience: app.studentId,
    });
    return next;
  }

  setInterview(appId: string, score: number, remarks: string): Application {
    const app = applicationRepo.getById(appId);
    if (!app) throw new Error('Application not found.');
    return applicationRepo.upsert({ ...app, interviewScore: score, remarks });
  }

  /** Called when a student submits an assignment: pending applications advance automatically. */
  markAssignmentSubmitted(studentId: string): void {
    applicationRepo
      .getAll()
      .filter((a) => a.studentId === studentId && a.status === 'Assignment Pending')
      .forEach((a) => this.updateStatus(a.id, 'Assignment Submitted', 'Assignment submitted by student'));
  }

  /** Helper used by seed/reporting: the hour offset for generated history events. */
  static historyStepMs(): number {
    return 6 * HOUR_MS;
  }
}

export const applicationService = new ApplicationService();
