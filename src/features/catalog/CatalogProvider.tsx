import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { FlashDeal, Product } from './types';
import { PRODUCT_COLUMNS, rowToProduct, type ProductRow } from './product-row';

type Status = 'loading' | 'ready' | 'error';

interface CatalogValue {
  status: Status;
  products: Product[];
  trending: Product[];
  flashDeals: FlashDeal[];
  byId: (id: string | undefined) => Product | undefined;
  reload: () => void;
}

const CatalogContext = createContext<CatalogValue | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      setStatus('loading');
      const { data, error } = await supabase
        .from('products')
        .select(PRODUCT_COLUMNS)
        .eq('active', true)
        .eq('blocked', false)
        .order('created_at', { ascending: false })
        .limit(500);
      if (!active) return;
      if (error || !Array.isArray(data)) {
        console.error('catalog load failed', error);
        setStatus('error');
        return;
      }
      setRows(data as ProductRow[]);
      setStatus('ready');
    })();
    return () => {
      active = false;
    };
  }, [attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  const value = useMemo<CatalogValue>(() => {
    const products = rows.map(rowToProduct);
    const map = new Map(products.map((p) => [p.id, p]));
    const ranked = rows.filter((r) => r.featured_rank != null).sort((a, b) => a.featured_rank! - b.featured_rank!);
    const trending = (ranked.length ? ranked.map((r) => map.get(r.id)!) : products).slice(0, 8);
    const flashDeals = rows
      .filter((r) => r.deal_sold_percent != null && r.original_price != null)
      .slice(0, 6)
      .map((r) => ({ product: map.get(r.id)!, soldPercent: r.deal_sold_percent! }));
    return { status, products, trending, flashDeals, byId: (id) => (id ? map.get(id) : undefined), reload };
  }, [rows, status, reload]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside CatalogProvider');
  return ctx;
}
