import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { usePreferences } from '@/lib/preferences';
import { categories } from './categories';

export function CategoriesPage() {
  const { t, lang } = usePreferences();
  return (
    <div className="container-x pt-8">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">{t('categories')}</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-5xl">{t('exploreCategories')}</h1>

      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {categories.map((c) => (
          <Link key={c.slug} to={`/c/${c.slug}`} className="group flex items-start gap-4 rounded-2xl glass p-5 transition hover:-translate-y-0.5 hover:border-primary/40">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-muted text-foreground transition group-hover:bg-primary group-hover:text-primary-foreground">
              <c.icon className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-bold leading-tight text-foreground">{lang === 'ne' ? c.nameNe : c.name}</h2>
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.subcategories.join(' · ')}</p>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:rotate-45 group-hover:text-brand" />
          </Link>
        ))}
      </div>
    </div>
  );
}
