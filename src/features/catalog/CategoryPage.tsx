import { Link, useParams } from 'react-router-dom';
import { ChevronRight, LayoutGrid } from 'lucide-react';
import { usePreferences } from '@/lib/preferences';
import { findCategory } from './categories';
import { useCatalog } from './CatalogProvider';
import { ProductGrid } from './ProductGrid';
import { NotFoundPage } from '@/features/misc/NotFoundPage';

export function CategoryPage() {
  const { slug } = useParams();
  const { lang } = usePreferences();
  const { products } = useCatalog();
  const isAll = slug === 'all';
  const category = findCategory(slug);

  if (!isAll && !category) return <NotFoundPage />;

  const name = isAll ? 'All Products' : lang === 'ne' ? category!.nameNe : category!.name;
  const Icon = category?.icon ?? LayoutGrid;
  const list = isAll ? products : products.filter((p) => p.categorySlug === slug);

  return (
    <div className="container-x pt-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-muted-foreground">
        <Link to="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to="/categories" className="hover:text-foreground">Categories</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-foreground">{name}</span>
      </nav>

      <header className="relative mt-6 overflow-hidden rounded-[2rem] glass p-6 sm:p-10">
        {category?.image && (
          <>
            <img src={category.image} alt="" className="absolute inset-y-0 right-0 hidden h-full w-1/2 object-cover opacity-60 md:block" />
            <div className="absolute inset-y-0 right-0 hidden w-1/2 bg-gradient-to-r from-background to-transparent md:block" />
          </>
        )}
        <div className="relative max-w-xl">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
            <Icon className="h-6 w-6" />
          </span>
          <h1 className="mt-5 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-5xl">{name}</h1>
          {category && (
            <div className="mt-5 flex flex-wrap gap-2">
              {category.subcategories.map((s) => (
                <Link key={s} to={`/search?q=${encodeURIComponent(s)}`} className="rounded-full border bg-background/50 px-3 py-1.5 text-sm text-foreground transition hover:border-primary/50 hover:text-brand">
                  {s}
                </Link>
              ))}
            </div>
          )}
        </div>
      </header>

      <div className="mt-8">
        <ProductGrid
          products={list}
          emptyTitle="No listings here yet"
          emptyBody="Sellers are setting up shop in this category. Be one of the first to list here and reach buyers across Nepal."
        />
      </div>
    </div>
  );
}
