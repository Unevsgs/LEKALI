import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Package } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { formatNPR } from '@/lib/format';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/features/auth/FormBits';
import { formatDate, ORDER_COLUMNS, statusStyle, type Order } from '@/features/account/OrdersPage';

const PAGE = 15;
const filters = ['all', 'placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'] as const;
const nextStep: Record<string, { status: string; label: string }> = {
  placed: { status: 'confirmed', label: 'Confirm' },
  awaiting_payment: { status: 'confirmed', label: 'Confirm' },
  confirmed: { status: 'packed', label: 'Mark packed' },
  packed: { status: 'shipped', label: 'Mark shipped' },
  shipped: { status: 'delivered', label: 'Mark delivered' },
};
const cancellable = ['placed', 'awaiting_payment', 'confirmed', 'packed'];

export function AdminOrders() {
  const [filter, setFilter] = useState<(typeof filters)[number]>('all');
  const [page, setPage] = useState(0);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setOrders(null);
    let q = supabase.from('orders').select(ORDER_COLUMNS, { count: 'exact' }).order('created_at', { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1);
    if (filter !== 'all') q = q.eq('status', filter);
    const { data, error: err, count } = await q;
    if (err) {
      console.error('admin orders failed', err);
      return setError(true);
    }
    setError(false);
    setTotal(count ?? 0);
    setOrders((data ?? []) as unknown as Order[]);
  }, [filter, page]);

  useEffect(() => {
    load();
  }, [load]);

  async function move(o: Order, status: string) {
    setBusy(o.id + status);
    const { error: err } = await supabase.rpc('admin_set_order_status', { p_order_id: o.id, p_status: status });
    setBusy(null);
    if (err) {
      console.error('status change failed', err);
      return toast.error('Could not update that order. It may have changed, refresh and try again.');
    }
    toast.success(`${o.order_number} marked ${statusStyle[status]?.label.toLowerCase() ?? status}`);
    load();
  }

  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <div>
      <h2 className="text-xl font-bold text-foreground">Orders</h2>
      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
        {filters.map((f) => (
          <button key={f} type="button" onClick={() => { setFilter(f); setPage(0); }} className={cn('h-9 shrink-0 rounded-full border px-4 text-xs font-bold capitalize transition', filter === f ? 'border-primary bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
            {f === 'all' ? 'All' : statusStyle[f].label}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {error ? (
          <Notice tone="error">Could not load orders. Please refresh.</Notice>
        ) : !orders ? (
          <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="shimmer h-24 rounded-2xl border" />)}</div>
        ) : orders.length === 0 ? (
          <EmptyState icon={Package} title="No orders here" body="Orders matching this filter will appear here." />
        ) : (
          <ul className="space-y-3">
            {orders.map((o) => {
              const s = statusStyle[o.status] ?? statusStyle.placed;
              const next = nextStep[o.status];
              return (
                <li key={o.id} className="rounded-2xl border bg-background/40 p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-sm font-bold text-foreground">{o.order_number}</span>
                    <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold', s.className)}>{s.label}</span>
                    <span className="text-xs uppercase text-muted-foreground">{o.payment_method}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{formatDate(o.created_at)}</span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {o.order_items.length} item{o.order_items.length === 1 ? '' : 's'} · {o.shipping_address.recipient_name ?? 'Buyer'}, {o.shipping_address.municipality ?? ''} {o.shipping_address.district ? `(${o.shipping_address.district})` : ''}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="mr-auto font-bold text-foreground">{formatNPR(o.total)}</span>
                    {cancellable.includes(o.status) && (
                      <button type="button" disabled={busy != null} onClick={() => move(o, 'cancelled')} className="inline-flex h-9 items-center gap-2 rounded-full border px-4 text-xs font-bold text-muted-foreground transition hover:border-destructive/50 hover:text-destructive disabled:opacity-50">
                        {busy === o.id + 'cancelled' && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Cancel
                      </button>
                    )}
                    {next && (
                      <button type="button" disabled={busy != null} onClick={() => move(o, next.status)} className="inline-flex h-9 items-center gap-2 rounded-full bg-primary px-4 text-xs font-bold text-primary-foreground transition hover:brightness-110 disabled:opacity-50">
                        {busy === o.id + next.status && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {next.label}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {pages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-3 text-sm">
          <button type="button" aria-label="Previous page" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="grid h-9 w-9 place-items-center rounded-full border transition hover:bg-muted disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
          <span className="text-muted-foreground">Page {page + 1} of {pages}</span>
          <button type="button" aria-label="Next page" disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)} className="grid h-9 w-9 place-items-center rounded-full border transition hover:bg-muted disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
        </div>
      )}
    </div>
  );
}
