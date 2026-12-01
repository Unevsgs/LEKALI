import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { BadgeCheck, ChevronRight, Heart, MapPin, MessageCircle, Minus, Plus, RotateCcw, ShieldCheck, ShoppingBag, Star, Truck, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { discountPercent, formatNPR } from '@/lib/format';
import { usePreferences } from '@/lib/preferences';
import { NotFoundPage } from '@/features/misc/NotFoundPage';
import { maxQuantity } from '@/features/cart/CartProvider';
import { findCategory } from './categories';
import { useCatalog } from './CatalogProvider';
import { CatalogError } from './CatalogStates';
import type { Product } from './types';
import { ctaKey, priceSuffix, TemplateDetails, templateLabel } from './ProductCard';
import { ProductRail } from '@/features/home/ProductRail';
import { EnquiryDialog } from './EnquiryDialog';
import { useProductActions } from './useProductActions';
import { SellerTrustCard } from '@/features/store/SellerTrustCard';

const assurances = [
  { icon: ShieldCheck, title: 'Lekali Protect', body: 'Payment is held until you confirm delivery.' },
  { icon: Truck, title: 'Nationwide delivery', body: 'Free above Rs. 2,000. Same-day in the Valley.' },
  { icon: RotateCcw, title: 'Easy returns', body: '7-day returns on eligible items.' },
];

export function ProductPage() {
  const { id } = useParams();
  const { status, byId } = useCatalog();
  if (status === 'loading') return <ProductSkeleton />;
  if (status === 'error') return <div className="container-x pt-8"><CatalogError /></div>;
  const product = byId(id);
  if (!product) return <NotFoundPage />;
  return <ProductView key={product.id} product={product} />;
}

function ProductSkeleton() {
  return (
    <div className="container-x pt-8" role="status" aria-label="Loading listing">
      <div className="shimmer h-4 w-48 rounded-full bg-muted" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
        <div className="shimmer aspect-square rounded-[2rem] bg-muted" />
        <div className="space-y-4">
          <div className="shimmer h-4 w-1/3 rounded-full bg-muted" />
          <div className="shimmer h-10 w-4/5 rounded-2xl bg-muted" />
          <div className="shimmer h-10 w-1/3 rounded-2xl bg-muted" />
          <div className="shimmer h-40 rounded-3xl bg-muted" />
        </div>
      </div>
    </div>
  );
}

function ProductView({ product }: { product: Product }) {
  const { products } = useCatalog();
  const { t, lang } = usePreferences();
  const [params, setParams] = useSearchParams();
  const { purchasable, saved, addToCart, buyNow, toggleWishlist } = useProductActions(product);
  const [qty, setQty] = useState(1);
  const [loaded, setLoaded] = useState(false);
  const enquiryOpen = params.get('action') === 'enquire';
  const category = findCategory(product.categorySlug);
  const off = discountPercent(product.price, product.originalPrice);
  const max = purchasable ? maxQuantity(product) : 1;
  const related = products.filter((p) => p.id !== product.id && (p.categorySlug === product.categorySlug || p.template === product.template)).slice(0, 8);
  const soldOut = product.template === 'physical' && product.stock === 0;

  function setEnquiry(open: boolean) {
    const next = new URLSearchParams(params);
    if (open) next.set('action', 'enquire');
    else next.delete('action');
    setParams(next, { replace: true });
  }

  return (
    <>
    <div className="container-x pt-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        <Link to="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        {category && (
          <>
            <Link to={`/c/${category.slug}`} className="hover:text-foreground">{lang === 'ne' ? category.nameNe : category.name}</Link>
            <ChevronRight className="h-3.5 w-3.5" />
          </>
        )}
        <span className="line-clamp-1 text-foreground">{product.title}</span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12">
        <div className={cn('relative aspect-square overflow-hidden rounded-[2rem] bg-muted lg:sticky lg:top-28 lg:self-start', !loaded && 'shimmer')}>
          <img src={product.image} alt={product.title} onLoad={() => setLoaded(true)} className={cn('h-full w-full object-cover transition-opacity duration-500', loaded ? 'opacity-100' : 'opacity-0')} />
          <div className="absolute left-4 top-4 flex gap-2">
            <span className="rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">{templateLabel[product.template]}</span>
            {off > 0 && <span className="rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">-{off}%</span>}
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {product.sellerId ? (
              <a href="#seller-trust" className="font-medium text-foreground underline-offset-4 hover:text-brand hover:underline">{product.seller}</a>
            ) : (
              <span className="font-medium text-foreground">{product.seller}</span>
            )}
            {product.verified && <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-xs font-bold text-brand"><BadgeCheck className="h-3.5 w-3.5" /> Verified</span>}
            <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {product.location}</span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold leading-[1.15] tracking-[-0.03em] text-foreground sm:text-4xl">{product.title}</h1>
          <div className="mt-3 flex items-center gap-2 text-sm">
            <span className="inline-flex items-center gap-1 font-bold text-foreground"><Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {product.rating}</span>
            <span className="text-muted-foreground">{product.reviews.toLocaleString('en-IN')} reviews</span>
          </div>

          <div className="mt-6 flex items-end gap-3">
            <p className="font-display text-4xl font-bold tracking-tight text-foreground">
              {formatNPR(product.price)}<span className="text-base font-normal text-muted-foreground">{priceSuffix(product)}</span>
            </p>
            {product.originalPrice && <p className="pb-1 text-lg text-muted-foreground line-through">{formatNPR(product.originalPrice)}</p>}
          </div>

          <div className="mt-5"><TemplateDetails product={product} /></div>

          {product.description && <p className="mt-5 whitespace-pre-line text-sm leading-[1.6] text-muted-foreground">{product.description}</p>}

          <div className="mt-8 rounded-3xl border bg-card/40 p-5">
            {purchasable ? (
              <>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-medium text-foreground">Quantity</span>
                  <div className="flex items-center rounded-full border">
                    <button type="button" aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty((q) => q - 1)} className="grid h-11 w-11 place-items-center rounded-full text-foreground transition hover:bg-muted disabled:opacity-40"><Minus className="h-4 w-4" /></button>
                    <span className="w-10 text-center font-bold tabular-nums text-foreground" aria-live="polite">{qty}</span>
                    <button type="button" aria-label="Increase quantity" disabled={qty >= max} onClick={() => setQty((q) => q + 1)} className="grid h-11 w-11 place-items-center rounded-full text-foreground transition hover:bg-muted disabled:opacity-40"><Plus className="h-4 w-4" /></button>
                  </div>
                </div>
                {product.template === 'physical' && product.stock <= 5 && <p className="mt-3 text-sm font-medium text-amber-500">{soldOut ? 'Sold out' : `Only ${product.stock} left in stock`}</p>}
                <div className="mt-5 grid grid-cols-[1fr_1fr_auto] gap-3">
                  <button type="button" disabled={soldOut} onClick={() => addToCart(qty)} className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-primary/50 text-sm font-bold text-foreground transition hover:bg-primary/10 active:scale-[0.98] disabled:opacity-50">
                    <ShoppingBag className="h-4 w-4" /> {t('addToCart')}
                  </button>
                  <button type="button" disabled={soldOut} onClick={() => buyNow(qty)} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-bold text-primary-foreground transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50">
                    {product.template === 'digital' ? <Zap className="h-4 w-4" /> : null} Buy now
                  </button>
                  <WishButton saved={saved} onClick={toggleWishlist} />
                </div>
              </>
            ) : (
              <div className="grid grid-cols-[1fr_auto] gap-3">
                <button type="button" onClick={() => setEnquiry(true)} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-bold text-primary-foreground transition hover:brightness-110 active:scale-[0.98]">
                  <MessageCircle className="h-4 w-4" /> {t(ctaKey[product.template])}
                </button>
                <WishButton saved={saved} onClick={toggleWishlist} />
              </div>
            )}
          </div>

          <ul className="mt-6 grid gap-3 sm:grid-cols-3">
            {assurances.map(({ icon: Icon, title, body }) => (
              <li key={title} className="rounded-2xl border p-4">
                <Icon className="h-5 w-5 text-brand" />
                <p className="mt-2 text-sm font-bold text-foreground">{title}</p>
                <p className="mt-1 text-xs leading-[1.5] text-muted-foreground">{body}</p>
              </li>
            ))}
          </ul>

          {product.sellerId && <div id="seller-trust" className="scroll-mt-28"><SellerTrustCard sellerId={product.sellerId} /></div>}
        </div>
      </div>
    </div>

      {related.length > 0 && <ProductRail eyebrow="You may also like" title="Similar listings" products={related} action={{ label: t('seeAll'), to: `/c/${product.categorySlug}` }} />}

      {!purchasable && <EnquiryDialog product={product} open={enquiryOpen} onOpenChange={setEnquiry} />}
    </>
  );
}

function WishButton({ saved, onClick }: { saved: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={saved} aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'} className="grid h-12 w-12 place-items-center rounded-2xl border text-foreground transition hover:border-pink-500/50 active:scale-95">
      <Heart className={cn('h-5 w-5 transition', saved && 'fill-pink-500 text-pink-500')} />
    </button>
  );
}
