import { usePreferences } from '@/lib/preferences';
import { useCatalog } from '@/features/catalog/CatalogProvider';
import { HeroCarousel } from './HeroCarousel';
import { TrustMarquee } from './TrustMarquee';
import { CategoryBento } from './CategoryBento';
import { FlashDeals } from './FlashDeals';
import { ProductRail } from './ProductRail';
import { ProtectSection } from './ProtectSection';
import { SellCta } from './SellCta';

export function HomePage() {
  const { t } = usePreferences();
  const { products, trending } = useCatalog();
  const ilamPicks = products.filter((p) => p.template === 'origin').slice(0, 10);
  const classifiedsAndServices = products.filter((p) => ['classified', 'service', 'vehicle', 'property'].includes(p.template)).slice(0, 10);
  return (
    <>
      <div className="md:container-x md:pt-6">
        <HeroCarousel />
      </div>
      <TrustMarquee />
      <CategoryBento />
      <FlashDeals />
      <ProductRail eyebrow="Hot right now" title={t('trending')} products={trending} action={{ label: t('seeAll'), to: '/c/all' }} />
      <ProductRail eyebrow="From the hills" title={t('ilamPicks')} products={ilamPicks} action={{ label: t('seeAll'), to: '/c/ilam-tea' }} />
      <ProtectSection />
      <ProductRail eyebrow="Make an offer" title={t('secondHand')} products={classifiedsAndServices} action={{ label: t('seeAll'), to: '/c/second-hand' }} />
      <SellCta />
    </>
  );
}
