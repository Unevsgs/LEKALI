import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, BadgeCheck, Facebook, Moon, Star, Store } from 'lucide-react';
import { Notice } from '@/features/auth/FormBits';
import { NotFoundPage } from '@/features/misc/NotFoundPage';
import { useCatalog } from '@/features/catalog/CatalogProvider';
import { ProductGrid } from '@/features/catalog/ProductGrid';
import { memberSince, usePublicStore } from './store-api';
import { trustScore, TrustBadges, TrustRing } from './TrustBadges';

export function StorePage() {
  const { slug } = useParams();
  const state = usePublicStore({ slug });
  const { products } = useCatalog();
  const sellerId = state.status === 'ready' ? state.store.seller_id : null;
  const listings = useMemo(() => products.filter((p) => p.sellerId === sellerId), [products, sellerId]);

  if (state.status === 'loading') {
    return (
      <div className="container-x py-10">
        <div className="shimmer h-64 rounded-[2rem] border" />
        <div className="mt-8 grid gap-3 sm:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="shimmer h-20 rounded-2xl border" />)}</div>
      </div>
    );
  }
  if (state.status === 'error') return <div className="container-x py-10"><Notice tone="error">Could not load this store. Please refresh the page.</Notice></div>;
  if (state.status === 'missing') return <NotFoundPage />;

  const { store } = state;
  const score = trustScore(store);

  return (
    <div className="container-x py-8 md:py-12">
      <motion.header
        initial={{ opacity: 0, y: 24, rotateX: 8 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformPerspective: 1200 }}
        className="relative overflow-hidden rounded-[2rem] border bg-card/40 p-6 sm:p-10"
      >
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-primary/20 blur-[100px]" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-sky-500/10 blur-[100px]" />
        <div className="relative flex flex-wrap items-start gap-6">
          <span className="grid h-20 w-20 place-items-center rounded-3xl bg-primary text-primary-foreground shadow-[0_20px_60px_-20px_rgba(198,255,61,0.8)]">
            <Store className="h-9 w-9" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">{store.seller_type === 'business' ? 'Business store' : 'Individual seller'} · since {memberSince(store.member_since)}</p>
            <h1 className="mt-2 flex items-center gap-2 font-display text-3xl font-bold leading-[1.15] tracking-[-0.03em] text-foreground sm:text-5xl">
              {store.store_name} {store.kyc_verified && <BadgeCheck className="h-7 w-7 shrink-0 text-brand sm:h-9 sm:w-9" />}
            </h1>
            {store.bio && <p className="mt-3 max-w-2xl text-sm leading-[1.6] text-muted-foreground sm:text-base">{store.bio}</p>}
            <div className="mt-5 flex flex-wrap items-center gap-3 text-sm">
              {store.rating !== null && <span className="inline-flex items-center gap-1 font-bold text-foreground"><Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {store.rating}</span>}
              <span className="text-muted-foreground">{store.live_listings} live listings</span>
              {store.facebook_url && (
                <a href={store.facebook_url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex h-9 items-center gap-2 rounded-full bg-[#1877F2] px-4 text-xs font-bold text-white transition hover:brightness-110">
                  <Facebook className="h-3.5 w-3.5" /> {store.facebook_verified ? 'Verified on Facebook' : 'Facebook profile'} <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border bg-background/40 p-4 backdrop-blur">
            <TrustRing score={score} size={72} />
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground">Trust score</p>
              <p className="text-sm font-bold text-foreground">{score >= 80 ? 'Highly trusted' : score >= 50 ? 'Trusted' : 'New seller'}</p>
            </div>
          </div>
        </div>
        {store.vacation_mode && (
          <p className="relative mt-6 inline-flex items-center gap-2 rounded-full bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-500"><Moon className="h-3.5 w-3.5" /> On holiday, orders may take longer</p>
        )}
      </motion.header>

      <section aria-label="Trust checks" className="mt-8">
        <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-foreground">Why you can trust this seller</h2>
        <div className="mt-4"><TrustBadges store={store} /></div>
      </section>

      <section aria-label="Listings" className="mt-12">
        <h2 className="mb-6 font-display text-xl font-bold tracking-[-0.02em] text-foreground">Listings from {store.store_name}</h2>
        <ProductGrid products={listings} emptyTitle="No live listings" emptyBody="This seller has nothing for sale right now. Check back soon." />
      </section>
    </div>
  );
}
