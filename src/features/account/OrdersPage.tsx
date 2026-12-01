import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, MapPinned, Package, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { formatNPR } from '@/lib/format';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/features/auth/FormBits';
import { useAuth } from '@/features/auth/AuthProvider';

export interface OrderItem {
  id: string;
  product_id: string;
  title: string;
  image: string;
  seller_name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface Order {
  id: string;
  order_number: string;
  status: string;
  escrow_status: string;
  payment_method: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  created_at: string;
  shipping_address: { recipient_name?: string; municipality?: string; ward?: number; district?: string };
  order_items: OrderItem[];
}

export const ORDER_COLUMNS =
  'id, order_number, status, escrow_status, payment_method, subtotal, delivery_fee, total, created_at, shipping_address, order_items(id, product_id, title, image, seller_name, unit_price, quantity, line_total)';

export const statusStyle: Record<string, { label: string; className: string }> = {
  placed: { label: 'Placed', className: 'bg-sky-500/15 text-sky-500' },
  awaiting_payment: { label: 'Awaiting payment', className: 'bg-amber-500/15 text-amber-500' },
  confirmed: { label: 'Confirmed', className: 'bg-primary/15 text-brand' },
  packed: { label: 'Packed', className: 'bg-primary/15 text-brand' },
  shipped: { label: 'On the way', className: 'bg-primary/15 text-brand' },
  delivered: { label: 'Delivered', className: 'bg-emerald-500/15 text-emerald-500' },
  cancelled: { label: 'Cancelled', className: 'bg-destructive/15 text-destructive' },
};

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function OrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [pending, setPending] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    const { data, error: err } = await supabase.from('orders').select(ORDER_COLUMNS).eq('buyer_id', user.id).order('created_at', { ascending: false });
    if (err) {
      console.error('orders load failed', err);
      setError(true);
    } else {
      setError(false);
      setOrders((data ?? []) as unknown as Order[]);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  async function cancel(order: Order) {
    if (!window.confirm(`Cancel order ${order.order_number}?`)) return;
    setPending(order.id);
    const { error: err } = await supabase.rpc('cancel_order', { p_order_id: order.id });
    setPending(null);
    if (err) {
      console.error('cancel failed', err);
      toast.error('This order can no longer be cancelled.');
      return;
    }
    toast.success(`Order ${order.order_number} cancelled`);
    load();
  }

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground">My orders</h2>
          <p className="mt-1 text-sm text-muted-foreground">Track deliveries and manage recent purchases.</p>
        </div>
        {!loading && <button type="button" onClick={() => { setLoading(true); load(); }} className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold text-foreground transition hover:bg-muted"><RefreshCw className="h-3.5 w-3.5" /> Refresh</button>}
      </div>

      {loading ? (
        <div className="mt-6 space-y-4">{[0, 1].map((i) => <div key={i} className="shimmer h-40 rounded-2xl border" />)}</div>
      ) : error ? (
        <div className="mt-6"><Notice tone="error">Could not load your orders. Please refresh the page.</Notice></div>
      ) : orders.length === 0 ? (
        <div className="mt-6"><EmptyState icon={Package} title="No orders yet" body="When you place an order it appears here with live status." action={{ label: 'Start shopping', to: '/c/all' }} /></div>
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map((o) => {
            const s = statusStyle[o.status] ?? statusStyle.placed;
            return (
              <li key={o.id} className="rounded-2xl border bg-card/50 p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-sm font-bold text-foreground">{o.order_number}</span>
                  <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold', s.className)}>{s.label}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{formatDate(o.created_at)}</span>
                </div>
                <ul className="mt-4 space-y-3">
                  {o.order_items.map((it) => (
                    <li key={it.id} className="flex items-center gap-3">
                      <img src={it.image} alt="" className="h-14 w-14 rounded-xl object-cover" />
                      <div className="min-w-0 flex-1">
                        <Link to={`/p/${it.product_id}`} className="line-clamp-1 text-sm font-medium text-foreground hover:text-brand">{it.title}</Link>
                        <p className="text-xs text-muted-foreground">{it.seller_name} · {it.quantity} x {formatNPR(it.unit_price)}</p>
                      </div>
                      <span className="text-sm font-medium text-foreground">{formatNPR(it.line_total)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap items-center gap-3 border-t pt-4 text-sm">
                  <span className="text-muted-foreground">Cash on delivery · to {o.shipping_address.municipality}-{o.shipping_address.ward}, {o.shipping_address.district}</span>
                  <span className="ml-auto font-bold text-foreground">{formatNPR(o.total)}</span>
                  {o.status !== 'cancelled' && (
                    <Link to={`/orders/${o.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-bold text-primary-foreground transition hover:brightness-110">
                      <MapPinned className="h-3.5 w-3.5" /> Track & manage
                    </Link>
                  )}
                  {o.status === 'placed' && (
                    <button type="button" disabled={pending === o.id} onClick={() => cancel(o)} className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold text-destructive transition hover:bg-destructive/10 disabled:opacity-50">
                      {pending === o.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Cancel
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
