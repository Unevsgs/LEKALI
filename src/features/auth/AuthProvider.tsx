import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { Profile, Role } from './types';

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  roles: Role[];
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  hasRole: (role: Role | Role[]) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAccount = useCallback(async (userId: string | undefined) => {
    if (!userId) {
      setProfile(null);
      setRoles([]);
      return;
    }
    const [profileRes, rolesRes] = await Promise.all([
      supabase.from('profiles').select('id, full_name, phone, avatar_url, preferred_lang, phone_verified, is_blocked, created_at').eq('id', userId).maybeSingle(),
      supabase.from('admin_roles').select('role').eq('user_id', userId),
    ]);
    if (profileRes.error) console.error('profile load failed', profileRes.error);
    if (rolesRes.error) console.error('roles load failed', rolesRes.error);
    setProfile((profileRes.data as Profile | null) ?? null);
    setRoles(((rolesRes.data ?? []) as { role: Role }[]).map((r) => r.role));
  }, []);

  useEffect(() => {
    let active = true;
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active) return;
        setSession(data.session);
        await loadAccount(data.session?.user.id);
      })
      .catch((err) => console.error('session load failed', err))
      .finally(() => {
        if (active) setLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      (async () => {
        await loadAccount(next?.user.id);
        setLoading(false);
      })();
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadAccount]);

  const refreshProfile = useCallback(() => loadAccount(session?.user.id), [loadAccount, session?.user.id]);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error('sign out failed', error);
  }, []);

  const hasRole = useCallback(
    (role: Role | Role[]) => (Array.isArray(role) ? role : [role]).some((r) => roles.includes(r)),
    [roles],
  );

  const value = useMemo(
    () => ({ session, user: session?.user ?? null, profile, roles, loading, refreshProfile, signOut, hasRole }),
    [session, profile, roles, loading, refreshProfile, signOut, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
