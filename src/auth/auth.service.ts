
import { ADMIN_ACCOUNT } from '@/core/constants';

import {
  adminProfileStore,
  sessionStore,
  studentRepo,
} from '@/core/repositories';

import { notificationService } from '@/notifications/notification.service';
import { emptyProfile } from '@/student/student.service';

import type {
  AdminProfile,
  Department,
  NotificationPrefs,
  Role,
  Session,
  Student,
} from '@/models/types';

import { apiRequest } from '@/api/api';

export interface RegisterInput {
  fullName: string;
  registrationNumber: string;
  email: string;
  phone: string;
  department: Department;
  graduationYear: number;
  password: string;
}

interface AuthResponse {
  token: string;
  tokenType: string;
  userId: number;
  fullName: string;
  email: string;
  role: Role;
  registrationNumber: string | null;
  phone: string | null;
  department: string | null;
  graduationYear: number | null;
}

const DEFAULT_PREFS: NotificationPrefs = {
  email: true,
  inApp: true,
  deadlines: true,
  results: true,
};

export function defaultAdminProfile(): AdminProfile {
  return {
    name: ADMIN_ACCOUNT.name,
    email: ADMIN_ACCOUNT.email,
    phone: ADMIN_ACCOUNT.phone,
    designation: ADMIN_ACCOUNT.designation,
    prefs: { ...DEFAULT_PREFS },
  };
}

export class AuthService {

  getSession(): Session | null {
    return sessionStore.get();
  }

  getAdminProfile(): AdminProfile {
    return adminProfileStore.get() ?? defaultAdminProfile();
  }

  updateAdminProfile(profile: AdminProfile): void {
    adminProfileStore.set(profile);

    const session = sessionStore.get();

    if (session?.role === 'admin') {
      sessionStore.set({
        ...session,
        name: profile.name,
      });
    }
  }

  // Convert backend response into frontend session.
  private createSession(data: AuthResponse): Session {

    const session: Session = {
      role: data.role,
      userId: String(data.userId),
      name: data.fullName,
      email: data.email,
      token: data.token,
    };

    sessionStore.set(session);

    return session;
  }

  // Keep a minimal student record locally so existing
  // student dashboard components can still display data.
  private syncStudent(data: AuthResponse): void {

    if (data.role !== 'student') return;

    const existing = studentRepo.getAll().find(
      student =>
        student.email.toLowerCase() === data.email.toLowerCase()
    );

    const profile = {
      ...(existing?.profile ?? emptyProfile()),

      fullName: data.fullName,
      collegeEmail: data.email,
      registrationNumber: data.registrationNumber ?? '',
      phone: data.phone ?? '',
      department: (data.department ?? '') as Department | '',
      graduationYear: data.graduationYear,
    };

    const student: Student = {
      id: String(data.userId),
      email: data.email,
      password: '',
      active: true,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      profile,
      resume: existing?.resume ?? null,
      prefs: existing?.prefs ?? { ...DEFAULT_PREFS },
    };

    // Remove any old mock record with the same email.
    studentRepo.saveAll(
      studentRepo.getAll().filter(
        item =>
          item.email.toLowerCase() !== data.email.toLowerCase()
      )
    );

    studentRepo.upsert(student);
  }

  // LOGIN THROUGH SPRING BOOT
  async login(
    email: string,
    password: string,
    role: Role
  ): Promise<Session> {

    const data = await apiRequest<AuthResponse>(
      '/api/auth/login',
      {
        method: 'POST',
        auth: false,
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      }
    );

    if (data.role !== role) {
      throw new Error(
        `This account is not registered as ${role}.`
      );
    }

    const session = this.createSession(data);

    this.syncStudent(data);

    return session;
  }

  // REGISTER THROUGH SPRING BOOT
  async register(input: RegisterInput): Promise<Session> {

    const data = await apiRequest<AuthResponse>(
      '/api/auth/register',
      {
        method: 'POST',
        auth: false,
        body: JSON.stringify({
          fullName: input.fullName.trim(),
          email: input.email.trim().toLowerCase(),
          registrationNumber:
            input.registrationNumber.trim().toUpperCase(),
          phone: input.phone.trim(),
          department: input.department,
          graduationYear: input.graduationYear,
          password: input.password,
        }),
      }
    );

    if (data.role !== 'student') {
      throw new Error(
        'Student registration returned an unexpected role.'
      );
    }

    const session = this.createSession(data);

    this.syncStudent(data);

    notificationService.push({
      type: 'system',
      title: 'Welcome to the Campus Placement Portal',
      message:
        'Complete your placement profile and upload your resume to unlock company eligibility.',
      audience: session.userId,
    });

    notificationService.push({
      type: 'system',
      title: 'New student registration',
      message:
        `${data.fullName} (${data.registrationNumber}) registered from ${data.department}.`,
      audience: 'admin',
    });

    return session;
  }

  logout(): void {
    sessionStore.set(null);
  }

  // Password-reset functionality remains a frontend demo.
  requestPasswordReset(email: string): boolean {
    const normalized = email.trim().toLowerCase();

    return (
      normalized === ADMIN_ACCOUNT.email ||
      studentRepo.getAll().some(
        student =>
          student.email.toLowerCase() === normalized
      )
    );
  }
}

export const authService = new AuthService();
