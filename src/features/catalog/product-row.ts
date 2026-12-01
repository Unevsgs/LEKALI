import type { Product, TemplateType } from './types';

export const PRODUCT_COLUMNS =
  'id, title, template, category_slug, price, original_price, image, seller_name, seller_id, seller_verified, stock, location, description, attributes, rating, reviews, deal_sold_percent, featured_rank, active, blocked, created_at';

export interface ProductRow {
  id: string;
  title: string;
  template: TemplateType;
  category_slug: string;
  price: number;
  original_price: number | null;
  image: string;
  seller_name: string;
  seller_id: string | null;
  seller_verified: boolean;
  stock: number | null;
  location: string;
  description: string | null;
  attributes: Record<string, unknown> | null;
  rating: number;
  reviews: number;
  deal_sold_percent: number | null;
  featured_rank: number | null;
  active: boolean;
  blocked: boolean;
  created_at: string;
}

export const UNLIMITED_STOCK = 999;

const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);
const num = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const strList = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

export function postedAgo(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return 'Posted today';
  if (days === 1) return 'Posted yesterday';
  if (days < 30) return `Posted ${days} days ago`;
  return `Posted ${Math.floor(days / 30)} mo ago`;
}

export function rowToProduct(row: ProductRow): Product {
  const a = row.attributes ?? {};
  const base = {
    id: row.id,
    title: row.title,
    categorySlug: row.category_slug,
    price: row.price,
    originalPrice: row.original_price ?? undefined,
    image: row.image,
    seller: row.seller_name,
    sellerId: row.seller_id ?? undefined,
    verified: row.seller_verified,
    rating: Number(row.rating),
    reviews: row.reviews,
    location: row.location || 'Nepal',
    description: row.description ?? undefined,
  };
  switch (row.template) {
    case 'physical':
      return { ...base, template: 'physical', stock: row.stock ?? UNLIMITED_STOCK, warranty: str(a.warranty, 'Seller warranty'), variants: strList(a.variants) };
    case 'perishable':
      return { ...base, template: 'perishable', weight: str(a.weight), bestBeforeDays: num(a.bestBeforeDays, 1), sameDay: a.sameDay === true };
    case 'origin':
      return { ...base, template: 'origin', origin: str(a.origin), grade: str(a.grade), harvest: str(a.harvest), unit: str(a.unit, 'piece'), notes: strList(a.notes) };
    case 'digital':
      return { ...base, template: 'digital', delivery: str(a.delivery, 'Instant delivery'), validity: str(a.validity) };
    case 'classified':
      return { ...base, template: 'classified', condition: num(a.condition, 7), negotiable: a.negotiable === true, postedAgo: postedAgo(row.created_at) };
    case 'service':
      return { ...base, template: 'service', rateUnit: str(a.rateUnit, 'visit'), nextSlot: str(a.nextSlot, 'Book a slot'), area: str(a.area) };
    case 'vehicle':
      return { ...base, template: 'vehicle', year: num(a.year), km: num(a.km), fuel: str(a.fuel) };
    case 'property':
      return { ...base, template: 'property', area: str(a.area), beds: num(a.beds), listing: a.listing === 'Sale' ? 'Sale' : 'Rent' };
  }
}
