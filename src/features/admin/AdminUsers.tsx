import { useCallback, useEffect, useState } from 'react';
import { Ban, Loader2, Search, ShieldPlus, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/features/auth/FormBits';
import { useAuth } from '@/features/auth/AuthProvider';
import { ADMIN_ROLES, type Role } from '@/features/auth/types';
import { formatDate } from '@/features/account/OrdersPage';

interface UserRow {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  is_blocked: boolean;
  created_at: string;
  roles: Role[];
  store_name: string | null;
}

const GRANTABLE: Role[] = ['moderator', 'finance', 'admin', 'super_admin', 'rider'];

export function AdminUsers() {
  const { user, hasRole } = useAuth();
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const superAdmin = hasRole(['super_admin']);
  const canBlock = hasRole(ADMIN_ROLES);

  const load = useCallback(async (search: string) => {
    const { data, error: err } = await supabase.rpc('admin_list_users', { p_search: search || null });
    if (err) {
      console.error('users failed', err);
      return setError(true);
    }
    setError(false);
    setRows(Array.isArray(data) ? (data as UserRow[]) : []);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => load(query.trim()), 250);
    return () => window.clearTimeout(t);
  }, [query, load]);

  async function run(key: string, fn: () => PromiseLike<{ error: unknown }>, ok: string) {
    setBusy(key);
    const { error: err } = await fn();
    setBusy(null);
    if (err) {
      console.error('user action failed', err);
      return toast.error('That change was not allowed.');
    }
    toast.success(ok);
    load(query.trim());
  }

  if (error) return <Notice tone="error">Could not load users. Please refresh.</Notice>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-foreground">Users & roles</h2>
        <label className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search email, name or phone" className="h-10 w-full rounded-full border bg-background/60 pl-9 pr-4 text-sm text-foreground outline-none focus:border-primary/70" />
        </label>
      </div>
      <div className="mt-5">
        {!rows ? (
          <div className="space-y-2">{[0, 1, 2, 3].map((i) => <div key={i} className="shimmer h-20 rounded-xl border" />)}</div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Users} title="No users found" body="Try a different search." />
        ) : (
          <ul className="divide-y rounded-2xl border">
            {rows.map((u) => {
              const missing = GRANTABLE.filter((r) => !u.roles.includes(r));
              return (
                <li key={u.id} className={cn('p-4', u.is_blocked && 'bg-destructive/[0.05]')}>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-foreground">{u.full_name || u.email || u.phone || 'Unnamed user'} {u.is_blocked && <span className="ml-1 text-xs text-destructive">Blocked</span>}</p>
                      <p className="truncate text-xs text-muted-foreground">{[u.email, u.phone, u.store_name && `Store: ${u.store_name}`, `Joined ${formatDate(u.created_at)}`].filter(Boolean).join(' · ')}</p>
                    </div>
                    {canBlock && u.id !== user?.id && (
                      <button type="button" disabled={busy === u.id + 'block'} onClick={() => run(u.id + 'block', () => supabase.rpc('admin_set_user_blocked', { p_user: u.id, p_blocked: !u.is_blocked }), u.is_blocked ? 'User unblocked' : 'User blocked and listings paused')} className={cn('inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition disabled:opacity-50', u.is_blocked ? 'text-brand hover:bg-primary/10' : 'text-muted-foreground hover:border-destructive/50 hover:text-destructive')}>
                        {busy === u.id + 'block' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Ban className="h-3.5 w-3.5" />} {u.is_blocked ? 'Unblock' : 'Block'}
                      </button>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {u.roles.map((r) => (
                      <span key={r} className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] font-bold text-foreground">
                        {r.replace('_', ' ')}
                        {superAdmin && !['buyer', 'seller'].includes(r) && !(u.id === user?.id && r === 'super_admin') && (
                          <button type="button" aria-label={`Remove ${r}`} onClick={() => run(u.id + r, () => supabase.rpc('revoke_role', { p_user: u.id, p_role: r }), 'Role removed')} className="text-muted-foreground hover:text-destructive"><X className="h-3 w-3" /></button>
                        )}
                      </span>
                    ))}
                    {superAdmin && missing.length > 0 && (
                      <select aria-label="Grant role" value="" onChange={(e) => e.target.value && run(u.id + e.target.value, () => supabase.rpc('grant_role', { p_user: u.id, p_role: e.target.value }), 'Role granted')} className="h-7 rounded-full border bg-background px-2 text-[11px] font-bold text-muted-foreground">
                        <option value="">+ Grant role</option>
                        {missing.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                      </select>
                    )}
                    {!superAdmin && <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><ShieldPlus className="h-3 w-3" /> Only super admins change roles</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
