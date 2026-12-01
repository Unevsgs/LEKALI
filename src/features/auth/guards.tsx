import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from './AuthProvider';
import type { Role } from './types';

function FullPageLoader() {
  return (
    <div className="container-x flex min-h-[50vh] items-center justify-center" role="status" aria-label="Loading">
      <Loader2 className="h-6 w-6 animate-spin text-brand" />
    </div>
  );
}

export function RequireAuth({ children, roles }: { children: ReactNode; roles?: Role[] }) {
  const { user, loading, hasRole } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  if (roles && !hasRole(roles)) {
    return (
      <div className="container-x flex flex-col items-center py-24 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-2xl bg-destructive/15 text-destructive">
          <ShieldAlert className="h-8 w-8" />
        </span>
        <h1 className="mt-6 font-display text-3xl font-bold tracking-[-0.03em] text-foreground">Staff access only</h1>
        <p className="mt-3 max-w-md text-muted-foreground">Your account does not have permission to view this area. If you think this is a mistake, contact a Lekali administrator.</p>
        <Link to="/account" className="mt-8 inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground">Go to my account</Link>
      </div>
    );
  }

  return <>{children}</>;
}

export function RedirectIfAuthed({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/account';
  if (loading) return <FullPageLoader />;
  if (user) return <Navigate to={from} replace />;
  return <>{children}</>;
}
