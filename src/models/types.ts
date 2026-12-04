// Domain models for the Campus Placement Portal.
// These mirror the entities that will later map to Java Spring Boot DTOs / MySQL tables.

export const ROLES = ['admin', 'student'] as const;
export type Role = (typeof ROLES)[number];

export const DEPARTMENTS = ['CSE', 'IT', 'AIML', 'ECE', 'EEE', 'MECH', 'CIVIL'] as const;
export type Department = (typeof DEPARTMENTS)[number];

export const DEPARTMENT_NAMES: Record<Department, string> = {
  CSE: 'Computer Science & Engineering',
  IT: 'Information Technology',
  AIML: 'AI & Machine Learning',
  ECE: 'Electronics & Communication',
  EEE: 'Electrical & Electronics',
  MECH: 'Mechanical Engineering',
  CIVIL: 'Civil Engineering',
};

export const GENDERS = ['Male', 'Female', 'Other'] as const;
export type Gender = (typeof GENDERS)[number];

export const APPLICATION_STATUSES = [
  'Applied',
  'Resume Shortlisted',
  'Assignment Pending',
  'Assignment Submitted',
  'Test Scheduled',
  'Test Completed',
  'Interview Scheduled',
  'Selected',
  'Rejected',
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const ROUND_TYPES = ['Aptitude', 'Technical', 'Coding', 'HR', 'Group Discussion', 'Interview'] as const;
export type RoundType = (typeof ROUND_TYPES)[number];

export const TEST_CATEGORIES = ['Technical', 'Aptitude', 'Coding'] as const;
export type TestCategory = (typeof TEST_CATEGORIES)[number];

export const NOTIFICATION_TYPES = [
  'company',
  'drive',
  'eligibility',
  'assignment',
  'deadline',
  'test',
  'result',
  'interview',
  'selection',
  'system',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/* ---------- Students ---------- */

export interface StudentProfile {
  fullName: string;
  registrationNumber: string;
  collegeEmail: string;
  phone: string;
  department: Department | '';
  graduationYear: number | null;
  dateOfBirth: string;
  gender: Gender | '';
  tenthPercentage: number | null;
  twelfthPercentage: number | null;
  diplomaPercentage: number | null;
  cgpa: number | null;
  activeBacklogs: number | null;
  totalBacklogs: number | null;
  technicalSkills: string[];
  programmingLanguages: string[];
  projects: string[];
  certifications: string[];
  internships: string[];
  address: string;
}

export interface ResumeFile {
  fileName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  /** Base64 data URL of the uploaded file. Empty for seeded sample resumes. */
  dataUrl: string;
}

export interface NotificationPrefs {
  email: boolean;
  inApp: boolean;
  deadlines: boolean;
  results: boolean;
}

export interface Student {
  id: string;
  email: string;
  password: string; // mock only – hashed on the backend later
  active: boolean;
  createdAt: string;
  profile: StudentProfile;
  resume: ResumeFile | null;
  prefs: NotificationPrefs;
}

export interface AdminProfile {
  name: string;
  email: string;
  phone: string;
  designation: string;
  prefs: NotificationPrefs;
}

/* ---------- Companies & roles ---------- */

export interface Company {
  id: string;
  name: string;
  logoText: string;
  logoColor: string;
  industry: string;
  website: string;
  location: string;
  hrEmail: string;
  description: string;
  active: boolean;
  createdAt: string;
}

export interface EligibilityCriteria {
  minCgpa: number;
  minTenth: number;
  minTwelfth: number;
  minDiploma: number | null;
  maxActiveBacklogs: number;
  maxTotalBacklogs: number | null;
  allowedDepartments: Department[];
  graduationYears: number[];
}

export interface JobRole {
  id: string;
  companyId: string;
  title: string;
  description: string;
  requiredSkills: string[];
  location: string;
  packageLpa: number;
  openings: number;
  deadline: string;
  selectionProcess: string[];
  criteria: EligibilityCriteria;
  active: boolean;
  createdAt: string;
}

/* ---------- Applications & drives ---------- */

export interface StatusEvent {
  status: ApplicationStatus;
  at: string;
  note: string;
}

export interface Application {
  id: string;
  studentId: string;
  jobRoleId: string;
  companyId: string;
  appliedAt: string;
  status: ApplicationStatus;
  history: StatusEvent[];
  interviewScore: number | null;
  remarks: string;
}

export interface DriveRound {
  id: string;
  name: string;
  type: RoundType;
  date: string;
  status: 'Pending' | 'Completed';
}

export interface PlacementDrive {
  id: string;
  companyId: string;
  jobRoleId: string;
  driveDate: string;
  venue: string;
  status: 'Upcoming' | 'Ongoing' | 'Completed';
  rounds: DriveRound[];
  createdAt: string;
}

/* ---------- Assignments ---------- */

export interface AssignmentAttachment {
  name: string;
  size: string;
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  instructions: string[];
  attachments: AssignmentAttachment[];
  dueDate: string;
  maxMarks: number;
  targetLabel: string;
  assignedTo: string[];
  companyId: string | null;
  createdAt: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  fileName: string;
  fileSize: number;
  submittedAt: string;
  status: 'Submitted' | 'Evaluated';
  marks: number | null;
  feedback: string;
}

/* ---------- Online tests ---------- */

export interface TestQuestion {
  id: string;
  text: string;
  options: string[];
  answerIndex: number;
  marks: number;
}

export interface OnlineTest {
  id: string;
  title: string;
  companyId: string | null;
  companyName: string;
  category: TestCategory;
  durationMin: number;
  totalMarks: number;
  passingMarks: number;
  startAt: string;
  endAt: string;
  questions: TestQuestion[];
  createdAt: string;
}

export interface TestAttempt {
  id: string;
  testId: string;
  studentId: string;
  answers: Record<string, number>;
  score: number;
  totalMarks: number;
  percentage: number;
  passed: boolean;
  timeTakenSec: number;
  autoSubmitted: boolean;
  submittedAt: string;
}

/* ---------- Notifications & session ---------- */

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string;
  /** 'admin' | 'all' (every student) | a studentId */
  audience: string;
  readBy: string[];
}


export interface Session {
  role: Role;
  userId: string;
  name: string;
  email: string;
  token?: string;
}

