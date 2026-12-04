import { notificationRepo } from '@/core/repositories';
import { uid } from '@/core/utils';
import type { AppNotification, NotificationType, Role } from '@/models/types';

export type NotificationInput = Omit<AppNotification, 'id' | 'createdAt' | 'readBy'>;

export const ADMIN_READER_ID = 'admin';

export const NOTIFICATION_LABELS: Record<NotificationType, string> = {
  company: 'Company',
  drive: 'Placement Drive',
  eligibility: 'Eligibility',
  assignment: 'Assignment',
  deadline: 'Deadline',
  test: 'Online Test',
  result: 'Result',
  interview: 'Interview',
  selection: 'Selection',
  system: 'System',
};

export class NotificationService {
  push(input: NotificationInput): AppNotification {
    return notificationRepo.upsert({
      ...input,
      id: uid('ntf'),
      createdAt: new Date().toISOString(),
      readBy: [],
    });
  }

  /** Notifications visible to the given reader (admin inbox or a student inbox). */
  visibleTo(role: Role, readerId: string): AppNotification[] {
    return notificationRepo
      .getAll()
      .filter((n) =>
        role === 'admin' ? n.audience === 'admin' || n.audience === 'all' : n.audience === 'all' || n.audience === readerId,
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  isRead(n: AppNotification, readerId: string): boolean {
    return n.readBy.includes(readerId);
  }

  unreadCount(list: AppNotification[], readerId: string): number {
    return list.filter((n) => !n.readBy.includes(readerId)).length;
  }

  markRead(id: string, readerId: string): void {
    const n = notificationRepo.getById(id);
    if (n && !n.readBy.includes(readerId)) notificationRepo.upsert({ ...n, readBy: [...n.readBy, readerId] });
  }

  markAllRead(list: AppNotification[], readerId: string): void {
    const ids = new Set(list.map((n) => n.id));
    notificationRepo.saveAll(
      notificationRepo.getAll().map((n) => (ids.has(n.id) && !n.readBy.includes(readerId) ? { ...n, readBy: [...n.readBy, readerId] } : n)),
    );
  }

  remove(id: string): void {
    notificationRepo.remove(id);
  }
}

export const notificationService = new NotificationService();
