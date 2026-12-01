import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { usePreferences } from '@/lib/preferences';
import { searchCategories, searchProducts } from '@/features/catalog/search';
import { useCatalog } from '@/features/catalog/CatalogProvider';
import { formatNPR } from '@/lib/format';

const popular = ['chiya', 'pashmina', 'mobile', 'maha', 'laptop'];

export function SearchBar({ initialQuery = '' }: { initialQuery?: string }) {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const { products } = useCatalog();
  const [query, setQuery] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const go = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setQuery(trimmed);
    setOpen(false);
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    go(query);
  };

  const productHits = searchProducts(products, query).slice(0, 4);
  const categoryHits = searchCategories(query).slice(0, 3);

  return (
    <div ref={wrapRef} className="relative w-full">
      <form onSubmit={onSubmit} role="search" className="group relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition group-focus-within:text-brand" />
        <input
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
          placeholder={t('searchPlaceholder')}
          aria-label="Search products"
          className="h-11 w-full rounded-full border border-input bg-muted/60 pl-11 pr-24 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary/60 focus:bg-background focus:ring-4 focus:ring-primary/10"
        />
        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-[4.5rem] top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        <button type="submit" className="absolute right-1.5 top-1/2 h-8 -translate-y-1/2 rounded-full bg-primary px-4 text-xs font-bold text-primary-foreground transition hover:brightness-110">
          Search
        </button>
      </form>

      {open && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl glass-strong border p-2 shadow-2xl animate-in fade-in slide-in-from-top-2">
          {!query.trim() ? (
            <div className="p-3">
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">Popular searches</p>
              <div className="flex flex-wrap gap-2">
                {popular.map((p) => (
                  <button key={p} type="button" onClick={() => go(p)} className="rounded-full bg-muted px-3 py-1.5 text-sm text-foreground transition hover:bg-primary hover:text-primary-foreground">
                    {p}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">Tip: Romanized Nepali works too. Try "chiya" for tea.</p>
            </div>
          ) : productHits.length === 0 && categoryHits.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">No matches for "{query}". Press Search to look everywhere.</p>
          ) : (
            <ul className="space-y-0.5">
              {categoryHits.map((c) => (
                <li key={c.slug}>
                  <button type="button" onClick={() => { setOpen(false); navigate(`/c/${c.slug}`); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-muted">
                    <c.icon className="h-4 w-4 text-brand" />
                    <span className="flex-1 text-foreground">{c.name}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </li>
              ))}
              {productHits.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => go(p.title)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-muted">
                    <img src={p.image} alt="" className="h-10 w-10 rounded-lg object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-foreground">{p.title}</span>
                      <span className="text-xs text-muted-foreground">{formatNPR(p.price)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
