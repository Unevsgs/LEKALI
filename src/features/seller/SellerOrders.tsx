import { Link } from 'react-router-dom';
import { useCallback, useEffect, useState } from 'react';
import { Loader2, MapPin, Phone, Receipt } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { formatNPR } from '@/lib/format';
import { EmptyState } from '@/components/EmptyState';
import { useAuth } from '@/features/auth/AuthProvider';
import { Notice } from '@/features/auth/FormBits';
import { formatDate, statusStyle, type Order } from '@/features/account/OrdersPage';

const SELLER_ORDER_COLUMNS =
  'id, order_number, status, escrow_status, payment_method, subtotal, delivery_fee, total, created_at, shipping_address, order_items!inner(id, product_id, title, image, seller_name, unit_price, quantity, line_total)';

const nextStep: Record<string, { status: string; label: string }> = {
  placed: { status: 'confirmed', label: 'Accept order' },
  confirmed: { status: 'packed', label: 'Mark packed' },
  packed: { status: 'shipped', label: 'Mark shipped' },
};

type SellerOrder = Order & { shipping_address: Order['shipping_address'] & { phone?: string; street?: string } };

export function SellerOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<SellerOrder[] | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    const { data, error: err } = await supabase
      .from('orders')
      .select(SELLER_ORDER_COLUMNS)
      .eq('order_items.seller_id', user.id)
      .order('created_at', { ascending: false })
      .limit(100);
    if (err) {
      console.error('seller orders failed', err);
      return setError(true);
    }
    setError(false);
    setOrders((data ?? []) as unknown as SellerOrder[]);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  async function advance(order: SellerOrder) {
    const step = nextStep[order.status];
    if (!step) return;
    setBusy(order.id);
    const { error: err } = await supabase.rpc('seller_set_order_status', { p_order_id: order.id, p_status: step.status });
    setBusy(null);
    if (err) {
      console.error('seller order status failed', err);
      if (err.message?.includes('Not authorized')) return toast.error('This order has items from several sellers, so Lekali handles its shipping.');
      return toast.error('Could not update the order. Please refresh and try again.');
    }
    toast.success(`Order ${order.order_number} updated`);
    load();
  }

  const open = orders?.filter((o) => nextStep[o.status]).length ?? 0;

  return (
    <section>
      <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground">Orders</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {orders && open > 0 ? `${open} ${open === 1 ? 'order needs' : 'orders need'} your action.` : 'Accept, pack and ship. Payment is released after the buyer receives the order.'}
      </p>

      <div className="mt-6">
        {error ? (
          <Notice tone="error">Could not load your orders. Please refresh the page.</Notice>
        ) : !orders ? (
          <div className="space-y-3">{[0, 1].map((i) => <div key={i} className="shimmer h-40 rounded-3xl border" />)}</div>
        ) : orders.length === 0 ? (
          <EmptyState icon={Receipt} title="No orders yet" body="When buyers order your items, they appear here with the delivery address and what to send." />
        ) : (
          <ul className="space-y-4">
            {orders.map((o) => {
              const st = statusStyle[o.status] ?? statusStyle.placed;
              const step = nextStep[o.status];
              const yourTotal = o.order_items.reduce((s, i) => s + i.line_total, 0);
              const a = o.shipping_address;
              return (
                <li key={o.id} className="rounded-3xl border bg-card/50 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-foreground">{o.order_number}</span>
                    <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold', st.className)}>{st.label}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold uppercase text-muted-foreground">{o.payment_method}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{formatDate(o.created_at)}</span>
                  </div>
                  <ul className="mt-4 space-y-2">
                    {o.order_items.map((i) => (
                      <li key={i.id} className="flex items-center gap-3">
                        <img src={i.image} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                        <span className="min-w-0 flex-1 line-clamp-1 text-sm text-foreground">{i.title}</span>
                        <span className="shrink-0 text-sm text-muted-foreground">x{i.quantity}</span>
                        <span className="w-24 shrink-0 text-right text-sm font-bold text-foreground">{formatNPR(i.line_total)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t pt-4">
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <p className="font-medium text-foreground">{a.recipient_name}</p>
                      <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {[a.street, a.municipality && `${a.municipality}-${a.ward}`, a.district].filter(Boolean).join(', ')}</p>
                      {a.phone && <p className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> {a.phone}</p>}
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Your items</p>
                        <p className="font-display text-lg font-bold text-foreground">{formatNPR(yourTotal)}</p>
                      </div>
                      <Link to={`/orders/${o.id}`} className="inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-bold text-foreground transition hover:bg-muted">Details & map</Link>
                      {step && (
                        <button type="button" disabled={busy === o.id} onClick={() => advance(o)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:brightness-110 active:scale-95 disabled:opacity-60">
                          {busy === o.id && <Loader2 className="h-4 w-4 animate-spin" />} {step.label}
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
