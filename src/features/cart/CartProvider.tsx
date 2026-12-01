import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { products } from '@/features/catalog/placeholder-products';
import type { Product } from '@/features/catalog/types';

const STORAGE_KEY = 'lekali.cart.v1';
export const MAX_QTY = 20;

export interface CartLine {
  product: Product;
  quantity: number;
}

interface CartValue {
  lines: CartLine[];
  count: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  add: (productId: string, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

type Stored = Record<string, number>;

export function isPurchasable(product: Product) {
  return product.template === 'physical' || product.template === 'perishable' || product.template === 'origin' || product.template === 'digital';
}

export function maxQuantity(product: Product) {
  return product.template === 'physical' ? Math.min(product.stock, MAX_QTY) : MAX_QTY;
}

export function deliveryFeeFor(subtotal: number) {
  return subtotal === 0 || subtotal >= 2000 ? 0 : 100;
}

function readStored(): Stored {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: Stored = {};
    for (const [id, qty] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof qty === 'number' && Number.isInteger(qty) && qty > 0) clean[id] = qty;
    }
    return clean;
  } catch {
    return {};
  }
}

const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<Stored>(readStored);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  }, [stored]);

  const lines = useMemo<CartLine[]>(
    () =>
      Object.entries(stored).flatMap(([id, quantity]) => {
        const product = products.find((p) => p.id === id);
        return product && isPurchasable(product) ? [{ product, quantity: Math.min(quantity, maxQuantity(product)) }] : [];
      }),
    [stored],
  );

  const add = useCallback((productId: string, quantity = 1) => {
    const product = products.find((p) => p.id === productId);
    if (!product || !isPurchasable(product)) return;
    setStored((s) => ({ ...s, [productId]: Math.min((s[productId] ?? 0) + quantity, maxQuantity(product)) }));
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    setStored((s) => {
      if (quantity < 1) {
        const { [productId]: _removed, ...rest } = s;
        return rest;
      }
      return { ...s, [productId]: Math.min(quantity, maxQuantity(product)) };
    });
  }, []);

  const remove = useCallback((productId: string) => setQuantity(productId, 0), [setQuantity]);
  const clear = useCallback(() => setStored({}), []);

  const value = useMemo<CartValue>(() => {
    const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0);
    const deliveryFee = deliveryFeeFor(subtotal);
    return {
      lines,
      count: lines.reduce((sum, l) => sum + l.quantity, 0),
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      add,
      setQuantity,
      remove,
      clear,
    };
  }, [lines, add, setQuantity, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
