import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, LayoutGrid } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePreferences } from '@/lib/preferences';
import { categories, findCategory } from '@/features/catalog/categories';
import type { Category } from '@/features/catalog/types';
import { SectionHeading } from './SectionHeading';

const featured: { slug: string; span: string; tagline: string }[] = [
  { slug: 'ilam-tea', span: 'col-span-2 row-span-2', tagline: 'Tea, coffee, honey, dhaka & pashmina from the source' },
  { slug: 'electronics', span: 'col-span-2', tagline: 'Official warranty only' },
  { slug: 'second-hand', span: 'col-span-1', tagline: 'Pre-loved finds' },
  { slug: 'dairy-fresh', span: 'col-span-1', tagline: 'Same-day fresh' },
];

const quickSlugs = ['grocery', 'fashion', 'software', 'services', 'vehicles', 'real-estate', 'yo-sabai-different', 'gifts-festivals', 'beauty', 'computers', 'books'];

function FeaturedTile({ category, span, tagline, index }: { category: Category; span: string; tagline: string; index: number }) {
  const { lang } = usePreferences();
  const big = span.includes('row-span-2');
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ delay: index * 0.06, duration: 0.5 }}
      className={cn(span, 'min-h-[180px]')}
    >
      <Link to={`/c/${category.slug}`} className="group relative block h-full overflow-hidden rounded-3xl bg-black">
        {category.image && (
          <img src={category.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-700 group-hover:scale-110 group-hover:opacity-100" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
        <span className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white backdrop-blur-md transition group-hover:rotate-45 group-hover:bg-[#C6FF3D] group-hover:text-black">
          <ArrowUpRight className="h-5 w-5" />
        </span>
        <div className="absolute inset-x-0 bottom-0 p-5">
          <category.icon className="mb-2 h-5 w-5 text-[#C6FF3D]" />
          <h3 className={cn('font-display font-bold leading-tight tracking-tight text-white', big ? 'text-2xl sm:text-3xl' : 'text-base sm:text-lg')}>
            {lang === 'ne' ? category.nameNe : category.name}
          </h3>
          <p className="mt-1 text-xs text-white/75 sm:text-sm">{tagline}</p>
        </div>
      </Link>
    </motion.div>
  );
}

export function CategoryBento() {
  const { t, lang } = usePreferences();
  const quick = quickSlugs.map(findCategory).filter((c): c is Category => Boolean(c));

  return (
    <section className="container-x mt-20">
      <SectionHeading eyebrow={t('categories')} title={t('exploreCategories')} action={{ label: t('allCategories'), to: '/categories' }} />

      <div className="grid auto-rows-[180px] grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {featured.map((f, i) => {
          const category = findCategory(f.slug);
          return category ? <FeaturedTile key={f.slug} category={category} span={f.span} tagline={f.tagline} index={i} /> : null;
        })}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 md:gap-4">
        {quick.map((c) => (
          <Link
            key={c.slug}
            to={`/c/${c.slug}`}
            className="group flex flex-col items-start gap-3 rounded-2xl glass p-4 transition hover:-translate-y-0.5 hover:border-primary/40"
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-muted text-foreground transition group-hover:bg-primary group-hover:text-primary-foreground">
              <c.icon className="h-5 w-5" />
            </span>
            <span className="line-clamp-2 text-sm font-medium leading-tight text-foreground">{lang === 'ne' ? c.nameNe : c.name}</span>
          </Link>
        ))}
        <Link
          to="/categories"
          className="group flex flex-col items-start gap-3 rounded-2xl bg-gradient-to-br from-violet-500 to-pink-500 p-4 text-white transition hover:-translate-y-0.5"
        >
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/20">
            <LayoutGrid className="h-5 w-5" />
          </span>
          <span className="text-sm font-bold leading-tight">All {categories.length} categories</span>
        </Link>
      </div>
    </section>
  );
}
