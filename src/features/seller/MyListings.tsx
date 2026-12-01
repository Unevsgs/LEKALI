import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Loader2, Package, Pause, Pencil, Play, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { formatNPR } from '@/lib/format';
import { EmptyState } from '@/components/EmptyState';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/features/auth/AuthProvider';
import { Notice } from '@/features/auth/FormBits';
import { useCatalog } from '@/features/catalog/CatalogProvider';
import { findCategory } from '@/features/catalog/categories';
import { PRODUCT_COLUMNS, type ProductRow } from '@/features/catalog/product-row';
import { ListingForm } from './ListingForm';

function listingStatus(l: ProductRow) {
  if (l.blocked) return { label: 'Hidden by Lekali', className: 'bg-destructive/15 text-destructive' };
  if (!l.active) return { label: 'Paused', className: 'bg-amber-500/15 text-amber-500' };
  if (l.stock === 0) return { label: 'Sold out', className: 'bg-muted text-muted-foreground' };
  return { label: 'Live', className: 'bg-emerald-500/15 text-emerald-500' };
}

export function MyListings() {
  const { user } = useAuth();
  const { reload: reloadCatalog } = useCatalog();
  const [listings, setListings] = useState<ProductRow[] | null>(null);
  const [error, setError] = useState(false);
  const [editing, setEditing] = useState<ProductRow | 'new' | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    const { data, error: err } = await supabase.from('products').select(PRODUCT_COLUMNS).eq('seller_id', user.id).order('created_at', { ascending: false });
    if (err) {
      console.error('my listings failed', err);
      return setError(true);
    }
    setError(false);
    setListings((data ?? []) as ProductRow[]);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleActive(l: ProductRow) {
    setBusy(l.id);
    const { error: err } = await supabase.rpc('seller_set_listing_active', { p_id: l.id, p_active: !l.active });
    setBusy(null);
    if (err) {
      console.error('toggle listing failed', err);
      return toast.error('Could not update the listing. Please try again.');
    }
    toast.success(l.active ? 'Listing paused' : 'Listing is live again');
    load();
    reloadCatalog();
  }

  function onSaved() {
    setEditing(null);
    load();
    reloadCatalog();
  }

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground">Your listings</h2>
          <p className="mt-1 text-sm text-muted-foreground">Pause anything you cannot fulfil. Paused items are hidden from buyers.</p>
        </div>
        <button type="button" onClick={() => setEditing('new')} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:brightness-110 active:scale-95">
          <Plus className="h-4 w-4" /> New listing
        </button>
      </div>

      <div className="mt-6">
        {error ? (
          <Notice tone="error">Could not load your listings. Please refresh the page.</Notice>
        ) : !listings ? (
          <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="shimmer h-24 rounded-2xl border" />)}</div>
        ) : listings.length === 0 ? (
          <EmptyState icon={Package} title="No listings yet" body="Create your first listing. The form adapts to what you sell, whether it is tea, a phone or a second-hand bike." />
        ) : (
          <ul className="space-y-3">
            {listings.map((l) => {
              const st = listingStatus(l);
              return (
                <li key={l.id} className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card/50 p-3 sm:flex-nowrap sm:p-4">
                  <img src={l.image} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold', st.className)}>{st.label}</span>
                      <span className="text-xs text-muted-foreground">{findCategory(l.category_slug)?.name ?? l.category_slug}</span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-sm font-medium text-foreground">{l.title}</p>
                    <p className="text-sm text-muted-foreground">
                      <span className="font-bold text-foreground">{formatNPR(l.price)}</span>
                      {l.stock != null && <> · {l.stock} in stock</>}
                    </p>
                  </div>
                  <div className="flex w-full gap-2 sm:w-auto">
                    {l.active && !l.blocked && (
                      <Link to={`/p/${l.id}`} aria-label="View on store" className="grid h-10 w-10 place-items-center rounded-xl border text-foreground transition hover:border-primary/50"><Eye className="h-4 w-4" /></Link>
                    )}
                    <button type="button" onClick={() => setEditing(l)} className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-medium text-foreground transition hover:border-primary/50 sm:flex-none">
                      <Pencil className="h-4 w-4" /> Edit
                    </button>
                    {!l.blocked && (
                      <button type="button" disabled={busy === l.id} onClick={() => toggleActive(l)} className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-medium text-foreground transition hover:border-primary/50 disabled:opacity-50 sm:flex-none">
                        {busy === l.id ? <Loader2 className="h-4 w-4 animate-spin" /> : l.active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                        {l.active ? 'Pause' : 'Resume'}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing === 'new' ? 'New listing' : 'Edit listing'}</DialogTitle>
            <DialogDescription>Pick a category and the form shows the details buyers expect for it.</DialogDescription>
          </DialogHeader>
          {editing && <ListingForm key={editing === 'new' ? 'new' : editing.id} listing={editing === 'new' ? undefined : editing} onSaved={onSaved} />}
        </DialogContent>
      </Dialog>
    </section>
  );
}
