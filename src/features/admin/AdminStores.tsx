import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BadgeCheck, Facebook, Loader2, Search, Store } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/features/auth/FormBits';
import { SELLER_COLUMNS, type SellerProfile } from '@/features/seller/seller-types';

type Filter = 'pending_fb' | 'all';

export function AdminStores() {
  const [rows, setRows] = useState<SellerProfile[] | null>(null);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<Filter>('pending_fb');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: err } = await supabase.from('seller_profiles').select(SELLER_COLUMNS).order('created_at', { ascending: false }).limit(500);
    if (err) {
      console.error('stores failed', err);
      return setError(true);
    }
    setError(false);
    setRows((data ?? []) as SellerProfile[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (rows ?? [])
      .filter((s) => filter === 'all' || (s.facebook_url && !s.facebook_verified))
      .filter((s) => !q || s.store_name.toLowerCase().includes(q) || s.store_slug.includes(q));
  }, [rows, filter, query]);

  async function setVerified(s: SellerProfile, verified: boolean) {
    setBusy(s.user_id);
    const { error: err } = await supabase.rpc('admin_set_facebook_verified', { p_user: s.user_id, p_verified: verified });
    setBusy(null);
    if (err) {
      console.error('fb verify failed', err);
      return toast.error('Could not update Facebook verification.');
    }
    toast.success(verified ? 'Facebook verified' : 'Facebook badge removed');
    setRows((r) => r?.map((x) => (x.user_id === s.user_id ? { ...x, facebook_verified: verified } : x)) ?? null);
  }

  if (error) return <Notice tone="error">Could not load stores. Please refresh.</Notice>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-foreground">Stores & trust</h2>
          <p className="mt-1 text-sm text-muted-foreground">Open the seller's Facebook, check it links back to their Lekali store, then verify.</p>
        </div>
        <label className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search store" className="h-10 w-full rounded-full border bg-background/60 pl-9 pr-4 text-sm text-foreground outline-none focus:border-primary/70" />
        </label>
      </div>
      <div className="mt-4 flex gap-2">
        {([['pending_fb', 'Facebook to check'], ['all', 'All stores']] as const).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setFilter(id)} className={cn('h-9 rounded-full px-4 text-xs font-bold transition', filter === id ? 'bg-primary text-primary-foreground' : 'border text-muted-foreground hover:text-foreground')}>{label}</button>
        ))}
      </div>
      <div className="mt-5">
        {!rows ? (
          <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="shimmer h-20 rounded-xl border" />)}</div>
        ) : visible.length === 0 ? (
          <EmptyState icon={Store} title={filter === 'pending_fb' ? 'Nothing to check' : 'No stores found'} body={filter === 'pending_fb' ? 'Every linked Facebook profile has been reviewed.' : 'Try a different search.'} />
        ) : (
          <ul className="divide-y rounded-2xl border">
            {visible.map((s) => (
              <li key={s.user_id} className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-sm font-bold text-foreground">
                    {s.store_name} {s.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-brand" />}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">KYC {s.kyc_status.replace('_', ' ')} · {s.seller_type}{s.pan_vat_number ? ` · PAN ${s.pan_vat_number}` : ''}</p>
                </div>
                {s.verified && <Link to={`/store/${s.store_slug}`} className="inline-flex h-8 items-center gap-1 rounded-full border px-3 text-xs font-bold text-foreground hover:bg-muted">Store <ArrowUpRight className="h-3 w-3" /></Link>}
                {s.facebook_url ? (
                  <>
                    <a href={s.facebook_url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex h-8 items-center gap-1 rounded-full bg-[#1877F2]/15 px-3 text-xs font-bold text-[#5B9BFF] hover:bg-[#1877F2]/25"><Facebook className="h-3 w-3" /> Open <ArrowUpRight className="h-3 w-3" /></a>
                    <button type="button" disabled={busy === s.user_id} onClick={() => setVerified(s, !s.facebook_verified)} className={cn('inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition disabled:opacity-50', s.facebook_verified ? 'border text-muted-foreground hover:text-destructive' : 'bg-primary text-primary-foreground hover:brightness-110')}>
                      {busy === s.user_id && <Loader2 className="h-3 w-3 animate-spin" />} {s.facebook_verified ? 'Remove badge' : 'Verify Facebook'}
                    </button>
                  </>
                ) : (
                  <span className="text-xs text-muted-foreground">No Facebook linked</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
