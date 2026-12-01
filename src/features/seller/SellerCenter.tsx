import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BadgeCheck, Clock, Package, Receipt, ShieldAlert, ShieldCheck, Sparkles, Store, Wallet, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { PageHeading } from '@/components/EmptyState';
import { Notice } from '@/features/auth/FormBits';
import { useAuth } from '@/features/auth/AuthProvider';
import { KycPanel } from './KycPanel';
import { MyListings } from './MyListings';
import { SellerOrders } from './SellerOrders';
import { SellerPayouts } from './SellerPayouts';
import { TrustProfileForm } from './TrustProfileForm';
import { StoreSetupForm } from './StoreSetupForm';
import { SELLER_COLUMNS, type KycStatus, type SellerProfile } from './seller-types';

const statusCopy: Record<KycStatus, { icon: typeof Clock; title: string; body: string; tone: string }> = {
  not_submitted: { icon: ShieldAlert, title: 'Verify your store', body: 'Upload your documents and submit them for review to start selling.', tone: 'text-amber-500 bg-amber-500/15' },
  submitted: { icon: Clock, title: 'Under review', body: 'Our team is checking your documents. You will see the result here.', tone: 'text-sky-500 bg-sky-500/15' },
  approved: { icon: BadgeCheck, title: 'Verified seller', body: 'Your store is verified. Buyers see the verified badge on your listings.', tone: 'text-emerald-500 bg-emerald-500/15' },
  rejected: { icon: XCircle, title: 'Changes needed', body: 'Some documents were not accepted. Check the notes, upload new files and resubmit.', tone: 'text-destructive bg-destructive/15' },
};

const tabs = [
  { id: 'listings', label: 'Listings', icon: Package },
  { id: 'orders', label: 'Orders', icon: Receipt },
  { id: 'payouts', label: 'Payouts', icon: Wallet },
  { id: 'trust', label: 'Trust profile', icon: Sparkles },
  { id: 'verification', label: 'Verification', icon: ShieldCheck },
] as const;

export function SellerCenter() {
  const { user, refreshProfile } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = tabs.find((t) => t.id === params.get('tab'))?.id ?? 'listings';
  const [seller, setSeller] = useState<SellerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const { data, error: err } = await supabase.from('seller_profiles').select(SELLER_COLUMNS).eq('user_id', user.id).maybeSingle();
    if (err) {
      console.error('seller load failed', err);
      setError(true);
    } else {
      setError(false);
      setSeller(data as SellerProfile | null);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="container-x py-10">
        <div className="shimmer h-10 w-64 rounded-xl" />
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]"><div className="shimmer h-72 rounded-3xl border" /><div className="shimmer h-72 rounded-3xl border" /></div>
      </div>
    );
  }

  if (error) {
    return <div className="container-x py-10"><Notice tone="error">Could not load Seller Center. Please refresh the page.</Notice></div>;
  }

  if (!seller) {
    return (
      <div className="container-x py-10">
        <div className="mx-auto max-w-xl">
          <PageHeading eyebrow="Seller Center" title="Open your Lekali store" body="Takes about two minutes. You can edit these details later." />
          <div className="mt-8 rounded-3xl border bg-card/40 p-6"><StoreSetupForm onCreated={() => { load(); refreshProfile(); }} /></div>
        </div>
      </div>
    );
  }

  const s = statusCopy[seller.kyc_status];

  const overview = (
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="flex items-start gap-4 rounded-3xl border bg-card/40 p-5 sm:p-6">
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${s.tone}`}><s.icon className="h-5 w-5" /></span>
            <div>
              <h2 className="text-lg font-bold text-foreground">{s.title}</h2>
              <p className="mt-1 text-sm leading-[1.5] text-muted-foreground">{s.body}</p>
            </div>
          </section>
          <KycPanel seller={seller} onChanged={load} />
        </div>

        <aside className="space-y-4">
          {!seller.verified && (
            <div className="rounded-3xl border bg-card/40 p-6">
              <Package className="h-6 w-6 text-brand" />
              <h2 className="mt-3 font-bold text-foreground">Your listings</h2>
              <p className="mt-1 text-sm leading-[1.5] text-muted-foreground">Once verified you can list products with a form that adapts to each category.</p>
            </div>
          )}
          <div className="rounded-3xl border bg-card/40 p-6">
            <h2 className="font-bold text-foreground">Fees</h2>
            <p className="mt-1 text-sm text-muted-foreground">No monthly fee. Commission only on sales.</p>
            <Link to="/sell#fees" className="mt-3 inline-block text-sm font-bold text-brand hover:underline">View commission rates</Link>
          </div>
        </aside>
      </div>
  );

  return (
    <div className="container-x py-10">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary text-primary-foreground"><Store className="h-7 w-7" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">Seller Center</p>
          <h1 className="flex items-center gap-2 truncate font-display text-3xl font-bold tracking-[-0.03em] text-foreground">
            {seller.store_name} {seller.verified && <BadgeCheck className="h-6 w-6 shrink-0 text-brand" />}
          </h1>
          <Link to={`/store/${seller.store_slug}`} className="text-sm text-muted-foreground hover:text-brand">lekali.com/store/{seller.store_slug} · {seller.seller_type === 'business' ? 'Business' : 'Individual'}</Link>
        </div>
      </div>

      {seller.verified ? (
        <>
          <nav aria-label="Seller Center sections" className="no-scrollbar mt-8 flex gap-2 overflow-x-auto border-b">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setParams({ tab: t.id }, { replace: true })}
                aria-current={tab === t.id ? 'page' : undefined}
                className={cn('-mb-px inline-flex h-12 shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-medium transition', tab === t.id ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground')}
              >
                <t.icon className="h-4 w-4" /> {t.label}
              </button>
            ))}
          </nav>
          <div className="mt-8">
            {tab === 'listings' && <MyListings />}
            {tab === 'orders' && <SellerOrders />}
            {tab === 'payouts' && <SellerPayouts />}
            {tab === 'trust' && <TrustProfileForm seller={seller} onSaved={load} />}
            {tab === 'verification' && overview}
          </div>
        </>
      ) : (
        <div className="mt-8">{overview}</div>
      )}
    </div>
  );
}
