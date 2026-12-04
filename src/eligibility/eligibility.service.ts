import type { EligibilityCriteria, JobRole, ResumeFile, Student, StudentProfile } from '@/models/types';
import { calculateProfileCompletion } from '@/student/student.service';

export interface CriterionCheck {
  key: string;
  label: string;
  required: string;
  actual: string;
  passed: boolean;
  reason: string;
}

export interface EligibilityResult {
  eligible: boolean;
  profileComplete: boolean;
  profilePercent: number;
  checks: CriterionCheck[];
  /** Human readable reasons why the student is not eligible. */
  reasons: string[];
  /** Missing profile items (profile completion gaps). */
  missing: string[];
  fulfilledPercent: number;
}

/**
 * Dynamic eligibility engine. Every result is computed from the student's profile
 * and the job role's criteria – nothing is hardcoded. The same logic will move to
 * the Spring Boot service layer later.
 */
export class EligibilityService {
  evaluate(profile: StudentProfile, resume: ResumeFile | null, c: EligibilityCriteria): EligibilityResult {
    const completion = calculateProfileCompletion(profile, resume);
    const checks: CriterionCheck[] = [];
    const add = (key: string, label: string, required: string, actual: string, passed: boolean, reason: string) =>
      checks.push({ key, label, required, actual, passed, reason: passed ? '' : reason });

    const { cgpa, tenthPercentage: tenth, twelfthPercentage: twelfth, diplomaPercentage: diploma } = profile;

    add(
      'cgpa',
      'CGPA',
      `≥ ${c.minCgpa.toFixed(1)}`,
      cgpa === null ? 'Not provided' : cgpa.toFixed(2),
      cgpa !== null && cgpa >= c.minCgpa,
      `CGPA ${cgpa === null ? 'is missing' : cgpa.toFixed(2)} is below the required ${c.minCgpa.toFixed(1)}`,
    );
    add(
      'tenth',
      '10th percentage',
      `≥ ${c.minTenth}%`,
      tenth === null ? 'Not provided' : `${tenth.toFixed(1)}%`,
      tenth !== null && tenth >= c.minTenth,
      `10th percentage ${tenth === null ? 'is missing' : `${tenth.toFixed(1)}%`} is below ${c.minTenth}%`,
    );
    add(
      'twelfth',
      '12th percentage',
      `≥ ${c.minTwelfth}%`,
      twelfth === null ? 'Not provided' : `${twelfth.toFixed(1)}%`,
      twelfth !== null && twelfth >= c.minTwelfth,
      `12th percentage ${twelfth === null ? 'is missing' : `${twelfth.toFixed(1)}%`} is below ${c.minTwelfth}%`,
    );
    if (c.minDiploma !== null) {
      add(
        'diploma',
        'Diploma percentage',
        `≥ ${c.minDiploma}%`,
        diploma === null ? 'Not provided' : `${diploma.toFixed(1)}%`,
        diploma !== null && diploma >= c.minDiploma,
        `Diploma percentage ${diploma === null ? 'is missing' : `${diploma.toFixed(1)}%`} is below ${c.minDiploma}%`,
      );
    }

    const ab = profile.activeBacklogs;
    add(
      'activeBacklogs',
      'Active backlogs',
      c.maxActiveBacklogs === 0 ? 'None' : `≤ ${c.maxActiveBacklogs}`,
      ab === null ? 'Not provided' : String(ab),
      ab !== null && ab <= c.maxActiveBacklogs,
      `${ab ?? 'Unknown'} active backlog(s) exceeds the allowed ${c.maxActiveBacklogs === 0 ? 'none' : c.maxActiveBacklogs}`,
    );

    if (c.maxTotalBacklogs !== null) {
      const tb = profile.totalBacklogs;
      add(
        'totalBacklogs',
        'Total backlogs',
        `≤ ${c.maxTotalBacklogs}`,
        tb === null ? 'Not provided' : String(tb),
        tb !== null && tb <= c.maxTotalBacklogs,
        `Total backlogs (${tb ?? 'unknown'}) exceeds the allowed ${c.maxTotalBacklogs}`,
      );
    }

    if (c.allowedDepartments.length > 0) {
      const dept = profile.department;
      add(
        'department',
        'Department / Branch',
        c.allowedDepartments.join(', '),
        dept || 'Not provided',
        dept !== '' && c.allowedDepartments.includes(dept),
        `Your branch (${dept || 'not set'}) is not in the eligible branches`,
      );
    }

    if (c.graduationYears.length > 0) {
      const gy = profile.graduationYear;
      add(
        'graduationYear',
        'Graduation year',
        c.graduationYears.join(' / '),
        gy === null ? 'Not provided' : String(gy),
        gy !== null && c.graduationYears.includes(gy),
        `Graduation year ${gy ?? 'not set'} is not part of the eligible batches`,
      );
    }

    const reasons = checks.filter((ch) => !ch.passed).map((ch) => ch.reason);
    if (!completion.complete) reasons.unshift(`Complete your profile (${completion.percent}% done) before applying`);

    const passedCount = checks.filter((ch) => ch.passed).length;
    const fulfilledPercent = checks.length ? Math.round((passedCount / checks.length) * 100) : 100;

    return {
      eligible: completion.complete && checks.every((ch) => ch.passed),
      profileComplete: completion.complete,
      profilePercent: completion.percent,
      checks,
      reasons,
      missing: completion.missing,
      fulfilledPercent,
    };
  }

  evaluateRole(student: Student, role: JobRole): EligibilityResult {
    return this.evaluate(student.profile, student.resume, role.criteria);
  }

  /** Plain-English summary of a role's criteria (used in cards and admin forms). */
  summarize(c: EligibilityCriteria): string[] {
    const items = [`CGPA ≥ ${c.minCgpa.toFixed(1)}`, `10th ≥ ${c.minTenth}%`, `12th ≥ ${c.minTwelfth}%`];
    if (c.minDiploma !== null) items.push(`Diploma ≥ ${c.minDiploma}%`);
    items.push(c.maxActiveBacklogs === 0 ? 'No active backlogs' : `Active backlogs ≤ ${c.maxActiveBacklogs}`);
    if (c.maxTotalBacklogs !== null) items.push(`Total backlogs ≤ ${c.maxTotalBacklogs}`);
    if (c.allowedDepartments.length) items.push(`Branches: ${c.allowedDepartments.join(', ')}`);
    if (c.graduationYears.length) items.push(`Batch: ${c.graduationYears.join(', ')}`);
    return items;
  }
}

export const eligibilityService = new EligibilityService();
