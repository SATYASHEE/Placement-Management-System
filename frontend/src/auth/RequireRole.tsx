import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { sessionStore } from '@/core/repositories';
import { useValue } from '@/core/store';
import type { Role } from '@/models/types';

/** Route guard: redirects to the matching login when not signed in, or to the correct dashboard when the role differs. */
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const session = useValue(sessionStore);
  const location = useLocation();

  if (!session) {
    return <Navigate to={`/login/${role}`} replace state={{ from: location.pathname }} />;
  }
  if (session.role !== role) {
    return <Navigate to={session.role === 'admin' ? '/admin' : '/student'} replace />;
  }
  return <>{children}</>;
}
