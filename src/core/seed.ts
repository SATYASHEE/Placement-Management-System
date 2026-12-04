import { KEYS, SEED_VERSION, DEMO_STUDENT } from '@/core/constants';
import {
  adminProfileStore,
  applicationRepo,
  assignmentRepo,
  attemptRepo,
  companyRepo,
  driveRepo,
  jobRoleRepo,
  notificationRepo,
  sessionStore,
  studentRepo,
  submissionRepo,
  testRepo,
} from '@/core/repositories';
import { GENDERS } from '@/models/types';
import type {
  Application,
  ApplicationStatus,
  AppNotification,
  Assignment,
  Company,
  Department,
  EligibilityCriteria,
  JobRole,
  OnlineTest,
  PlacementDrive,
  StatusEvent,
  Student,
  StudentProfile,
  Submission,
  TestAttempt,
  TestCategory,
} from '@/models/types';
import { eligibilityService } from '@/eligibility/eligibility.service';
import { buildQuestions, computeScore } from '@/tests/question-bank';

/* ---------- Deterministic random helpers (mulberry32) ---------- */

function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = 86_400_000;
const HOUR = 3_600_000;

const FIRST_NAMES = ['Aarav', 'Diya', 'Rohan', 'Ananya', 'Vikram', 'Ishita', 'Karthik', 'Meera', 'Arjun', 'Kavya', 'Siddharth', 'Nisha', 'Harsh', 'Pooja', 'Aditya', 'Sneha', 'Manish', 'Riya', 'Suresh', 'Lakshmi', 'Rahul', 'Tanvi', 'Varun', 'Divya', 'Nikhil', 'Shreya', 'Gautam', 'Anjali', 'Sanjay', 'Preethi', 'Dev', 'Hema', 'Yash', 'Sowmya', 'Pranav', 'Keerthi', 'Ravi', 'Bhavya', 'Akash', 'Swathi', 'Mohit', 'Janani'];
const LAST_NAMES = ['Sharma', 'Reddy', 'Iyer', 'Nair', 'Patel', 'Verma', 'Kumar', 'Menon', 'Gupta', 'Rao', 'Singh', 'Pillai', 'Joshi', 'Bose', 'Mishra', 'Krishnan', 'Das', 'Chatterjee', 'Shetty', 'Agarwal'];
const DEPT_POOL: Department[] = ['CSE', 'CSE', 'IT', 'AIML', 'ECE', 'EEE', 'MECH', 'CIVIL', 'CSE', 'IT'];
const SKILLS = ['Data Structures', 'Algorithms', 'DBMS', 'Operating Systems', 'Computer Networks', 'Object-Oriented Design', 'Web Development', 'Cloud (AWS)', 'Machine Learning', 'Problem Solving', 'REST APIs', 'Git & GitHub'];
const LANGUAGES = ['C', 'C++', 'Java', 'Python', 'JavaScript', 'SQL', 'Go', 'Kotlin', 'C#', 'TypeScript'];
const PROJECTS = ['Library Management System – Java & MySQL (2025)', 'Smart Attendance using Face Recognition – Python, OpenCV (2025)', 'E-commerce Web App – React & Node.js (2024)', 'Air Quality Monitoring IoT Kit – Arduino (2024)', 'Resume Parser using NLP – Python, spaCy (2025)', 'Hostel Mess Management – Angular & Spring Boot (2025)'];
const CERTS = ['AWS Cloud Practitioner (2025)', 'Oracle Java SE 17 Developer (2024)', 'Google Data Analytics (2025)', 'NPTEL – Data Structures (2024)', 'Microsoft Azure Fundamentals (2025)'];
const INTERNSHIPS = ['Software Engineering Intern, CodeCraft Labs (Jun–Jul 2025)', 'Data Analyst Intern, Insightly Analytics (Dec 2025)', 'Web Developer Intern, PixelForge (May–Jul 2024)'];
const AREAS = ['Anna Nagar', 'T. Nagar', 'Velachery', 'Adyar', 'Tambaram', 'Porur'];
const CITIES = ['Chennai', 'Coimbatore', 'Madurai', 'Trichy'];

/** Pipeline order used to generate realistic application histories. */
const PATH: ApplicationStatus[] = [
  'Applied',
  'Resume Shortlisted',
  'Assignment Pending',
  'Assignment Submitted',
  'Test Scheduled',
  'Test Completed',
  'Interview Scheduled',
  'Selected',
];

const STATUS_WEIGHTS: [ApplicationStatus, number][] = [
  ['Applied', 18],
  ['Resume Shortlisted', 12],
  ['Assignment Pending', 8],
  ['Assignment Submitted', 8],
  ['Test Scheduled', 6],
  ['Test Completed', 8],
  ['Interview Scheduled', 8],
  ['Selected', 12],
  ['Rejected', 20],
];

const NOTES: Partial<Record<ApplicationStatus, string>> = {
  Applied: 'Application submitted',
  'Resume Shortlisted': 'Resume shortlisted by the company',
  'Assignment Pending': 'Assignment issued – submission pending',
  'Assignment Submitted': 'Assignment submitted by student',
  'Test Scheduled': 'Online test scheduled',
  'Test Completed': 'Online test completed',
  'Interview Scheduled': 'Interview scheduled',
  Selected: 'Selected for the role – congratulations!',
  Rejected: 'Not selected in this round',
};

/* ---------- Seed data builder ---------- */

export function seedAll(): void {
  const now = Date.now();
  const at = (days: number) => new Date(now + days * DAY).toISOString();
  const rand = rng(2026);
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
  const randInt = (min: number, max: number) => Math.floor(min + rand() * (max - min + 1));
  const randRange = (min: number, max: number) => Number((min + rand() * (max - min)).toFixed(1));
  const chance = (p: number) => rand() < p;
  const pad = (n: number) => String(n).padStart(2, '0');
  const pickSome = <T>(arr: readonly T[], min: number, max: number): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, randInt(min, max));
  };

  /* Companies */
  const company = (
    id: string,
    name: string,
    logoText: string,
    logoColor: string,
    industry: string,
    location: string,
    description: string,
  ): Company => ({
    id,
    name,
    logoText,
    logoColor,
    industry,
    website: `https://www.${name.toLowerCase()}.com`,
    location,
    hrEmail: `campus@${name.toLowerCase()}.com`,
    description,
    active: true,
    createdAt: at(-60),
  });

  const companies: Company[] = [
    company('co-tcs', 'TCS', 'TCS', '#1d4ed8', 'IT Services & Consulting', 'Mumbai, Maharashtra', 'Global IT services, consulting and business solutions leader with digital and cloud practices.'),
    company('co-inf', 'Infosys', 'IN', '#0369a1', 'IT Consulting & Digital Services', 'Bengaluru, Karnataka', 'Next-generation digital services and consulting firm helping enterprises navigate AI and cloud.'),
    company('co-wip', 'Wipro', 'WP', '#7c3aed', 'IT Services & Engineering', 'Bengaluru, Karnataka', 'Technology services and engineering company focused on digital transformation.'),
    company('co-acc', 'Accenture', 'AC', '#a100ff', 'Professional Services', 'Bengaluru, Karnataka', 'Global professional services company with leading capabilities in digital, cloud and security.'),
    company('co-cap', 'Capgemini', 'CG', '#0f766e', 'Consulting & Technology', 'Pune, Maharashtra', 'Partner for business transformation with strong cloud, data and engineering teams.'),
    company('co-cog', 'Cognizant', 'CT', '#1e3a8a', 'IT Services & Consulting', 'Chennai, Tamil Nadu', 'Professional services firm accelerating client modernisation with technology and AI.'),
    company('co-del', 'Deloitte', 'DL', '#047857', 'Audit, Consulting & Analytics', 'Hyderabad, Telangana', 'Professional services network delivering audit, consulting, technology and analytics.'),
  ];

  /* Eligibility criteria & roles */
  const criteria = (
    minCgpa: number,
    minTenth: number,
    minTwelfth: number,
    depts: Department[],
    years: number[],
    opts: { maxActive?: number; maxTotal?: number | null; diploma?: number | null } = {},
  ): EligibilityCriteria => ({
    minCgpa,
    minTenth,
    minTwelfth,
    minDiploma: opts.diploma ?? null,
    maxActiveBacklogs: opts.maxActive ?? 0,
    maxTotalBacklogs: opts.maxTotal ?? null,
    allowedDepartments: depts,
    graduationYears: years,
  });

  const role = (
    id: string,
    companyId: string,
    title: string,
    description: string,
    requiredSkills: string[],
    location: string,
    packageLpa: number,
    openings: number,
    deadlineDays: number,
    selectionProcess: string[],
    c: EligibilityCriteria,
  ): JobRole => ({
    id,
    companyId,
    title,
    description,
    requiredSkills,
    location,
    packageLpa,
    openings,
    deadline: at(deadlineDays),
    selectionProcess,
    criteria: c,
    active: true,
    createdAt: at(-45),
  });

  const ALL_BRANCHES: Department[] = ['CSE', 'IT', 'AIML', 'ECE', 'EEE', 'MECH', 'CIVIL'];
  const BATCH = [2026, 2027];

  const roles: JobRole[] = [
    role('role-tcs-ninja', 'co-tcs', 'Ninja Software Engineer', 'Join TCS as a Ninja engineer and build enterprise applications for global clients.', ['Java', 'Python', 'SQL', 'Problem Solving'], 'Chennai / Bengaluru', 3.6, 150, 12, ['Online Aptitude', 'Technical Interview', 'HR Interview'], criteria(6, 60, 60, ['CSE', 'IT', 'AIML', 'ECE', 'EEE'], BATCH, { maxTotal: 2 })),
    role('role-tcs-digital', 'co-tcs', 'Digital Specialist Engineer', 'Work on cloud-native and full-stack projects for digital transformation programmes.', ['Data Structures', 'Cloud (AWS)', 'React', 'Spring Boot'], 'Hyderabad / Pune', 7, 40, 18, ['Coding Test', 'Technical Interview', 'HR Interview'], criteria(7, 60, 60, ['CSE', 'IT', 'AIML'], BATCH)),
    role('role-inf-se', 'co-inf', 'Systems Engineer', 'Software development and testing across Infosys delivery centres.', ['Programming Fundamentals', 'DBMS', 'Communication'], 'Mysuru / Pune / Bengaluru', 3.6, 200, 9, ['InfyTQ Assessment', 'Technical Interview', 'HR Interview'], criteria(6, 60, 60, ALL_BRANCHES, BATCH)),
    role('role-inf-pp', 'co-inf', 'Power Programmer', 'Advanced coding role for competitive programmers building high-scale systems.', ['DSA', 'Java / Python', 'System Design'], 'Bengaluru', 6.5, 60, 15, ['Coding Round', 'Advanced Technical', 'HR Interview'], criteria(7.5, 65, 65, ['CSE', 'IT', 'AIML'], [2026])),
    role('role-wip-pe', 'co-wip', 'Project Engineer', 'Deliver client projects across application development and support.', ['Java', 'SQL', 'Teamwork'], 'Bengaluru / Hyderabad', 3.5, 120, 6, ['Online Test', 'Technical Interview', 'HR Interview'], criteria(6.5, 60, 60, ['CSE', 'IT', 'ECE', 'EEE'], BATCH, { maxTotal: 1 })),
    role('role-wip-turbo', 'co-wip', 'Turbo Engineer', 'Fast-track engineering role focused on high-performance product teams.', ['DSA', 'C++', 'System Design'], 'Bengaluru', 6, 30, -3, ['Coding Test', 'Interview'], criteria(7, 65, 65, ['CSE', 'IT', 'AIML'], [2026])),
    role('role-acc-ase', 'co-acc', 'Associate Software Engineer', 'Entry-level engineering role across Accenture technology projects.', ['Java / .NET', 'SQL', 'Cloud basics'], 'Bengaluru / Chennai / Kolkata', 4.5, 180, 20, ['Cognitive Assessment', 'Coding Test', 'Technical Interview', 'HR Interview'], criteria(6, 50, 50, ALL_BRANCHES, BATCH)),
    role('role-cap-analyst', 'co-cap', 'Cloud & Data Analyst', 'Analyse enterprise data and build cloud data pipelines for global clients.', ['SQL', 'Python', 'Cloud (Azure)'], 'Pune / Mumbai', 4, 90, 14, ['Aptitude', 'Technical Round', 'HR Round'], criteria(6.5, 60, 60, ['CSE', 'IT', 'AIML', 'ECE'], BATCH, { maxTotal: 3 })),
    role('role-cog-genc', 'co-cog', 'GenC Next Engineer', 'Software engineering across product and digital engineering teams.', ['Programming', 'DBMS', 'Problem Solving'], 'Chennai / Coimbatore', 4, 250, 10, ['GenC Assessment', 'Technical Interview', 'HR Interview'], criteria(6, 60, 60, ALL_BRANCHES, BATCH)),
    role('role-cog-pro', 'co-cog', 'GenC Pro Engineer', 'Premium engineering track with advanced coding and design responsibilities.', ['DSA', 'Java / Python', 'Cloud'], 'Chennai / Bengaluru', 6.75, 70, 16, ['Coding Round', 'Technical Interview', 'HR Interview'], criteria(7, 60, 60, ['CSE', 'IT', 'AIML', 'ECE'], BATCH)),
    role('role-del-analyst', 'co-del', 'Technology Analyst', 'Technology consulting analyst working on audit tech, analytics and cloud migration.', ['SQL', 'Python', 'Data Analytics', 'Communication'], 'Hyderabad / Mumbai', 7.5, 25, 22, ['Online Assessment', 'Case Study', 'Technical Interview', 'HR Interview'], criteria(7.5, 70, 70, ['CSE', 'IT', 'AIML'], BATCH, { maxTotal: 0 })),
  ];

  /* Students */
 const makeProfile = (
  i: number,
  first: string,
  last: string,
  dept: Department,
  year: number,
  incomplete: boolean
): StudentProfile => {
  const joinYY = year === 2026 ? '22' : '23';

  return {
    fullName: `${first} ${last}`,
    registrationNumber: `GITA${joinYY}${dept}${String(i).padStart(3, '0')}`,
    collegeEmail: `${first}.${last}${i}@gita.edu.in`.toLowerCase(),
    phone: `9${randInt(100000000, 999999999)}`,
    department: dept,
    graduationYear: year,
    dateOfBirth: `${2003 + randInt(0, 2)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`,
    gender: pick(GENDERS),
    tenthPercentage: randRange(62, 96),
    twelfthPercentage: randRange(60, 95),
    diplomaPercentage: ['ECE', 'MECH', 'CIVIL', 'EEE'].includes(dept) && chance(0.5) ? randRange(70, 90) : null,
    cgpa: incomplete && chance(0.5) ? null : randRange(5.4, 9.5),
    activeBacklogs: chance(0.7) ? 0 : randInt(1, 2),
    totalBacklogs: randInt(0, 2),
    technicalSkills: pickSome(SKILLS, 3, 5),
    programmingLanguages: pickSome(LANGUAGES, 2, 4),
    projects: incomplete ? [] : pickSome(PROJECTS, 1, 2),
    certifications: pickSome(CERTS, 0, 2),
    internships: chance(0.4) ? [pick(INTERNSHIPS)] : [],
    address: `${randInt(1, 200)}, ${pick(AREAS)}, ${pick(CITIES)} - ${randInt(600001, 600119)}`,
  };
};

  const demoProfile: StudentProfile = {
  fullName: 'Aarav Sharma',
  registrationNumber: 'GITA22CSE001',
  collegeEmail: DEMO_STUDENT.email,
  phone: '9876543210',
  department: 'CSE',
  graduationYear: 2026,
  dateOfBirth: '2004-06-14',
  gender: 'Male',
  tenthPercentage: 92.4,
  twelfthPercentage: 88.6,
  diplomaPercentage: null,
  cgpa: 8.4,
  activeBacklogs: 0,
  totalBacklogs: 0,
  technicalSkills: [
    'Data Structures',
    'Object-Oriented Design',
    'DBMS',
    'Operating Systems',
    'Web Development',
  ],
  programmingLanguages: ['Java', 'Python', 'C++', 'SQL', 'JavaScript'],
  projects: [
    'Campus Resource Booking System – Spring Boot & React app for room scheduling (2025)',
    'Smart Attendance using Face Recognition – Python, OpenCV (2025)',
  ],
  certifications: [
    'AWS Cloud Practitioner (2025)',
    'Oracle Java SE 17 Developer (2024)',
  ],
  internships: [
    'Software Engineering Intern, CodeCraft Labs (Jun–Jul 2025)',
  ],
  address: '12, Lotus Residency, Anna Nagar, Chennai, Tamil Nadu - 600040',
};

  const prefs = { email: true, inApp: true, deadlines: true, results: true };
  const students: Student[] = [
    {
      id: 'stu-demo',
      email: DEMO_STUDENT.email,
      password: DEMO_STUDENT.password,
      active: true,
      createdAt: at(-120),
      profile: demoProfile,
      resume: { fileName: 'Aarav_Sharma_Resume.pdf', mimeType: 'application/pdf', size: 184320, uploadedAt: at(-10), dataUrl: '' },
      prefs,
    },
  ];

  for (let i = 1; i <= 47; i++) {
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[(i * 3) % LAST_NAMES.length];
    const dept = pick(DEPT_POOL);
    const year = i % 2 === 0 ? 2026 : 2027;
    const incomplete = chance(0.2);
    const profile = makeProfile(i, first, last, dept, year, incomplete);
    students.push({
      id: `stu-${i}`,
      email: profile.collegeEmail,
      password: 'Student@123',
      active: i !== 16 && i !== 32,
      createdAt: at(-randInt(20, 120)),
      profile,
      resume:
        profile.projects.length && chance(0.85)
          ? { fileName: `${first}_${last}_Resume.pdf`, mimeType: 'application/pdf', size: randInt(90000, 300000), uploadedAt: at(-randInt(2, 40)), dataUrl: '' }
          : null,
      prefs,
    });
  }
  // Keep totalBacklogs consistent with activeBacklogs.
  students.forEach((s) => {
    if (s.profile.activeBacklogs !== null && s.profile.totalBacklogs !== null) {
      s.profile.totalBacklogs = Math.max(s.profile.totalBacklogs, s.profile.activeBacklogs);
    }
  });

  /* Applications */
  const applications: Application[] = [];
  const buildHistory = (status: ApplicationStatus, appliedAt: string): StatusEvent[] => {
    const base = Date.parse(appliedAt);
    const path: ApplicationStatus[] = status === 'Rejected' ? ['Applied', 'Resume Shortlisted', 'Rejected'] : PATH.slice(0, PATH.indexOf(status) + 1);
    return path.map((s, idx) => ({ status: s, at: new Date(base + idx * 6 * HOUR).toISOString(), note: NOTES[s] ?? '' }));
  };
  const addApp = (studentId: string, roleId: string, status: ApplicationStatus, daysAgo: number, score: number | null, remarks: string) => {
    const r = roles.find((x) => x.id === roleId);
    if (!r) return;
    const appliedAt = at(-daysAgo);
    applications.push({
      id: `app-${applications.length + 1}`,
      studentId,
      jobRoleId: roleId,
      companyId: r.companyId,
      appliedAt,
      status,
      history: buildHistory(status, appliedAt),
      interviewScore: score,
      remarks,
    });
  };

  // Demo student pipeline (explicit for a rich walkthrough)
  addApp('stu-demo', 'role-tcs-digital', 'Interview Scheduled', 12, null, 'Shortlisted for the technical interview on campus');
  addApp('stu-demo', 'role-inf-se', 'Assignment Pending', 6, null, '');
  addApp('stu-demo', 'role-acc-ase', 'Test Completed', 9, null, '');
  addApp('stu-demo', 'role-cog-genc', 'Applied', 1, null, '');
  addApp('stu-demo', 'role-cap-analyst', 'Resume Shortlisted', 3, null, '');
  addApp('stu-demo', 'role-wip-pe', 'Rejected', 15, 58, 'Communication score below the cut-off');

  // Random applications for the rest of the batch (only where eligible)
  let selectedBy = new Set<string>();
  students.slice(1).forEach((s) => {
    if (!s.active) return;
    roles
      .filter((r) => new Date(r.deadline).getTime() > now)
      .forEach((r) => {
        if (!eligibilityService.evaluateRole(s, r).eligible || !chance(0.3)) return;
        let status = pickWeighted(rand, STATUS_WEIGHTS);
        if (status === 'Selected') {
          if (selectedBy.has(s.id)) status = 'Interview Scheduled';
          else selectedBy.add(s.id);
        }
        const days = randInt(1, 25);
        const score = status === 'Selected' || status === 'Rejected' ? randInt(55, 95) : null;
        addApp(s.id, r.id, status, days, score, '');
      });
  });
  selectedBy = new Set();

  /* Placement drives */
  const drives: PlacementDrive[] = [
    {
      id: 'drv-1',
      companyId: 'co-tcs',
      jobRoleId: 'role-tcs-digital',
      driveDate: at(3),
      venue: 'Main Auditorium, Block A',
      status: 'Upcoming',
      rounds: [
        { id: 'rnd-1a', name: 'Coding Test', type: 'Coding', date: at(3), status: 'Pending' },
        { id: 'rnd-1b', name: 'Technical Interview', type: 'Technical', date: at(4), status: 'Pending' },
        { id: 'rnd-1c', name: 'HR Interview', type: 'HR', date: at(5), status: 'Pending' },
      ],
      createdAt: at(-7),
    },
    {
      id: 'drv-2',
      companyId: 'co-del',
      jobRoleId: 'role-del-analyst',
      driveDate: at(8),
      venue: 'Seminar Hall 2',
      status: 'Upcoming',
      rounds: [
        { id: 'rnd-2a', name: 'Online Assessment', type: 'Aptitude', date: at(8), status: 'Pending' },
        { id: 'rnd-2b', name: 'Case Study', type: 'Group Discussion', date: at(9), status: 'Pending' },
        { id: 'rnd-2c', name: 'Technical Interview', type: 'Technical', date: at(10), status: 'Pending' },
      ],
      createdAt: at(-4),
    },
    {
      id: 'drv-3',
      companyId: 'co-inf',
      jobRoleId: 'role-inf-se',
      driveDate: at(-5),
      venue: 'Seminar Hall 1',
      status: 'Completed',
      rounds: [
        { id: 'rnd-3a', name: 'InfyTQ Assessment', type: 'Aptitude', date: at(-5), status: 'Completed' },
        { id: 'rnd-3b', name: 'Technical Interview', type: 'Technical', date: at(-5), status: 'Completed' },
        { id: 'rnd-3c', name: 'HR Interview', type: 'HR', date: at(-5), status: 'Completed' },
      ],
      createdAt: at(-20),
    },
  ];

  /* Assignments & submissions */
  const allIds = students.map((s) => s.id);
  const applicantsOf = (roleId: string) => [...new Set(applications.filter((a) => a.jobRoleId === roleId).map((a) => a.studentId))];

  const assignments: Assignment[] = [
    {
      id: 'asg-1',
      title: 'Linked List Implementation in C',
      description: 'Implement a singly linked list supporting insertion, deletion and in-place reversal, with a short note on time complexity.',
      instructions: ['Write the solution in C (C99 or later).', 'Support insert at head and tail, delete by value and reverse in place.', 'Include at least three test cases in main().', 'Submit a single .c file or a zipped project folder.'],
      attachments: [{ name: 'linked_list_brief.pdf', size: '210 KB' }, { name: 'sample_input.txt', size: '2 KB' }],
      dueDate: at(5),
      maxMarks: 20,
      targetLabel: 'All Students',
      assignedTo: allIds,
      companyId: null,
      createdAt: at(-3),
    },
    {
      id: 'asg-2',
      title: 'System Design: URL Shortener',
      description: 'Design a scalable URL shortener covering APIs, database schema, caching and capacity estimation.',
      instructions: ['Use the provided template for the design document.', 'Cover functional and non-functional requirements.', 'Include a high-level architecture diagram.'],
      attachments: [{ name: 'system_design_template.docx', size: '84 KB' }],
      dueDate: at(10),
      maxMarks: 30,
      targetLabel: 'Applicants – TCS Digital Specialist Engineer',
      assignedTo: applicantsOf('role-tcs-digital'),
      companyId: 'co-tcs',
      createdAt: at(-2),
    },
    {
      id: 'asg-3',
      title: 'Aptitude Practice Set 3',
      description: 'Quantitative aptitude and logical reasoning practice set for the placement cycle.',
      instructions: ['Attempt all 20 questions.', 'Show working for quantitative problems.'],
      attachments: [{ name: 'aptitude_set3.pdf', size: '350 KB' }],
      dueDate: at(-2),
      maxMarks: 10,
      targetLabel: 'All Students',
      assignedTo: allIds,
      companyId: null,
      createdAt: at(-9),
    },
    {
      id: 'asg-4',
      title: 'SQL Query Challenge',
      description: 'Solve analytical SQL problems on a retail sales dataset.',
      instructions: ['Use the dataset provided in the attachment.', 'Each query must be documented with its purpose.'],
      attachments: [{ name: 'sql_dataset.zip', size: '1.2 MB' }],
      dueDate: at(7),
      maxMarks: 25,
      targetLabel: 'Applicants – Accenture Associate Software Engineer',
      assignedTo: applicantsOf('role-acc-ase'),
      companyId: 'co-acc',
      createdAt: at(-1),
    },
  ];

  const submissions: Submission[] = [
    { id: 'sub-demo-1', assignmentId: 'asg-1', studentId: 'stu-demo', fileName: 'linked_list_solution.c', fileSize: 14200, submittedAt: at(-1), status: 'Evaluated', marks: 17, feedback: 'Clean implementation with good edge-case handling. Add more comments to the reverse function.' },
    { id: 'sub-demo-2', assignmentId: 'asg-2', studentId: 'stu-demo', fileName: 'url_shortener_design.pdf', fileSize: 420000, submittedAt: at(-0.5), status: 'Submitted', marks: null, feedback: '' },
    { id: 'sub-demo-3', assignmentId: 'asg-3', studentId: 'stu-demo', fileName: 'aptitude_set3_answers.pdf', fileSize: 98000, submittedAt: at(-5), status: 'Evaluated', marks: 8, feedback: 'Good accuracy on time-speed-distance. Revise ratio problems.' },
  ];
  students.slice(1).forEach((s) => {
    if (s.active && chance(0.55) && assignments[0].assignedTo.includes(s.id)) {
      const evaluated = chance(0.5);
      submissions.push({
        id: `sub-${s.id}-1`,
        assignmentId: 'asg-1',
        studentId: s.id,
        fileName: `${s.profile.registrationNumber}_linked_list.c`,
        fileSize: randInt(8000, 30000),
        submittedAt: at(-randInt(0, 3)),
        status: evaluated ? 'Evaluated' : 'Submitted',
        marks: evaluated ? randInt(8, 20) : null,
        feedback: evaluated ? 'Reviewed. Good structure; check boundary conditions.' : '',
      });
    }
  });

  /* Online tests */
  const companyName = (id: string | null) => (id ? (companies.find((c) => c.id === id)?.name ?? 'Company') : 'Multi-company / General');
  const mkTest = (
    id: string,
    title: string,
    companyId: string | null,
    category: TestCategory,
    durationMin: number,
    totalMarks: number,
    passingMarks: number,
    startAt: string,
    endAt: string,
    numQuestions: number,
  ): OnlineTest => ({
    id,
    title,
    companyId,
    companyName: companyName(companyId),
    category,
    durationMin,
    totalMarks,
    passingMarks,
    startAt,
    endAt,
    questions: buildQuestions(category, numQuestions, id, Number((totalMarks / numQuestions).toFixed(2))),
    createdAt: at(-5),
  });

  const tests: OnlineTest[] = [
    mkTest('test-1', 'TCS Digital – Technical MCQ Screening', 'co-tcs', 'Technical', 30, 20, 12, at(-0.08), at(3), 10),
    mkTest('test-2', 'Infosys – Aptitude Screening', 'co-inf', 'Aptitude', 20, 20, 10, at(1), at(4), 10),
    mkTest('test-3', 'Accenture – Coding Round 1', 'co-acc', 'Coding', 40, 20, 12, at(-6), at(-2), 10),
    mkTest('test-4', 'General Placement Aptitude Mock', null, 'Aptitude', 25, 20, 10, at(-1), at(14), 10),
  ];

  /* Attempts */
  const attempts: TestAttempt[] = [];
  const testThree = tests[2];
  const demoAnswers: Record<string, number> = {};
  testThree.questions.forEach((q, idx) => {
    demoAnswers[q.id] = idx < 8 ? q.answerIndex : (q.answerIndex + 1) % 4;
  });
  const demoScore = computeScore(testThree.questions, demoAnswers);
  attempts.push({
    id: 'att-demo-1',
    testId: testThree.id,
    studentId: 'stu-demo',
    answers: demoAnswers,
    score: demoScore.score,
    totalMarks: demoScore.total,
    percentage: Math.round((demoScore.score / demoScore.total) * 1000) / 10,
    passed: demoScore.score >= testThree.passingMarks,
    timeTakenSec: 1860,
    autoSubmitted: false,
    submittedAt: at(-2.5),
  });
  students.slice(1).forEach((s) => {
    if (!chance(0.7)) return;
    const correctRate = 0.35 + rand() * 0.6;
    const answers: Record<string, number> = {};
    testThree.questions.forEach((q) => {
      answers[q.id] = chance(correctRate) ? q.answerIndex : (q.answerIndex + 1) % 4;
    });
    const sc = computeScore(testThree.questions, answers);
    attempts.push({
      id: `att-${testThree.id}-${s.id}`,
      testId: testThree.id,
      studentId: s.id,
      answers,
      score: sc.score,
      totalMarks: sc.total,
      percentage: Math.round((sc.score / sc.total) * 1000) / 10,
      passed: sc.score >= testThree.passingMarks,
      timeTakenSec: randInt(900, 2400),
      autoSubmitted: chance(0.1),
      submittedAt: at(-randInt(3, 5)),
    });
  });

  /* Notifications */
  const notif = (
    id: string,
    type: AppNotification['type'],
    title: string,
    message: string,
    audience: string,
    daysAgo: number,
  ): AppNotification => ({ id, type, title, message, audience, createdAt: at(-daysAgo), readBy: [] });

  const notifications: AppNotification[] = [
    notif('ntf-1', 'company', 'New company registered: Deloitte', 'Deloitte (Audit, Consulting & Analytics) added with Technology Analyst role at 7.5 LPA.', 'admin', 6),
    notif('ntf-2', 'drive', 'Placement drive scheduled: TCS Digital', 'Coding test, technical and HR interviews at the Main Auditorium, Block A.', 'all', 1),
    notif('ntf-3', 'eligibility', 'Eligibility updated: GenC Pro Engineer', 'Cognizant revised the minimum CGPA to 7.0 for the GenC Pro track.', 'all', 2),
    notif('ntf-4', 'assignment', 'New assignment: Linked List Implementation in C', 'Due in 5 days · 20 marks · All Students', 'all', 3),
    notif('ntf-5', 'deadline', 'Assignment due soon: Linked List Implementation in C', 'Submission closes in 5 days. Upload your solution from the Assignments page.', 'stu-demo', 0.5),
    notif('ntf-6', 'result', 'Test result: Accenture – Coding Round 1', 'You scored 16/20 (80%) – Passed.', 'stu-demo', 2.5),
    notif('ntf-7', 'interview', 'Interview scheduled: TCS Digital', 'Technical interview round at the Main Auditorium. Check the slot in your application timeline.', 'stu-demo', 1),
    notif('ntf-8', 'eligibility', 'You are eligible for Deloitte – Technology Analyst', 'Your CGPA, backlogs and branch meet all criteria. Apply before the deadline.', 'stu-demo', 0.4),
    notif('ntf-9', 'test', 'Online test scheduled: TCS Digital – Technical MCQ Screening', 'Live now for 3 days · 30 min · 10 questions', 'stu-demo', 0.1),
    notif('ntf-10', 'selection', 'Placement drive completed: Infosys Systems Engineer', 'Results are being finalised. Selected candidates will be notified individually.', 'admin', 5),
    notif('ntf-11', 'system', 'Welcome to the Campus Placement Portal', 'Keep your profile updated to stay eligible for upcoming drives.', 'all', 15),
  ];

  /* Persist everything */
  companyRepo.saveAll(companies);
  jobRoleRepo.saveAll(roles);
  studentRepo.saveAll(students);
  applicationRepo.saveAll(applications);
  driveRepo.saveAll(drives);
  assignmentRepo.saveAll(assignments);
  submissionRepo.saveAll(submissions);
  testRepo.saveAll(tests);
  attemptRepo.saveAll(attempts);
  notificationRepo.saveAll(notifications);
  sessionStore.set(null);
  adminProfileStore.set(null);
  localStorage.setItem(KEYS.seedVersion, SEED_VERSION);
}

function pickWeighted(rand: () => number, weights: [ApplicationStatus, number][]): ApplicationStatus {
  const total = weights.reduce((sum, [, w]) => sum + w, 0);
  let r = rand() * total;
  for (const [status, w] of weights) {
    r -= w;
    if (r <= 0) return status;
  }
  return weights[0][0];
}

/** Seeds mock data on first run (or when SEED_VERSION changes). */
export function ensureSeeded(): void {
  if (localStorage.getItem(KEYS.seedVersion) !== SEED_VERSION) seedAll();
}

/** Restores the demo dataset. Used by the Settings page. */
export function resetDemoData(): void {
  seedAll();
}

export { GENDERS };
