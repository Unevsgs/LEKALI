import type { LucideIcon } from 'lucide-react';

export type TemplateType =
  | 'physical'
  | 'perishable'
  | 'origin'
  | 'digital'
  | 'classified'
  | 'service'
  | 'vehicle'
  | 'property';

export interface Category {
  slug: string;
  name: string;
  nameNe: string;
  icon: LucideIcon;
  template: TemplateType;
  subcategories: string[];
  image?: string;
}

interface ProductBase {
  id: string;
  title: string;
  categorySlug: string;
  price: number;
  originalPrice?: number;
  image: string;
  seller: string;
  sellerId?: string;
  verified: boolean;
  rating: number;
  reviews: number;
  location: string;
  description?: string;
}

export type Product =
  | (ProductBase & { template: 'physical'; stock: number; warranty: string; variants: string[] })
  | (ProductBase & { template: 'perishable'; weight: string; bestBeforeDays: number; sameDay: boolean })
  | (ProductBase & { template: 'origin'; origin: string; grade: string; harvest: string; unit: string; notes: string[] })
  | (ProductBase & { template: 'digital'; delivery: string; validity: string })
  | (ProductBase & { template: 'classified'; condition: number; negotiable: boolean; postedAgo: string })
  | (ProductBase & { template: 'service'; rateUnit: string; nextSlot: string; area: string })
  | (ProductBase & { template: 'vehicle'; year: number; km: number; fuel: string })
  | (ProductBase & { template: 'property'; area: string; beds: number; listing: 'Rent' | 'Sale' });

export interface FlashDeal {
  product: Product;
  soldPercent: number;
}
