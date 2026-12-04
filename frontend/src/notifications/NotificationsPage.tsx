import { useMemo, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Award, Bell, BellOff, CalendarClock, ClipboardList, Building2, Rocket, Search, ShieldCheck, Trophy, UserCheck, Users, ListChecks, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import { notificationRepo, sessionStore } from '@/core/repositories';
import { useRepo, useValue } from '@/core/store';
import { timeAgo, formatDateTime } from '@/core/utils';
import { ADMIN_READER_ID, NOTIFICATION_LABELS, notificationService } from '@/notifications/notification.service';
import { NOTIFICATION_TYPES, type NotificationType } from '@/models/types';
import { Badge, Button, Card, EmptyState, PageHeader, Select, Tabs, Input } from '@/shared/components/ui';
import { useToast } from '@/shared/toast/ToastContext';
import { cn } from '@/utils/cn';

const ICONS: Record<NotificationType, LucideIcon> = {
  company: Building2,
  drive: Rocket,
  eligibility: ShieldCheck,
  assignment: ClipboardList,
  deadline: CalendarClock,
  test: ListChecks,
  result: Award,
  interview: Users,
  selection: Trophy,
  system: Settings,
};

const TONES: Record<NotificationType, string> = {
  company: 'bg-blue-50 text-blue-700',
  drive: 'bg-violet-50 text-violet-700',
  eligibility: 'bg-emerald-50 text-emerald-700',
  assignment: 'bg-amber-50 text-amber-700',
  deadline: 'bg-red-50 text-red-700',
  test: 'bg-sky-50 text-sky-700',
  result: 'bg-indigo-50 text-indigo-700',
  interview: 'bg-fuchsia-50 text-fuchsia-700',
  selection: 'bg-emerald-50 text-emerald-700',
  system: 'bg-slate-100 text-slate-700',
};

/** Inbox for both roles: admins see the admin feed, students see broadcasts and their own alerts. */
export function NotificationsPage() {
  const session = useValue(sessionStore);
  const all = useRepo(notificationRepo);
  const toast = useToast();
  const isAdmin = session?.role === 'admin';
  const readerId = isAdmin ? ADMIN_READER_ID : (session?.userId ?? '');
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const [type, setType] = useState<'all' | NotificationType>('all');
  const [search, setSearch] = useState('');

  const inbox = useMemo(
    () => (session ? notificationService.visibleTo(session.role, readerId) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session, readerId, all],
  );
  const unread = notificationService.unreadCount(inbox, readerId);
  const list = inbox.filter((n) => {
    if (tab === 'unread' && n.readBy.includes(readerId)) return false;
    if (type !== 'all' && n.type !== type) return false;
    const q = search.trim().toLowerCase();
    return !q || `${n.title} ${n.message}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description={isAdmin ? 'Placement events, registrations and submissions that need your attention.' : 'Updates on drives, eligibility, assignments, tests, interviews and results.'}
        actions={
          <>
            <Button variant="outline" onClick={() => { notificationService.markAllRead(inbox, readerId); toast.success('All notifications marked as read.'); }} disabled={unread === 0}>
              Mark all as read
            </Button>
            <Link to={isAdmin ? '/admin/settings' : '/student/settings'}><Button variant="ghost" icon={<Settings className="h-4 w-4" />}>Preferences</Button></Link>
          </>
        }
      />

      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Tabs<'all' | 'unread'>
            value={tab}
            onChange={setTab}
            items={[
              { key: 'all', label: 'All', count: inbox.length },
              { key: 'unread', label: 'Unread', count: unread },
            ]}
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input placeholder="Search notifications" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 sm:w-64" />
            </div>
            <Select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="sm:w-52" aria-label="Filter by type">
              <option value="all">All types</option>
              {NOTIFICATION_TYPES.map((t) => <option key={t} value={t}>{NOTIFICATION_LABELS[t]}</option>)}
            </Select>
          </div>
        </div>
      </Card>

      {list.length === 0 ? (
        <EmptyState icon={<BellOff className="h-6 w-6" />} title={tab === 'unread' ? 'No unread notifications' : 'No notifications match'} description="Try a different filter or check back later." />
      ) : (
        <Card className="divide-y divide-slate-100 p-0">
          {list.map((n) => {
            const Icon = ICONS[n.type];
            const read = n.readBy.includes(readerId);
            return (
              <button
                key={n.id}
                onClick={() => notificationService.markRead(n.id, readerId)}
                className={cn('flex w-full items-start gap-4 px-5 py-4 text-left transition hover:bg-slate-50', !read && 'bg-blue-50/40')}
              >
                <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', TONES[n.type])}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={cn('text-sm', read ? 'font-medium text-slate-700' : 'font-semibold text-slate-900')}>{n.title}</span>
                    {!read && <span className="h-2 w-2 rounded-full bg-[#2563eb]" aria-label="Unread" />}
                  </span>
                  <span className="mt-1 block text-sm text-slate-600">{n.message}</span>
                  <span className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <Badge tone="slate">{NOTIFICATION_LABELS[n.type]}</Badge>
                    <span title={formatDateTime(n.createdAt)}>{timeAgo(n.createdAt)}</span>
                    {n.audience === 'all' && <span className="flex items-center gap-1"><Users className="h-3 w-3" /> Broadcast</span>}
                  </span>
                </span>
                {read ? <Bell className="mt-1 h-4 w-4 shrink-0 text-slate-300" /> : <UserCheck className="mt-1 h-4 w-4 shrink-0 text-[#2563eb]" />}
              </button>
            );
          })}
        </Card>
      )}
    </div>
  );
}
