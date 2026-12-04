import { MAX_SUBMISSION_BYTES, SUBMISSION_EXTENSIONS } from '@/core/constants';
import { assignmentRepo, studentRepo, submissionRepo } from '@/core/repositories';
import { formatDate, uid } from '@/core/utils';
import { applicationService } from '@/applications/application.service';
import { notificationService } from '@/notifications/notification.service';
import type { Assignment, Submission } from '@/models/types';

export type AssignmentInput = Omit<Assignment, 'id' | 'createdAt'>;
export type AssignmentState = 'Pending' | 'Overdue' | 'Submitted' | 'Evaluated';

export class AssignmentService {
  listAll(): Assignment[] {
    return assignmentRepo.getAll().slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  getAssignment(id: string): Assignment | undefined {
    return assignmentRepo.getById(id);
  }

  listForStudent(studentId: string): Assignment[] {
    return this.listAll().filter((a) => a.assignedTo.includes(studentId));
  }

  submissionFor(assignmentId: string, studentId: string): Submission | undefined {
    return submissionRepo.getAll().find((s) => s.assignmentId === assignmentId && s.studentId === studentId);
  }

  submissionsFor(assignmentId: string): Submission[] {
    return submissionRepo.getAll().filter((s) => s.assignmentId === assignmentId);
  }

  stateOf(a: Assignment, sub: Submission | undefined, now = Date.now()): AssignmentState {
    if (sub?.status === 'Evaluated') return 'Evaluated';
    if (sub) return 'Submitted';
    return new Date(a.dueDate).getTime() < now ? 'Overdue' : 'Pending';
  }

  create(input: AssignmentInput): Assignment {
    if (input.assignedTo.length === 0) throw new Error('Select at least one student or applicant.');
    const assignment: Assignment = { ...input, id: uid('asg'), createdAt: new Date().toISOString() };
    assignmentRepo.upsert(assignment);

    const everyone = input.assignedTo.length >= studentRepo.getAll().length;
    const audiences = everyone ? ['all'] : input.assignedTo;
    audiences.forEach((audience) =>
      notificationService.push({
        type: 'assignment',
        title: `New assignment: ${assignment.title}`,
        message: `Due ${formatDate(assignment.dueDate)} · ${assignment.maxMarks} marks · ${assignment.targetLabel}`,
        audience,
      }),
    );
    return assignment;
  }

  remove(id: string): void {
    assignmentRepo.remove(id);
    submissionRepo.saveAll(submissionRepo.getAll().filter((s) => s.assignmentId !== id));
  }

  submit(assignmentId: string, studentId: string, file: File): Submission {
    const assignment = assignmentRepo.getById(assignmentId);
    if (!assignment) throw new Error('Assignment not found.');
    if (!assignment.assignedTo.includes(studentId)) throw new Error('This assignment is not assigned to you.');

    const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!SUBMISSION_EXTENSIONS.includes(ext)) throw new Error('Allowed formats: PDF, DOC, DOCX or ZIP.');
    if (file.size > MAX_SUBMISSION_BYTES) throw new Error('Submission must be 5 MB or smaller.');

    const existing = this.submissionFor(assignmentId, studentId);
    if (existing?.status === 'Evaluated') throw new Error('This submission has already been evaluated.');
    if (Date.now() > new Date(assignment.dueDate).getTime()) throw new Error('The submission deadline has passed.');

    const submission: Submission = {
      id: existing?.id ?? uid('sub'),
      assignmentId,
      studentId,
      fileName: file.name,
      fileSize: file.size,
      submittedAt: new Date().toISOString(),
      status: 'Submitted',
      marks: null,
      feedback: '',
    };
    submissionRepo.upsert(submission);
    applicationService.markAssignmentSubmitted(studentId);

    const name = studentRepo.getById(studentId)?.profile.fullName ?? 'A student';
    notificationService.push({
      type: 'assignment',
      title: 'Assignment submitted',
      message: `${name} submitted "${assignment.title}".`,
      audience: 'admin',
    });
    return submission;
  }

  evaluate(submissionId: string, marks: number, feedback: string): Submission {
    const sub = submissionRepo.getById(submissionId);
    if (!sub) throw new Error('Submission not found.');
    const assignment = assignmentRepo.getById(sub.assignmentId);
    if (!assignment) throw new Error('Assignment not found.');
    if (marks < 0 || marks > assignment.maxMarks) throw new Error(`Marks must be between 0 and ${assignment.maxMarks}.`);

    const next: Submission = { ...sub, status: 'Evaluated', marks, feedback: feedback.trim() };
    submissionRepo.upsert(next);
    notificationService.push({
      type: 'result',
      title: `Assignment evaluated: ${assignment.title}`,
      message: `You scored ${marks}/${assignment.maxMarks}.${feedback.trim() ? ' Feedback is available.' : ''}`,
      audience: sub.studentId,
    });
    return next;
  }
}

export const assignmentService = new AssignmentService();
