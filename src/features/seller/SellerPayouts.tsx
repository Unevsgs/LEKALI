import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { formatNPR } from '@/lib/format';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/features/auth/FormBits';
import { useAuth } from '@/features/auth/AuthProvider';
import { formatDate } from '@/features/account/OrdersPage';

export interface Payout {
  id: string;
  order_id: string;
  seller_id: string;
  gross: number;
  commission: number;
  net: number;
  rate_bps: number;
  status: 'held' | 'released' | 'refunded';
  reference: string | null;
  created_at: string;
  released_at: string | null;
  orders: { order_number: string } | null;
}

export const PAYOUT_COLUMNS = 'id, order_id, seller_id, gross, commission, net, rate_bps, status, reference, created_at, released_at, orders(order_number)';

export const payoutStyle: Record<Payout['status'], { label: string; className: string }> = {
  held: { label: 'Held by Lekali', className: 'bg-amber-500/15 text-amber-500' },
  released: { label: 'Paid out', className: 'bg-emerald-500/15 text-emerald-500' },
  refunded: { label: 'Refunded to buyer', className: 'bg-destructive/15 text-destructive' },
};

export function SellerPayouts() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Payout[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const { data, error: err } = await supabase.from('seller_payouts').select(PAYOUT_COLUMNS).eq('seller_id', user.id).order('created_at', { ascending: false });
    if (err) {
      console.error('payouts load failed', err);
      return setError(true);
    }
    setError(false);
    setRows((data ?? []) as unknown as Payout[]);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const sum = (status: Payout['status']) => (rows ?? []).filter((r) => r.status === status).reduce((s, r) => s + r.net, 0);
  const fees = (rows ?? []).filter((r) => r.status !== 'refunded').reduce((s, r) => s + r.commission, 0);

  return (
    <section>
      <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground">Payouts</h2>
      <p className="mt-1 text-sm text-muted-foreground">Lekali holds each payment until the buyer receives their order, then pays you minus commission.</p>

      {error ? (
        <div className="mt-6"><Notice tone="error">Could not load your payouts. Please refresh the page.</Notice></div>
      ) : !rows ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="shimmer h-24 rounded-2xl border" />)}</div>
      ) : (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              { label: 'Held by Lekali', value: sum('held'), tone: 'text-amber-500' },
              { label: 'Paid out', value: sum('released'), tone: 'text-emerald-500' },
              { label: 'Commission paid', value: fees, tone: 'text-muted-foreground' },
            ].map((c) => (
              <div key={c.label} className="rounded-2xl border bg-card/40 p-5">
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground">{c.label}</p>
                <p className={cn('mt-2 font-display text-2xl font-bold', c.tone)}>{formatNPR(c.value)}</p>
              </div>
            ))}
          </div>
          {rows.length === 0 ? (
            <div className="mt-6"><EmptyState icon={Wallet} title="No payouts yet" body="When a buyer receives an order, your earnings appear here while Lekali holds them." /></div>
          ) : (
            <ul className="mt-6 divide-y rounded-3xl border bg-card/40">
              {rows.map((r) => {
                const st = payoutStyle[r.status];
                return (
                  <li key={r.id} className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
                    <Link to={`/orders/${r.order_id}`} className="font-mono text-sm font-bold text-foreground hover:text-brand">{r.orders?.order_number ?? 'Order'}</Link>
                    <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold', st.className)}>{st.label}</span>
                    <span className="text-xs text-muted-foreground">{formatDate(r.released_at ?? r.created_at)}</span>
                    <div className="ml-auto text-right text-sm">
                      <p className="font-bold text-foreground">{formatNPR(r.net)}</p>
                      <p className="text-xs text-muted-foreground">{formatNPR(r.gross)} - {(r.rate_bps / 100).toFixed(1)}% fee {formatNPR(r.commission)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
