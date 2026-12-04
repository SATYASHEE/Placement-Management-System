import { applicationRepo, attemptRepo, companyRepo, testRepo } from '@/core/repositories';
import { formatDateTime, uid } from '@/core/utils';
import { applicationService } from '@/applications/application.service';
import { notificationService } from '@/notifications/notification.service';
import { buildQuestions, computeScore } from '@/tests/question-bank';
import type { OnlineTest, TestAttempt, TestCategory } from '@/models/types';

export type TestState = 'Upcoming' | 'Live' | 'Ended';

export interface TestInput {
  id?: string;
  title: string;
  companyId: string | null;
  category: TestCategory;
  durationMin: number;
  totalMarks: number;
  passingMarks: number;
  numQuestions: number;
  startAt: string;
  endAt: string;
}

const CLOSED_STAGES = ['Interview Scheduled', 'Selected', 'Rejected'];

export class TestService {
  listAll(): OnlineTest[] {
    return testRepo.getAll().slice().sort((a, b) => b.startAt.localeCompare(a.startAt));
  }

  getTest(id: string): OnlineTest | undefined {
    return testRepo.getById(id);
  }

  stateOf(test: OnlineTest, now = Date.now()): TestState {
    if (now < new Date(test.startAt).getTime()) return 'Upcoming';
    if (now <= new Date(test.endAt).getTime()) return 'Live';
    return 'Ended';
  }

  /** Company tests are visible to applicants of that company; general tests to everyone. */
  visibleTo(studentId: string): OnlineTest[] {
    const companyIds = new Set(applicationRepo.getAll().filter((a) => a.studentId === studentId).map((a) => a.companyId));
    return this.listAll().filter((t) => t.companyId === null || companyIds.has(t.companyId));
  }

  attemptFor(testId: string, studentId: string): TestAttempt | undefined {
    return attemptRepo.getAll().find((a) => a.testId === testId && a.studentId === studentId);
  }

  attemptsFor(studentId: string): TestAttempt[] {
    return attemptRepo
      .getAll()
      .filter((a) => a.studentId === studentId)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }

  /** Ranking: highest score first, ties broken by faster completion time. */
  rankingFor(testId: string): TestAttempt[] {
    return attemptRepo
      .getAll()
      .filter((a) => a.testId === testId)
      .sort((a, b) => b.score - a.score || a.timeTakenSec - b.timeTakenSec);
  }

  validate(input: TestInput): string {
    if (!input.title.trim()) return 'Test title is required.';
    if (input.durationMin < 5 || input.durationMin > 240) return 'Duration must be between 5 and 240 minutes.';
    if (input.totalMarks <= 0) return 'Total marks must be greater than zero.';
    if (input.passingMarks < 0 || input.passingMarks > input.totalMarks) return 'Passing marks must be between 0 and total marks.';
    if (input.numQuestions < 1 || input.numQuestions > 50) return 'Number of questions must be between 1 and 50.';
    if (!input.startAt || !input.endAt) return 'Start and end date/time are required.';
    if (new Date(input.endAt).getTime() <= new Date(input.startAt).getTime()) return 'End time must be after the start time.';
    return '';
  }

  create(input: TestInput): OnlineTest {
    const error = this.validate(input);
    if (error) throw new Error(error);

    const id = uid('test');
    const marks = Number((input.totalMarks / input.numQuestions).toFixed(2));
    const test: OnlineTest = {
      id,
      title: input.title.trim(),
      companyId: input.companyId,
      companyName: input.companyId ? (companyRepo.getById(input.companyId)?.name ?? 'Company') : 'Multi-company / General',
      category: input.category,
      durationMin: input.durationMin,
      totalMarks: input.totalMarks,
      passingMarks: input.passingMarks,
      startAt: input.startAt,
      endAt: input.endAt,
      questions: buildQuestions(input.category, input.numQuestions, id, marks),
      createdAt: new Date().toISOString(),
    };
    testRepo.upsert(test);
    this.notifyScheduled(test);
    return test;
  }

  update(id: string, input: TestInput): OnlineTest {
    const existing = testRepo.getById(id);
    if (!existing) throw new Error('Test not found.');
    const error = this.validate(input);
    if (error) throw new Error(error);

    const rebuild = existing.questions.length !== input.numQuestions || existing.category !== input.category;
    const marks = Number((input.totalMarks / input.numQuestions).toFixed(2));
    const questions = rebuild
      ? buildQuestions(input.category, input.numQuestions, id, marks)
      : existing.questions.map((q) => ({ ...q, marks }));

    const next: OnlineTest = {
      ...existing,
      title: input.title.trim(),
      companyId: input.companyId,
      companyName: input.companyId ? (companyRepo.getById(input.companyId)?.name ?? 'Company') : 'Multi-company / General',
      category: input.category,
      durationMin: input.durationMin,
      totalMarks: input.totalMarks,
      passingMarks: input.passingMarks,
      startAt: input.startAt,
      endAt: input.endAt,
      questions,
    };
    testRepo.upsert(next);
    this.notifyScheduled(next);
    return next;
  }

  remove(id: string): void {
    testRepo.remove(id);
    attemptRepo.saveAll(attemptRepo.getAll().filter((a) => a.testId !== id));
  }

  /** Submits an attempt, evaluates it on the frontend and advances the application pipeline. */
  submit(testId: string, studentId: string, answers: Record<string, number>, timeTakenSec: number, autoSubmitted: boolean): TestAttempt {
    const test = testRepo.getById(testId);
    if (!test) throw new Error('Test not found.');
    if (this.stateOf(test) !== 'Live') throw new Error('This test is not live right now.');
    if (this.attemptFor(testId, studentId)) throw new Error('You have already attempted this test.');

    const { score, total } = computeScore(test.questions, answers);
    const percentage = total > 0 ? Math.round((score / total) * 1000) / 10 : 0;
    const attempt: TestAttempt = {
      id: uid('att'),
      testId,
      studentId,
      answers,
      score,
      totalMarks: total,
      percentage,
      passed: score >= test.passingMarks,
      timeTakenSec,
      autoSubmitted,
      submittedAt: new Date().toISOString(),
    };
    attemptRepo.upsert(attempt);

    if (test.companyId) {
      const app = applicationRepo.getAll().find(
        (a) => a.studentId === studentId && a.companyId === test.companyId && !CLOSED_STAGES.includes(a.status),
      );
      if (app) applicationService.updateStatus(app.id, 'Test Completed', `Scored ${score}/${total} in ${test.title}`);
    }

    notificationService.push({
      type: 'result',
      title: `Test result: ${test.title}`,
      message: `You scored ${score}/${total} (${percentage}%) – ${attempt.passed ? 'Passed' : 'Not passed'}.`,
      audience: studentId,
    });
    return attempt;
  }

  private notifyScheduled(test: OnlineTest): void {
    const targets = test.companyId
      ? [...new Set(applicationRepo.getAll().filter((a) => a.companyId === test.companyId).map((a) => a.studentId))]
      : ['all'];
    targets.forEach((audience) =>
      notificationService.push({
        type: 'test',
        title: `Online test scheduled: ${test.title}`,
        message: `Starts ${formatDateTime(test.startAt)} · ${test.durationMin} min · ${test.questions.length} questions`,
        audience,
      }),
    );
  }
}

export const testService = new TestService();
