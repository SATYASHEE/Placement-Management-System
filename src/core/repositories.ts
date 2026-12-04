import { Repository, ValueStore } from '@/core/store';
import { KEYS } from '@/core/constants';
import type {
  AdminProfile,
  AppNotification,
  Application,
  Assignment,
  Company,
  JobRole,
  OnlineTest,
  PlacementDrive,
  Session,
  Student,
  Submission,
  TestAttempt,
} from '@/models/types';

/**
 * Single place where all persistent collections are declared.
 * Services import from here, which keeps the dependency graph acyclic.
 */
export const studentRepo = new Repository<Student>(KEYS.students);
export const companyRepo = new Repository<Company>(KEYS.companies);
export const jobRoleRepo = new Repository<JobRole>(KEYS.jobRoles);
export const applicationRepo = new Repository<Application>(KEYS.applications);
export const driveRepo = new Repository<PlacementDrive>(KEYS.drives);
export const assignmentRepo = new Repository<Assignment>(KEYS.assignments);
export const submissionRepo = new Repository<Submission>(KEYS.submissions);
export const testRepo = new Repository<OnlineTest>(KEYS.tests);
export const attemptRepo = new Repository<TestAttempt>(KEYS.attempts);
export const notificationRepo = new Repository<AppNotification>(KEYS.notifications);

export const sessionStore = new ValueStore<Session>(KEYS.session, null);
export const adminProfileStore = new ValueStore<AdminProfile>(KEYS.adminProfile, null);
