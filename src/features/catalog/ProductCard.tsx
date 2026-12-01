import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  CalendarClock,
  Gauge,
  Heart,
  MapPin,
  MessageCircle,
  Package,
  ShoppingBag,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { discountPercent, formatNPR } from '@/lib/format';
import { usePreferences, type StringKey } from '@/lib/preferences';
import type { Product, TemplateType } from './types';
import { useProductActions } from './useProductActions';

export const templateLabel: Record<TemplateType, string> = {
  physical: 'In stock',
  perishable: 'Fresh',
  origin: 'Origin verified',
  digital: 'Instant delivery',
  classified: 'Used',
  service: 'Service',
  vehicle: 'Vehicle',
  property: 'Property',
};

export const ctaKey: Record<TemplateType, StringKey> = {
  physical: 'addToCart',
  perishable: 'addToCart',
  origin: 'addToCart',
  digital: 'buyInstant',
  classified: 'makeOffer',
  service: 'book',
  vehicle: 'contact',
  property: 'contact',
};

function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground', className)}>
      {children}
    </span>
  );
}

export function TemplateDetails({ product }: { product: Product }) {
  switch (product.template) {
    case 'physical':
      return (
        <div className="flex flex-wrap gap-1">
          {product.variants.slice(0, 2).map((v) => <Chip key={v}>{v}</Chip>)}
          <Chip className={product.stock <= 5 ? 'bg-amber-500/15 text-amber-500' : ''}>
            <Package className="h-3 w-3" /> {product.stock <= 5 ? `Only ${product.stock} left` : `${product.warranty}`}
          </Chip>
        </div>
      );
    case 'perishable':
      return (
        <div className="flex flex-wrap gap-1">
          <Chip>{product.weight}</Chip>
          <Chip>Best before {product.bestBeforeDays}d</Chip>
          {product.sameDay && <Chip className="bg-emerald-500/15 text-emerald-500"><Truck className="h-3 w-3" /> Same-day</Chip>}
        </div>
      );
    case 'origin':
      return (
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground">{product.origin} · {product.grade}</p>
          <div className="flex flex-wrap gap-1">
            {product.notes.map((n) => <Chip key={n} className="bg-primary/10 text-brand">{n}</Chip>)}
          </div>
        </div>
      );
    case 'digital':
      return (
        <div className="flex flex-wrap gap-1">
          <Chip className="bg-sky-500/15 text-sky-500"><Zap className="h-3 w-3" /> {product.delivery}</Chip>
          <Chip>{product.validity}</Chip>
        </div>
      );
    case 'classified':
      return (
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Condition</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-pink-500" style={{ width: `${product.condition * 10}%` }} />
            </div>
            <span className="font-medium text-foreground">{product.condition}/10</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {product.negotiable && <Chip className="bg-pink-500/15 text-pink-500">Negotiable</Chip>}
            <Chip>{product.postedAgo}</Chip>
          </div>
        </div>
      );
    case 'service':
      return (
        <div className="flex flex-wrap gap-1">
          <Chip className="bg-emerald-500/15 text-emerald-500"><CalendarClock className="h-3 w-3" /> {product.nextSlot}</Chip>
          <Chip>{product.area}</Chip>
        </div>
      );
    case 'vehicle':
      return (
        <div className="flex flex-wrap gap-1">
          <Chip>{product.year}</Chip>
          <Chip><Gauge className="h-3 w-3" /> {product.km.toLocaleString('en-IN')} km</Chip>
          <Chip>{product.fuel}</Chip>
        </div>
      );
    case 'property':
      return (
        <div className="flex flex-wrap gap-1">
          <Chip className="bg-sky-500/15 text-sky-500">For {product.listing}</Chip>
          <Chip>{product.beds} BHK</Chip>
          <Chip>{product.area}</Chip>
        </div>
      );
  }
}

export function priceSuffix(product: Product) {
  if (product.template === 'origin') return ` / ${product.unit}`;
  if (product.template === 'service') return ` / ${product.rateUnit}`;
  if (product.template === 'property' && product.listing === 'Rent') return ' / month';
  return '';
}

export function ProductCard({ product, className }: { product: Product; className?: string }) {
  const { t } = usePreferences();
  const { saved, toggleWishlist, primary } = useProductActions(product);
  const [loaded, setLoaded] = useState(false);
  const off = discountPercent(product.price, product.originalPrice);
  const isLead = product.template === 'vehicle' || product.template === 'property' || product.template === 'classified';
  const CtaIcon = isLead ? MessageCircle : ShoppingBag;

  return (
    <article className={cn('group relative flex flex-col overflow-hidden rounded-2xl glass transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_20px_60px_-20px_hsl(var(--primary)/0.25)]', className)}>
      <div className={cn('relative aspect-[4/3] overflow-hidden bg-muted', !loaded && 'shimmer')}>
        <Link to={`/p/${product.id}`} tabIndex={-1} aria-hidden className="block h-full w-full">
          <img src={product.image} alt={product.title} loading="lazy" onLoad={() => setLoaded(true)} className={cn('h-full w-full object-cover transition-all duration-700 ease-out group-hover:scale-110', loaded ? 'opacity-100' : 'opacity-0')} />
        </Link>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/50 to-transparent" />
        <div className="pointer-events-none absolute left-3 top-3 flex gap-1.5">
          <span className="rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">{templateLabel[product.template]}</span>
          {off > 0 && <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground">-{off}%</span>}
        </div>
        <button
          type="button"
          onClick={toggleWishlist}
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          aria-pressed={saved}
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-black/50 text-white backdrop-blur-md transition hover:scale-110 active:scale-95"
        >
          <Heart className={cn('h-4 w-4 transition', saved && 'fill-pink-500 text-pink-500')} />
        </button>
        <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1 text-[11px] font-medium text-white/90">
          <MapPin className="h-3 w-3" /> {product.location}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="space-y-1">
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <span className="truncate">{product.seller}</span>
            {product.verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-brand" aria-label="Verified seller" />}
            <span className="ml-auto flex shrink-0 items-center gap-0.5">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {product.rating}
              <span className="text-muted-foreground/70">({product.reviews})</span>
            </span>
          </div>
          <h3 className="line-clamp-2 text-[15px] font-medium leading-snug text-foreground">
            <Link to={`/p/${product.id}`} className="transition hover:text-brand">{product.title}</Link>
          </h3>
        </div>

        <TemplateDetails product={product} />

        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <div>
            <p className="text-lg font-bold tracking-tight text-foreground">
              {formatNPR(product.price)}
              <span className="text-xs font-normal text-muted-foreground">{priceSuffix(product)}</span>
            </p>
            {product.originalPrice && <p className="text-xs text-muted-foreground line-through">{formatNPR(product.originalPrice)}</p>}
          </div>
          <button
            type="button"
            onClick={primary}
            aria-label={t(ctaKey[product.template])}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-medium text-primary-foreground transition hover:brightness-110 active:scale-95"
          >
            <CtaIcon className="h-4 w-4" />
            <span className="hidden sm:inline">{t(ctaKey[product.template])}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
