import { useSearchParams } from 'react-router-dom';
import { searchProducts } from './search';
import { ProductGrid } from './ProductGrid';
import { useCatalog } from './CatalogProvider';

export function SearchPage() {
  const [params] = useSearchParams();
  const q = params.get('q')?.trim() ?? '';
  const { products } = useCatalog();
  const results = searchProducts(products, q);

  return (
    <div className="container-x pt-8">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">Search</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-4xl">
        {q ? <>Results for "{q}"</> : 'What are you looking for?'}
      </h1>
      <div className="mt-8">
        <ProductGrid
          key={q}
          products={results}
          emptyTitle={q ? 'Nothing found' : 'Start typing to search'}
          emptyBody={q ? 'Try a different word, or Romanized Nepali like "chiya", "maha" or "dudh".' : 'Use the search bar above to find products across every category.'}
        />
      </div>
    </div>
  );
}
