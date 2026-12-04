import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Menu, Settings, ShieldCheck, User, X } from 'lucide-react';
import { authService } from '@/auth/auth.service';
import { notificationRepo, sessionStore, adminProfileStore } from '@/core/repositories';
import { useRepo, useValue } from '@/core/store';
import { COLLEGE_SHORT, PORTAL_NAME } from '@/core/constants';
import { timeAgo } from '@/core/utils';
import { ADMIN_READER_ID, NOTIFICATION_LABELS, notificationService } from '@/notifications/notification.service';
import { Avatar, Badge, Button } from '@/shared/components/ui';
import { useToast } from '@/shared/toast/ToastContext';
import { ADMIN_NAV, STUDENT_NAV, type NavItem } from './navConfig';
import { cn } from '@/utils/cn';

export function AppLayout() {
  const session = useValue(sessionStore);
  const adminProfile = useValue(adminProfileStore);
  const notifications = useRepo(notificationRepo);
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  const isAdmin = session?.role === 'admin';
  const readerId = isAdmin ? ADMIN_READER_ID : (session?.userId ?? '');
  const nav = isAdmin ? ADMIN_NAV : STUDENT_NAV;
  const base = isAdmin ? '/admin' : '/student';
  const displayName = isAdmin ? (adminProfile?.name ?? session?.name ?? 'Admin') : (session?.name ?? 'Student');
  const roleLabel = isAdmin ? 'Placement Officer' : 'Student';

  const inbox = useMemo(
    () => (session ? notificationService.visibleTo(session.role, readerId) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session, readerId, notifications],
  );
  const unread = notificationService.unreadCount(inbox, readerId);

  if (!session) return null;

  const logout = () => {
    authService.logout();
    toast.info('You have been signed out.');
    navigate('/');
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link to="/" className="flex items-center gap-3 px-6 py-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-sm font-bold text-white shadow-lg shadow-blue-900/30">
          {COLLEGE_SHORT}
        </div>
        <div>
          <p className="text-sm font-semibold leading-tight text-white">{PORTAL_NAME}</p>
          <p className="text-xs text-sky-200/70">{isAdmin ? 'Admin Console' : 'Student Portal'}</p>
        </div>
      </Link>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Main navigation">
        {nav.map((item: NavItem) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                isActive ? 'bg-white/15 text-white shadow-inner' : 'text-sky-100/80 hover:bg-white/10 hover:text-white',
              )
            }
          >
            <item.icon className="h-[18px] w-[18px] shrink-0" />
            <span className="truncate">{item.label}</span>
            {item.label === 'Notifications' && unread > 0 && (
              <span className="ml-auto rounded-full bg-sky-400 px-2 text-xs font-semibold text-[#0f1f4a]">{unread}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="m-3 rounded-2xl bg-white/10 p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-sky-100">
          <ShieldCheck className="h-4 w-4 text-emerald-300" />
          Secure session (mock)
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-sky-200/70">Frontend demo. Data is stored locally in this browser.</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-gradient-to-b from-[#0f1f4a] to-[#132b63] lg:block">{sidebar}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/60" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-gradient-to-b from-[#0f1f4a] to-[#132b63] shadow-2xl">
            <button onClick={() => setMobileOpen(false)} aria-label="Close menu" className="absolute right-3 top-6 rounded-lg p-1.5 text-sky-100 hover:bg-white/10">
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button onClick={() => setMobileOpen(true)} aria-label="Open menu" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden">
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden min-w-0 flex-1 md:block">
            <p className="truncate text-sm text-slate-500">
              {isAdmin ? 'Training & Placement Cell' : 'Welcome back'} · <span className="font-medium text-slate-800">{displayName}</span>
            </p>
          </div>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative rounded-xl p-2.5 text-slate-600 hover:bg-slate-100"
              >
                <Bell className="h-5 w-5" />
                {unread > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />}
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">Notifications</p>
                        <p className="text-xs text-slate-500">{unread} unread</p>
                      </div>
                      <button
                        onClick={() => {
                          notificationService.markAllRead(inbox, readerId);
                          toast.success('All notifications marked as read.');
                        }}
                        className="text-xs font-medium text-[#2563eb] hover:underline"
                      >
                        Mark all read
                      </button>
                    </div>
                    <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                      {inbox.slice(0, 5).map((n) => {
                        const read = n.readBy.includes(readerId);
                        return (
                          <li key={n.id}>
                            <button
                              onClick={() => notificationService.markRead(n.id, readerId)}
                              className={cn('flex w-full gap-3 px-4 py-3 text-left hover:bg-slate-50', !read && 'bg-blue-50/50')}
                            >
                              <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', read ? 'bg-slate-300' : 'bg-[#2563eb]')} />
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-medium text-slate-900">{n.title}</span>
                                <span className="line-clamp-2 text-xs text-slate-500">{n.message}</span>
                                <span className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                                  <Badge tone="slate">{NOTIFICATION_LABELS[n.type]}</Badge>
                                  {timeAgo(n.createdAt)}
                                </span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                      {inbox.length === 0 && <li className="px-4 py-8 text-center text-sm text-slate-500">You're all caught up.</li>}
                    </ul>
                    <Link to={`${base}/notifications`} className="block border-t border-slate-100 px-4 py-3 text-center text-sm font-medium text-[#2563eb] hover:bg-slate-50">
                      View all notifications
                    </Link>
                  </div>
                </>
              )}
            </div>

            {/* Profile dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                aria-label="Profile menu"
                className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-slate-100"
              >
                <Avatar name={displayName} size="sm" />
                <div className="hidden text-left sm:block">
                  <p className="max-w-[140px] truncate text-sm font-medium leading-tight text-slate-900">{displayName}</p>
                  <p className="text-xs text-slate-500">{roleLabel}</p>
                </div>
                <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
              </button>
              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                    <div className="border-b border-slate-100 px-4 py-3">
                      <p className="truncate text-sm font-semibold text-slate-900">{displayName}</p>
                      <p className="truncate text-xs text-slate-500">{session.email}</p>
                    </div>
                    <div className="p-2">
                      {!isAdmin && (
                        <Link to="/student/profile" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                          <User className="h-4 w-4" /> My Profile
                        </Link>
                      )}
                      <Link to={`${base}/settings`} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                        <Settings className="h-4 w-4" /> Settings
                      </Link>
                      <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">
                        <LogOut className="h-4 w-4" /> Logout
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>

        <footer className="border-t border-slate-200 bg-white px-6 py-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} {PORTAL_NAME} ·Gandhi Institute of Technological Advancement ·{' '}
          <Button variant="ghost" size="sm" className="h-auto px-1 py-0 text-xs" onClick={() => navigate('/')}>
            Home
          </Button>
        </footer>
      </div>
    </div>
  );
}
