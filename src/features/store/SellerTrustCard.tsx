import { Link } from 'react-router-dom';
import { ArrowUpRight, Facebook, ShieldAlert, Store } from 'lucide-react';
import { trustScore, TrustBadges, TrustRing } from './TrustBadges';
import { usePublicStore } from './store-api';

export function SellerTrustCard({ sellerId }: { sellerId: string }) {
  const state = usePublicStore({ sellerId });

  if (state.status === 'loading') return <div className="shimmer mt-6 h-48 rounded-3xl border" />;
  if (state.status === 'error') return null;
  if (state.status === 'missing') {
    return (
      <div className="mt-6 flex items-start gap-3 rounded-3xl border border-amber-500/30 bg-amber-500/[0.06] p-5">
        <ShieldAlert className="h-5 w-5 shrink-0 text-amber-500" />
        <p className="text-sm leading-[1.5] text-muted-foreground">This seller's store is not verified yet. Lekali Protect still holds your payment until you receive the order.</p>
      </div>
    );
  }

  const { store } = state;
  return (
    <section aria-label="About the seller" className="mt-6 rounded-3xl border bg-card/40 p-5">
      <div className="flex items-center gap-4">
        <TrustRing score={trustScore(store)} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Seller trust</p>
          <p className="truncate font-display text-lg font-bold text-foreground">{store.store_name}</p>
        </div>
        <Link to={`/store/${store.store_slug}`} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-xs font-bold text-foreground transition hover:border-primary/50 hover:bg-primary/10">
          <Store className="h-3.5 w-3.5" /> Visit store
        </Link>
      </div>
      <div className="mt-4"><TrustBadges store={store} compact /></div>
      {store.facebook_url && (
        <a href={store.facebook_url} target="_blank" rel="noopener noreferrer nofollow" className="mt-4 flex items-center gap-3 rounded-2xl bg-[#1877F2]/10 p-3 text-sm font-bold text-[#5B9BFF] transition hover:bg-[#1877F2]/20">
          <Facebook className="h-4 w-4" /> {store.facebook_verified ? 'Verified Facebook profile' : 'Seller-linked Facebook profile'}
          <ArrowUpRight className="ml-auto h-4 w-4" />
        </a>
      )}
    </section>
  );
}
