import { useEffect, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from './AuthProvider';
import type { Role } from './types';

export function FullPageLoader() {
  return (
    <div className="container-x flex min-h-[50vh] items-center justify-center" role="status" aria-label="Loading">
      <Loader2 className="h-6 w-6 animate-spin text-brand" />
    </div>
  );
}

function RedirectWithToast({ to, message, state }: { to: string; message: string; state?: unknown }) {
  useEffect(() => {
    toast.error(message, { id: `guard-${to}` });
  }, [message, to]);
  return <Navigate to={to} replace state={state} />;
}

export function RequireAuth({ children, roles }: { children: ReactNode; roles?: Role[] }) {
  const { user, loading, hasRole } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageLoader />;
  if (!user) {
    return <RedirectWithToast to="/login" message="Please sign in to continue." state={{ from: location.pathname + location.search }} />;
  }
  if (roles && !hasRole(roles)) {
    return <RedirectWithToast to="/account" message="You do not have access to that area." />;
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
