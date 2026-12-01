import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { formatNPR } from '@/lib/format';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/features/auth/FormBits';
import { formatDate } from '@/features/account/OrdersPage';
import { PAYOUT_COLUMNS, payoutStyle, type Payout } from '@/features/seller/SellerPayouts';

type Filter = Payout['status'];

export function AdminPayouts() {
  const [filter, setFilter] = useState<Filter>('held');
  const [rows, setRows] = useState<Payout[] | null>(null);
  const [stores, setStores] = useState<Record<string, string>>({});
  const [refs, setRefs] = useState<Record<string, string>>({});
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [totals, setTotals] = useState({ held: 0, commission: 0 });

  const load = useCallback(async () => {
    setRows(null);
    const [list, all] = await Promise.all([
      supabase.from('seller_payouts').select(PAYOUT_COLUMNS).eq('status', filter).order('created_at', { ascending: true }).limit(200),
      supabase.from('seller_payouts').select('status, net, commission'),
    ]);
    if (list.error || all.error) {
      console.error('payouts failed', list.error ?? all.error);
      return setError(true);
    }
    const data = (list.data ?? []) as unknown as Payout[];
    const ids = [...new Set(data.map((p) => p.seller_id))];
    if (ids.length) {
      const { data: sp, error: spErr } = await supabase.from('seller_profiles').select('user_id, store_name').in('user_id', ids);
      if (spErr) console.error('payout stores failed', spErr);
      setStores(Object.fromEntries(((sp ?? []) as { user_id: string; store_name: string }[]).map((s) => [s.user_id, s.store_name])));
    }
    const agg = (all.data ?? []) as { status: string; net: number; commission: number }[];
    setTotals({
      held: agg.filter((p) => p.status === 'held').reduce((s, p) => s + p.net, 0),
      commission: agg.filter((p) => p.status === 'released').reduce((s, p) => s + p.commission, 0),
    });
    setError(false);
    setRows(data);
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  async function release(p: Payout) {
    if (!window.confirm(`Release ${formatNPR(p.net)} to ${stores[p.seller_id] ?? 'this seller'}?`)) return;
    setBusy(p.id);
    const { error: err } = await supabase.rpc('admin_release_payout', { p_payout_id: p.id, p_reference: refs[p.id]?.trim() || null });
    setBusy(null);
    if (err) {
      console.error('release failed', err);
      return toast.error('Could not release this payout. Check for an open dispute on the order.');
    }
    toast.success('Payout released');
    load();
  }

  if (error) return <Notice tone="error">Could not load payouts. Please refresh.</Notice>;

  return (
    <div>
      <h2 className="text-xl font-bold text-foreground">Escrow & payouts</h2>
      <p className="mt-1 text-sm text-muted-foreground">Money Lekali holds for delivered orders. Release after the buyer confirms or the waiting period ends.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border bg-amber-500/[0.06] p-5"><p className="text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground">Holding for sellers</p><p className="mt-2 font-display text-2xl font-bold text-amber-500">{formatNPR(totals.held)}</p></div>
        <div className="rounded-2xl border bg-primary/[0.06] p-5"><p className="text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground">Commission earned</p><p className="mt-2 font-display text-2xl font-bold text-brand">{formatNPR(totals.commission)}</p></div>
      </div>
      <div className="mt-5 flex gap-2">
        {(Object.keys(payoutStyle) as Filter[]).map((f) => (
          <button key={f} type="button" onClick={() => setFilter(f)} className={cn('h-9 rounded-full px-4 text-xs font-bold transition', filter === f ? 'bg-primary text-primary-foreground' : 'border text-muted-foreground hover:text-foreground')}>{payoutStyle[f].label}</button>
        ))}
      </div>
      <div className="mt-5">
        {!rows ? (
          <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="shimmer h-20 rounded-xl border" />)}</div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Wallet} title="Nothing here" body="No payouts in this state right now." />
        ) : (
          <ul className="divide-y rounded-2xl border">
            {rows.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-foreground">{stores[p.seller_id] ?? 'Seller'}</p>
                  <p className="text-xs text-muted-foreground">
                    <Link to={`/orders/${p.order_id}`} className="font-mono hover:text-brand">{p.orders?.order_number}</Link> · {formatDate(p.created_at)} · {formatNPR(p.gross)} - {formatNPR(p.commission)} fee
                  </p>
                </div>
                <span className="font-display text-lg font-bold text-foreground">{formatNPR(p.net)}</span>
                {p.status === 'held' ? (
                  <div className="flex w-full gap-2 sm:w-auto">
                    <input value={refs[p.id] ?? ''} onChange={(e) => setRefs((r) => ({ ...r, [p.id]: e.target.value }))} maxLength={120} placeholder="Bank / eSewa ref" className="h-9 min-w-0 flex-1 rounded-full border bg-background/60 px-3 text-xs text-foreground outline-none focus:border-primary/70 sm:w-40" />
                    <button type="button" disabled={busy === p.id} onClick={() => release(p)} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-bold text-primary-foreground transition hover:brightness-110 disabled:opacity-50">
                      {busy === p.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Release
                    </button>
                  </div>
                ) : (
                  p.reference && <span className="text-xs text-muted-foreground">Ref {p.reference}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
