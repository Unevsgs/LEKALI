import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ProductCard } from '@/features/catalog/ProductCard';
import { useCatalog } from '@/features/catalog/CatalogProvider';
import { CardSkeleton } from '@/features/catalog/CatalogStates';
import type { Product } from '@/features/catalog/types';
import { SectionHeading } from './SectionHeading';

interface Props {
  eyebrow: string;
  title: string;
  products: Product[];
  action?: { label: string; to: string };
}

export function ProductRail({ eyebrow, title, products, action }: Props) {
  const scroller = useRef<HTMLDivElement>(null);
  const { status } = useCatalog();

  const scroll = (dir: number) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  if (status === 'error' || (status === 'ready' && products.length === 0)) return null;

  return (
    <section className="mt-20">
      <div className="container-x">
        <SectionHeading eyebrow={eyebrow} title={title} action={action}>
          <div className="hidden gap-2 md:flex">
            {[{ dir: -1, Icon: ChevronLeft, label: 'Scroll left' }, { dir: 1, Icon: ChevronRight, label: 'Scroll right' }].map(({ dir, Icon, label }) => (
              <button
                key={label}
                type="button"
                onClick={() => scroll(dir)}
                aria-label={label}
                className="grid h-10 w-10 place-items-center rounded-full border text-foreground transition hover:border-primary/50 hover:bg-primary hover:text-primary-foreground"
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        </SectionHeading>
      </div>
      <div
        ref={scroller}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-4 sm:scroll-px-6 sm:px-6 lg:scroll-px-8 lg:px-8 2xl:px-[calc((100vw_-_1440px)/2_+_2rem)]"
      >
        {status === 'loading'
          ? Array.from({ length: 5 }, (_, i) => <CardSkeleton key={i} className="w-[260px] shrink-0 sm:w-[290px]" />)
          : products.map((p) => <ProductCard key={p.id} product={p} className="w-[260px] shrink-0 snap-start sm:w-[290px]" />)}
      </div>
    </section>
  );
}
