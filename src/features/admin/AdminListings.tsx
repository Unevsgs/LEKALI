import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Search, Tags } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { formatNPR } from '@/lib/format';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/features/auth/FormBits';
import { useCatalog } from '@/features/catalog/CatalogProvider';

interface Listing {
  id: string;
  title: string;
  template: string;
  category_slug: string;
  price: number;
  image: string;
  seller_name: string;
  stock: number | null;
  blocked: boolean;
}

export function AdminListings() {
  const { reload: reloadCatalog } = useCatalog();
  const [rows, setRows] = useState<Listing[] | null>(null);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: err } = await supabase.from('products').select('id, title, template, category_slug, price, image, seller_name, stock, blocked').order('title');
    if (err) {
      console.error('admin listings failed', err);
      return setError(true);
    }
    setError(false);
    setRows((data ?? []) as Listing[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (rows ?? []).filter((r) => !q || r.title.toLowerCase().includes(q) || r.seller_name.toLowerCase().includes(q));
  }, [rows, query]);

  async function toggle(l: Listing) {
    setBusy(l.id);
    const { error: err } = await supabase.rpc('admin_set_product_active', { p_product_id: l.id, p_active: l.blocked });
    setBusy(null);
    if (err) {
      console.error('moderation failed', err);
      return toast.error('Could not update that listing.');
    }
    toast.success(l.blocked ? 'Listing is live again' : 'Listing hidden from buyers');
    reloadCatalog();
    setRows((r) => r?.map((x) => (x.id === l.id ? { ...x, blocked: !l.blocked } : x)) ?? null);
  }

  if (error) return <Notice tone="error">Could not load listings. Please refresh.</Notice>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-foreground">Listings moderation</h2>
        <label className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title or seller" className="h-10 w-full rounded-full border bg-background/60 pl-9 pr-4 text-sm text-foreground outline-none focus:border-primary/70" />
        </label>
      </div>
      <div className="mt-5">
        {!rows ? (
          <div className="space-y-2">{[0, 1, 2, 3].map((i) => <div key={i} className="shimmer h-16 rounded-xl border" />)}</div>
        ) : visible.length === 0 ? (
          <EmptyState icon={Tags} title="No listings found" body="Try a different search." />
        ) : (
          <ul className="divide-y rounded-2xl border">
            {visible.map((l) => (
              <li key={l.id} className={cn('flex items-center gap-3 p-3', l.blocked && 'opacity-60')}>
                <img src={l.image} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" loading="lazy" />
                <div className="min-w-0 flex-1">
                  <Link to={`/p/${l.id}`} className="block truncate text-sm font-bold text-foreground hover:text-brand">{l.title}</Link>
                  <p className="truncate text-xs text-muted-foreground">{l.seller_name} · {formatNPR(l.price)} · {l.stock == null ? 'No stock limit' : `${l.stock} in stock`}</p>
                </div>
                <button type="button" disabled={busy === l.id} onClick={() => toggle(l)} className={cn('inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3 text-xs font-bold transition disabled:opacity-50', !l.blocked ? 'text-muted-foreground hover:border-destructive/50 hover:text-destructive' : 'border-primary/50 text-brand hover:bg-primary/10')}>
                  {busy === l.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : !l.blocked ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span className="hidden sm:inline">{!l.blocked ? 'Hide' : 'Restore'}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
