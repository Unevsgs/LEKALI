import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useCatalog } from '@/features/catalog/CatalogProvider';
import type { Product } from '@/features/catalog/types';

const STORAGE_KEY = 'lekali.wishlist.v1';

interface WishlistValue {
  items: Product[];
  has: (id: string) => boolean;
  toggle: (id: string) => boolean;
}

function readStored(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

const WishlistContext = createContext<WishlistValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { byId } = useCatalog();
  const [ids, setIds] = useState<string[]>(readStored);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  }, [ids]);

  const has = useCallback((id: string) => ids.includes(id), [ids]);

  const toggle = useCallback(
    (id: string) => {
      const adding = !ids.includes(id);
      setIds((list) => (adding ? [id, ...list.filter((x) => x !== id)] : list.filter((x) => x !== id)));
      return adding;
    },
    [ids],
  );

  const value = useMemo<WishlistValue>(
    () => ({ items: ids.flatMap((id) => byId(id) ?? []), has, toggle }),
    [ids, has, toggle, byId],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider');
  return ctx;
}
