import { categories } from './categories';
import type { Product } from './types';

const romanizedSynonyms: Record<string, string> = {
  chiya: 'tea',
  chia: 'tea',
  maha: 'honey',
  kaphi: 'coffee',
  dudh: 'milk',
  dahi: 'dhau',
  topi: 'dhaka',
  jutta: 'sneakers',
  mobile: 'smartphone',
  phone: 'smartphone',
  gadi: 'bike',
  ghar: 'apartment',
  kotha: 'apartment',
  pashmina: 'pashmina',
};

function expandQuery(query: string) {
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => [word, romanizedSynonyms[word]].filter(Boolean) as string[]);
}

export function searchProducts(products: Product[], query: string) {
  const groups = expandQuery(query);
  if (groups.length === 0) return [];
  return products.filter((p) => {
    const category = categories.find((c) => c.slug === p.categorySlug);
    const haystack = `${p.title} ${p.seller} ${p.location} ${category?.name ?? ''}`.toLowerCase();
    return groups.every((alts) => alts.some((word) => haystack.includes(word)));
  });
}

export function searchCategories(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return categories.filter(
    (c) => c.name.toLowerCase().includes(q) || c.subcategories.some((s) => s.toLowerCase().includes(q)),
  );
}
