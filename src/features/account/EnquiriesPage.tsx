import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, HandCoins, MessageCircle, MessagesSquare } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { formatNPR } from '@/lib/format';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/features/auth/FormBits';
import { useCatalog } from '@/features/catalog/CatalogProvider';
import { formatDate } from './OrdersPage';

interface Inquiry {
  id: string;
  product_id: string;
  kind: 'offer' | 'contact' | 'booking';
  offer_amount: number | null;
  message: string;
  preferred_date: string | null;
  status: string;
  created_at: string;
}

const kindMeta = {
  offer: { label: 'Offer', icon: HandCoins },
  contact: { label: 'Message', icon: MessageCircle },
  booking: { label: 'Booking', icon: CalendarClock },
};

const statusClass: Record<string, string> = {
  sent: 'bg-sky-500/15 text-sky-500',
  seen: 'bg-muted text-muted-foreground',
  accepted: 'bg-emerald-500/15 text-emerald-500',
  declined: 'bg-destructive/15 text-destructive',
};

export function EnquiriesPage() {
  const { byId } = useCatalog();
  const [items, setItems] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data, error: err } = await supabase
        .from('inquiries')
        .select('id, product_id, kind, offer_amount, message, preferred_date, status, created_at')
        .order('created_at', { ascending: false });
      if (!active) return;
      if (err) {
        console.error('inquiries load failed', err);
        setError(true);
      } else {
        setItems((data ?? []) as Inquiry[]);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section>
      <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground">Offers & enquiries</h2>
      <p className="mt-1 text-sm text-muted-foreground">Offers on second-hand items, seller messages and service bookings.</p>
      {loading ? (
        <div className="mt-6 space-y-3">{[0, 1, 2].map((i) => <div key={i} className="shimmer h-24 rounded-2xl border" />)}</div>
      ) : error ? (
        <div className="mt-6"><Notice tone="error">Could not load your enquiries. Please refresh the page.</Notice></div>
      ) : items.length === 0 ? (
        <div className="mt-6"><EmptyState icon={MessagesSquare} title="No enquiries yet" body="Make an offer on a second-hand item or contact a seller about a vehicle or property." action={{ label: 'Browse second hand', to: '/c/second-hand' }} /></div>
      ) : (
        <ul className="mt-6 space-y-3">
          {items.map((q) => {
            const product = byId(q.product_id);
            const meta = kindMeta[q.kind];
            return (
              <li key={q.id} className="flex gap-4 rounded-2xl border bg-card/50 p-4">
                {product && <img src={product.image} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-brand"><meta.icon className="h-3.5 w-3.5" /> {meta.label}</span>
                    <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold capitalize', statusClass[q.status] ?? statusClass.sent)}>{q.status}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{formatDate(q.created_at)}</span>
                  </div>
                  <Link to={`/p/${q.product_id}`} className="mt-1 line-clamp-1 text-sm font-medium text-foreground hover:text-brand">{product?.title ?? 'Listing'}</Link>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {q.offer_amount != null && <span className="font-bold text-foreground">{formatNPR(q.offer_amount)} · </span>}
                    {q.preferred_date && <span className="font-bold text-foreground">{formatDate(q.preferred_date)} · </span>}
                    {q.message}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
