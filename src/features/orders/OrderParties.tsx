import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Facebook, MapPin, Phone, Store, User } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface Parties {
  buyer: { id: string; name: string | null; phone: string | null };
  sellers: { id: string; store_name: string; store_slug: string; phone: string | null; business_address: string | null; facebook_url: string | null; facebook_verified: boolean }[];
}

function isParties(v: unknown): v is Parties {
  return !!v && typeof v === 'object' && 'buyer' in v && Array.isArray((v as Parties).sellers);
}

export function OrderParties({ orderId, address }: { orderId: string; address: string }) {
  const [parties, setParties] = useState<Parties | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    supabase.rpc('get_order_parties', { p_order_id: orderId }).then(({ data, error }) => {
      if (!live) return;
      if (error || !isParties(data)) {
        if (error) console.error('parties load failed', error);
        return setFailed(true);
      }
      setParties(data);
    });
    return () => {
      live = false;
    };
  }, [orderId]);

  if (failed) return <p className="rounded-3xl border p-5 text-sm text-muted-foreground">Contact details are not available for this order.</p>;
  if (!parties) return <div className="shimmer h-48 rounded-3xl border" />;

  return (
    <section className="space-y-3">
      {parties.sellers.map((s) => (
        <div key={s.id} className="rounded-3xl border bg-card/40 p-5">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-brand">Seller</p>
          <Link to={`/store/${s.store_slug}`} className="mt-2 flex items-center gap-2 font-bold text-foreground hover:text-brand">
            <Store className="h-4 w-4" /> {s.store_name}
          </Link>
          <div className="mt-3 space-y-2 text-sm text-muted-foreground">
            {s.phone && <a href={`tel:${s.phone}`} className="flex items-center gap-2 hover:text-foreground"><Phone className="h-3.5 w-3.5" /> {s.phone}</a>}
            {s.business_address && <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5" /> {s.business_address}</p>}
            {s.facebook_url && (
              <a href={s.facebook_url} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-2 text-[#5B9BFF] hover:underline">
                <Facebook className="h-3.5 w-3.5" /> Facebook {s.facebook_verified && <BadgeCheck className="h-3.5 w-3.5 text-brand" />}
              </a>
            )}
          </div>
        </div>
      ))}
      <div className="rounded-3xl border bg-card/40 p-5">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-sky-400">Buyer</p>
        <p className="mt-2 flex items-center gap-2 font-bold text-foreground"><User className="h-4 w-4" /> {parties.buyer.name ?? 'Buyer'}</p>
        <div className="mt-3 space-y-2 text-sm text-muted-foreground">
          {parties.buyer.phone && <a href={`tel:${parties.buyer.phone}`} className="flex items-center gap-2 hover:text-foreground"><Phone className="h-3.5 w-3.5" /> {parties.buyer.phone}</a>}
          <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {address}</p>
        </div>
      </div>
    </section>
  );
}
