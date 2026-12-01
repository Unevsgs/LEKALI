import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, Loader2, LocateFixed, LocateOff } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { formatNPR } from '@/lib/format';
import { Notice } from '@/features/auth/FormBits';
import { useAuth } from '@/features/auth/AuthProvider';
import { NotFoundPage } from '@/features/misc/NotFoundPage';
import { formatDate, ORDER_COLUMNS, statusStyle, type Order } from '@/features/account/OrdersPage';
import { DisputeDialog, disputeReasons, type DisputeReason } from './DisputeDialog';
import { EscrowTimeline } from './EscrowTimeline';
import { LiveMap } from './LiveMap';
import { OrderParties } from './OrderParties';
import { distanceKm, useOrderLocations, useShareLocation } from './useOrderLocations';

type FullOrder = Order & { buyer_id: string; delivered_at: string | null; buyer_confirmed_at: string | null; shipping_address: Order['shipping_address'] & { street?: string } };
interface Dispute { id: string; reason: DisputeReason; details: string; status: 'open' | 'refunded' | 'released'; resolution_note: string | null; created_at: string }

export function OrderDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState<FullOrder | null | undefined>(undefined);
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const { locations, reload } = useOrderLocations(id);
  const share = useShareLocation(id, reload);

  const load = useCallback(async () => {
    if (!id) return;
    const [o, d] = await Promise.all([
      supabase.from('orders').select(`${ORDER_COLUMNS}, buyer_id, delivered_at, buyer_confirmed_at`).eq('id', id).maybeSingle(),
      supabase.from('disputes').select('id, reason, details, status, resolution_note, created_at').eq('order_id', id).order('created_at', { ascending: false }),
    ]);
    if (o.error || d.error) {
      console.error('order detail failed', o.error ?? d.error);
      return setError(true);
    }
    setError(false);
    setOrder((o.data as unknown as FullOrder | null) ?? null);
    setDisputes((d.data ?? []) as Dispute[]);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <div className="container-x py-10"><Notice tone="error">Could not load this order. Please refresh the page.</Notice></div>;
  if (order === undefined) return <div className="container-x py-10"><div className="shimmer h-10 w-64 rounded-xl" /><div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]"><div className="shimmer h-96 rounded-3xl border" /><div className="shimmer h-96 rounded-3xl border" /></div></div>;
  if (order === null) return <NotFoundPage />;

  const isBuyer = order.buyer_id === user?.id;
  const st = statusStyle[order.status] ?? statusStyle.placed;
  const openDispute = disputes.find((d) => d.status === 'open');
  const canShare = order.status !== 'cancelled' && !order.buyer_confirmed_at;
  const canConfirm = isBuyer && ['shipped', 'delivered'].includes(order.status) && !order.buyer_confirmed_at && !openDispute;
  const canDispute = isBuyer && ['shipped', 'delivered'].includes(order.status) && !['released', 'refunded'].includes(order.escrow_status) && !openDispute;
  const a = order.shipping_address;
  const address = [a.street, a.municipality && `${a.municipality}-${a.ward}`, a.district].filter(Boolean).join(', ');
  const buyerLoc = locations.find((l) => l.party === 'buyer');
  const sellerLoc = locations.find((l) => l.party === 'seller');

  async function confirmReceived() {
    if (!window.confirm('Confirm you received everything in good condition? Lekali will then release payment to the seller.')) return;
    setBusy(true);
    const { error: err } = await supabase.rpc('confirm_order_received', { p_order_id: order!.id });
    setBusy(false);
    if (err) {
      console.error('confirm failed', err);
      return toast.error('Could not confirm this order. Please refresh and try again.');
    }
    toast.success('Thanks! Order confirmed.');
    share.stop();
    load();
  }

  return (
    <div className="container-x py-8 md:py-12">
      <Link to={isBuyer ? '/account/orders' : '/seller?tab=orders'} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Back to orders</Link>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="font-mono text-2xl font-bold text-foreground sm:text-3xl">{order.order_number}</h1>
        <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold', st.className)}>{st.label}</span>
        <span className="text-sm text-muted-foreground">{formatDate(order.created_at)}</span>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          <EscrowTimeline status={order.status} escrow={order.escrow_status} />

          {openDispute && (
            <Notice tone="warning">Dispute open: {disputeReasons[openDispute.reason]}. Lekali is holding the payment while our team reviews.</Notice>
          )}
          {disputes.filter((d) => d.status !== 'open').map((d) => (
            <Notice key={d.id} tone="success">Dispute resolved ({d.status === 'refunded' ? 'refunded to buyer' : 'paid to seller'}){d.resolution_note ? `: ${d.resolution_note}` : ''}</Notice>
          ))}

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-foreground">Live tracking</h2>
                <p className="text-sm text-muted-foreground">
                  {buyerLoc && sellerLoc ? `${distanceKm(buyerLoc, sellerLoc).toFixed(1)} km between seller and buyer` : 'Visible only to the buyer, the seller and Lekali.'}
                </p>
              </div>
              {canShare && (
                share.state === 'on' || share.state === 'starting' ? (
                  <button type="button" onClick={share.stop} className="inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-bold text-foreground transition hover:bg-muted">
                    {share.state === 'starting' ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateOff className="h-4 w-4" />} Stop sharing
                  </button>
                ) : (
                  <button type="button" onClick={share.start} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:brightness-110 active:scale-95">
                    <LocateFixed className="h-4 w-4" /> Share my live location
                  </button>
                )
              )}
            </div>
            {share.state === 'denied' && <Notice tone="warning">Location permission was blocked. Allow location for this site in your browser settings, then try again.</Notice>}
            {share.state === 'unsupported' && <Notice tone="warning">This device cannot share its location.</Notice>}
            {share.state === 'error' && <Notice tone="error">Could not share your location. Please try again.</Notice>}
            <LiveMap locations={locations} />
          </section>

          <section className="rounded-3xl border bg-card/40 p-5">
            <h2 className="font-bold text-foreground">Items</h2>
            <ul className="mt-4 space-y-3">
              {order.order_items.map((it) => (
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
            {isBuyer && (
              <dl className="mt-4 space-y-1 border-t pt-4 text-sm">
                <div className="flex justify-between text-muted-foreground"><dt>Subtotal</dt><dd>{formatNPR(order.subtotal)}</dd></div>
                <div className="flex justify-between text-muted-foreground"><dt>Delivery</dt><dd>{order.delivery_fee ? formatNPR(order.delivery_fee) : 'Free'}</dd></div>
                <div className="flex justify-between font-bold text-foreground"><dt>Total</dt><dd>{formatNPR(order.total)}</dd></div>
              </dl>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          {(canConfirm || canDispute) && (
            <div className="space-y-3 rounded-3xl border border-primary/30 bg-primary/[0.06] p-5">
              <p className="text-sm font-bold text-foreground">Got your order?</p>
              {canConfirm && (
                <button type="button" disabled={busy} onClick={confirmReceived} className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-bold text-primary-foreground transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Yes, all good
                </button>
              )}
              {canDispute && (
                <button type="button" onClick={() => setDisputeOpen(true)} className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border text-sm font-bold text-foreground transition hover:border-destructive/50 hover:text-destructive">
                  <AlertTriangle className="h-4 w-4" /> Report a problem
                </button>
              )}
            </div>
          )}
          <OrderParties orderId={order.id} address={address} />
        </aside>
      </div>

      <DisputeDialog orderId={order.id} open={disputeOpen} onOpenChange={setDisputeOpen} onOpened={load} />
    </div>
  );
}
