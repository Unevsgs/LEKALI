import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpDown, PackageOpen } from 'lucide-react';
import { ProductCard } from './ProductCard';
import type { Product } from './types';
import { useCatalog } from './CatalogProvider';
import { CatalogError, GridSkeleton } from './CatalogStates';

type SortKey = 'relevance' | 'price-asc' | 'price-desc' | 'rating';

const sortLabels: Record<SortKey, string> = {
  relevance: 'Recommended',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
  rating: 'Top rated',
};

function sortProducts(list: Product[], key: SortKey) {
  const copy = [...list];
  if (key === 'price-asc') copy.sort((a, b) => a.price - b.price);
  if (key === 'price-desc') copy.sort((a, b) => b.price - a.price);
  if (key === 'rating') copy.sort((a, b) => b.rating - a.rating);
  return copy;
}

export function ProductGrid({ products, emptyTitle, emptyBody }: { products: Product[]; emptyTitle: string; emptyBody: string }) {
  const [sort, setSort] = useState<SortKey>('relevance');
  const sorted = useMemo(() => sortProducts(products, sort), [products, sort]);
  const { status } = useCatalog();

  if (status === 'loading') return <GridSkeleton />;
  if (status === 'error') return <CatalogError />;

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl glass px-6 py-20 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-2xl bg-muted text-muted-foreground">
          <PackageOpen className="h-8 w-8" />
        </span>
        <h3 className="mt-5 font-display text-xl font-bold text-foreground">{emptyTitle}</h3>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">{emptyBody}</p>
        <Link to="/sell" className="mt-6 inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:brightness-110">
          List an item
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{products.length}</span> {products.length === 1 ? 'listing' : 'listings'}
        </p>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <ArrowUpDown className="h-4 w-4" />
          <span className="sr-only">Sort by</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="h-10 rounded-full border border-input bg-muted/60 px-3 text-sm text-foreground outline-none focus:border-primary/60"
          >
            {(Object.keys(sortLabels) as SortKey[]).map((k) => (
              <option key={k} value={k} className="bg-background">{sortLabels[k]}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {sorted.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </div>
  );
}
