import { studentRepo } from '@/core/repositories';
import { MAX_RESUME_BYTES, RESUME_EXTENSIONS } from '@/core/constants';
import { readFileAsDataUrl } from '@/core/utils';
import type { NotificationPrefs, ResumeFile, Student, StudentProfile } from '@/models/types';

export function emptyProfile(): StudentProfile {
  return {
    fullName: '',
    registrationNumber: '',
    collegeEmail: '',
    phone: '',
    department: '',
    graduationYear: null,
    dateOfBirth: '',
    gender: '',
    tenthPercentage: null,
    twelfthPercentage: null,
    diplomaPercentage: null,
    cgpa: null,
    activeBacklogs: null,
    totalBacklogs: null,
    technicalSkills: [],
    programmingLanguages: [],
    projects: [],
    certifications: [],
    internships: [],
    address: '',
  };
}

export interface ProfileCompletion {
  percent: number;
  complete: boolean;
  missing: string[];
  completedCount: number;
  totalCount: number;
}

/** Required profile items. Diploma, certifications, internships and address are optional. */
const REQUIRED_CHECKS: { label: string; done: (p: StudentProfile) => boolean }[] = [
  { label: 'Full name', done: (p) => !!p.fullName.trim() },
  { label: 'Registration number', done: (p) => !!p.registrationNumber.trim() },
  { label: 'College email', done: (p) => !!p.collegeEmail.trim() },
  { label: 'Phone number', done: (p) => !!p.phone.trim() },
  { label: 'Department', done: (p) => !!p.department },
  { label: 'Graduation year', done: (p) => p.graduationYear !== null },
  { label: 'Date of birth', done: (p) => !!p.dateOfBirth },
  { label: 'Gender', done: (p) => !!p.gender },
  { label: '10th percentage', done: (p) => p.tenthPercentage !== null },
  { label: '12th percentage', done: (p) => p.twelfthPercentage !== null },
  { label: 'CGPA', done: (p) => p.cgpa !== null },
  { label: 'Active backlogs', done: (p) => p.activeBacklogs !== null },
  { label: 'Total backlogs', done: (p) => p.totalBacklogs !== null },
  { label: 'Technical skills', done: (p) => p.technicalSkills.length > 0 },
  { label: 'Programming languages', done: (p) => p.programmingLanguages.length > 0 },
  { label: 'Projects', done: (p) => p.projects.length > 0 },
];

export function calculateProfileCompletion(profile: StudentProfile, resume: ResumeFile | null): ProfileCompletion {
  const checks = [
    ...REQUIRED_CHECKS.map((c) => ({ label: c.label, done: c.done(profile) })),
    { label: 'Resume uploaded', done: resume !== null },
  ];
  const missing = checks.filter((c) => !c.done).map((c) => c.label);
  const completedCount = checks.length - missing.length;
  return {
    percent: Math.round((completedCount / checks.length) * 100),
    complete: missing.length === 0,
    missing,
    completedCount,
    totalCount: checks.length,
  };
}

export class StudentService {
  list(): Student[] {
    return studentRepo.getAll();
  }

  getById(id: string): Student | undefined {
    return studentRepo.getById(id);
  }

  require(id: string): Student {
    const student = studentRepo.getById(id);
    if (!student) throw new Error('Student record not found.');
    return student;
  }

  updateProfile(id: string, profile: StudentProfile): Student {
    const student = this.require(id);
    return studentRepo.upsert({ ...student, profile });
  }

  /** Validates and stores an uploaded PDF / DOC / DOCX resume (as a data URL). */
  async saveResume(id: string, file: File): Promise<Student> {
    const student = this.require(id);
    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!RESUME_EXTENSIONS.includes(ext)) throw new Error('Only PDF, DOC or DOCX files are accepted.');
    if (file.size > MAX_RESUME_BYTES) throw new Error('Resume must be 2 MB or smaller.');
    const dataUrl = await readFileAsDataUrl(file);
    const resume: ResumeFile = {
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      size: file.size,
      uploadedAt: new Date().toISOString(),
      dataUrl,
    };
    return studentRepo.upsert({ ...student, resume });
  }

  removeResume(id: string): Student {
    const student = this.require(id);
    return studentRepo.upsert({ ...student, resume: null });
  }

  updatePrefs(id: string, prefs: NotificationPrefs): Student {
    const student = this.require(id);
    return studentRepo.upsert({ ...student, prefs });
  }

  setActive(id: string, active: boolean): Student {
    const student = this.require(id);
    return studentRepo.upsert({ ...student, active });
  }

  changePassword(id: string, current: string, next: string): void {
    const student = this.require(id);
    if (student.password !== current) throw new Error('Current password is incorrect.');
    studentRepo.upsert({ ...student, password: next });
  }
}

export const studentService = new StudentService();
