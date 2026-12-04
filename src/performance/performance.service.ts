import { applicationRepo, assignmentRepo, attemptRepo, submissionRepo, testRepo } from '@/core/repositories';
import { average, formatShortDate } from '@/core/utils';
import type { TestCategory } from '@/models/types';

export interface PerformanceComponent {
  key: string;
  label: string;
  value: number | null;
  weight: number;
}

export interface PerformanceSummary {
  components: PerformanceComponent[];
  overallScore: number;
  averagePercent: number;
  trend: { label: string; percent: number }[];
  strengths: string[];
  weaknesses: string[];
  assignmentScores: { title: string; marks: number; max: number; percent: number }[];
  testScores: { title: string; category: TestCategory; percent: number; passed: boolean; date: string }[];
}

/** Builds a student's performance profile from assignments, tests and interviews. */
export class PerformanceService {
  build(studentId: string): PerformanceSummary {
    const assignmentScores = submissionRepo
      .getAll()
      .filter((s) => s.studentId === studentId && s.status === 'Evaluated' && s.marks !== null)
      .map((s) => {
        const a = assignmentRepo.getById(s.assignmentId);
        const max = a?.maxMarks ?? 100;
        const marks = s.marks ?? 0;
        return { title: a?.title ?? 'Assignment', marks, max, percent: (marks / max) * 100, date: s.submittedAt };
      });

    const testScores = attemptRepo
      .getAll()
      .filter((a) => a.studentId === studentId)
      .map((att) => {
        const t = testRepo.getById(att.testId);
        return {
          title: t?.title ?? 'Online test',
          category: (t?.category ?? 'Technical') as TestCategory,
          percent: att.percentage,
          passed: att.passed,
          date: att.submittedAt,
        };
      });

    const categoryAverage = (cat: TestCategory): number | null => {
      const values = testScores.filter((t) => t.category === cat).map((t) => t.percent);
      return values.length ? average(values) : null;
    };

    const interviewValues = applicationRepo
      .getAll()
      .filter((a) => a.studentId === studentId && a.interviewScore !== null)
      .map((a) => a.interviewScore as number);

    const components: PerformanceComponent[] = [
      { key: 'assignment', label: 'Assignments', value: assignmentScores.length ? average(assignmentScores.map((s) => s.percent)) : null, weight: 20 },
      { key: 'technical', label: 'Technical Tests', value: categoryAverage('Technical'), weight: 25 },
      { key: 'aptitude', label: 'Aptitude Tests', value: categoryAverage('Aptitude'), weight: 15 },
      { key: 'coding', label: 'Coding Tests', value: categoryAverage('Coding'), weight: 20 },
      { key: 'interview', label: 'Interview', value: interviewValues.length ? average(interviewValues) : null, weight: 20 },
    ];

    const available = components.filter((c) => c.value !== null);
    const weightSum = available.reduce((sum, c) => sum + c.weight, 0);
    const overallScore = weightSum ? available.reduce((sum, c) => sum + (c.value as number) * c.weight, 0) / weightSum : 0;

    const averagePercent = average([...assignmentScores.map((s) => s.percent), ...testScores.map((t) => t.percent)]);

    const trend = [
      ...assignmentScores.map((s) => ({ date: s.date, percent: s.percent })),
      ...testScores.map((t) => ({ date: t.date, percent: t.percent })),
    ]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((p) => ({ label: formatShortDate(p.date), percent: Math.round(p.percent * 10) / 10 }));

    return {
      components,
      overallScore: Math.round(overallScore * 10) / 10,
      averagePercent: Math.round(averagePercent * 10) / 10,
      trend,
      strengths: available.filter((c) => (c.value as number) >= 70).map((c) => c.label),
      weaknesses: available.filter((c) => (c.value as number) < 60).map((c) => c.label),
      assignmentScores,
      testScores,
    };
  }
}

export const performanceService = new PerformanceService();
