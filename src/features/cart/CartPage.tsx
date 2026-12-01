import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Minus, Plus, ShieldCheck, ShoppingCart, Trash2, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { formatNPR } from '@/lib/format';
import { EmptyState, PageHeading } from '@/components/EmptyState';
import { maxQuantity, useCart, type CartLine } from './CartProvider';
import { CartSkeleton } from './CartSkeleton';

export function CartPage() {
  const { lines, loading, count, subtotal, deliveryFee, total } = useCart();

  if (loading) return <CartSkeleton eyebrow="Cart" title="Your cart" />;

  if (lines.length === 0) {
    return (
      <div className="container-x py-10">
        <PageHeading eyebrow="Cart" title="Your cart" />
        <div className="mt-8">
          <EmptyState icon={ShoppingCart} title="Your cart is empty" body="Browse Ilam tea, electronics, fresh food and more. Every order is protected by Lekali Protect." action={{ label: 'Start shopping', to: '/c/all' }} />
        </div>
      </div>
    );
  }

  const bySeller = lines.reduce<Record<string, CartLine[]>>((acc, l) => {
    (acc[l.product.seller] ??= []).push(l);
    return acc;
  }, {});

  return (
    <div className="container-x py-10">
      <PageHeading eyebrow="Cart" title="Your cart" body={`${count} ${count === 1 ? 'item' : 'items'} from ${Object.keys(bySeller).length} ${Object.keys(bySeller).length === 1 ? 'seller' : 'sellers'}`} />
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {Object.entries(bySeller).map(([seller, group]) => (
            <section key={seller} className="rounded-3xl border bg-card/40 p-4 sm:p-5">
              <h2 className="mb-3 text-sm font-bold text-foreground">{seller}</h2>
              <ul className="divide-y">
                <AnimatePresence initial={false}>
                  {group.map((l) => <CartRow key={l.product.id} line={l} />)}
                </AnimatePresence>
              </ul>
            </section>
          ))}
        </div>

        <aside className="h-fit rounded-3xl border bg-card/40 p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-xl font-bold text-foreground">Order summary</h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="font-medium text-foreground">{formatNPR(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Delivery</dt><dd className="font-medium text-foreground">{deliveryFee === 0 ? 'Free' : formatNPR(deliveryFee)}</dd></div>
            {deliveryFee > 0 && <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Truck className="h-3.5 w-3.5" /> Add {formatNPR(2000 - subtotal)} more for free delivery</p>}
            <div className="flex justify-between border-t pt-3 text-base"><dt className="font-bold text-foreground">Total</dt><dd className="font-bold text-foreground">{formatNPR(total)}</dd></div>
          </dl>
          <Link to="/checkout" className="mt-6 flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-bold text-primary-foreground transition hover:brightness-110">
            Proceed to checkout <ArrowRight className="h-4 w-4" />
          </Link>
          <p className="mt-4 flex items-start gap-2 text-xs leading-[1.5] text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" /> Lekali Protect: if your order does not arrive as described, you get your money back.
          </p>
        </aside>
      </div>
    </div>
  );
}

function CartRow({ line }: { line: CartLine }) {
  const { setQuantity, remove, add } = useCart();
  const { product, quantity } = line;
  const max = maxQuantity(product);

  function handleRemove() {
    remove(product.id);
    toast('Removed from cart', { description: product.title, action: { label: 'Undo', onClick: () => add(product.id, quantity) } });
  }

  return (
    <motion.li layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }} className="flex gap-4 py-4 first:pt-0 last:pb-0">
      <Link to={`/p/${product.id}`} className="shrink-0">
        <img src={product.image} alt="" className="h-24 w-24 rounded-2xl object-cover" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <Link to={`/p/${product.id}`} className="line-clamp-2 text-sm font-medium text-foreground hover:text-brand">{product.title}</Link>
        <p className="mt-1 text-sm font-bold text-foreground">{formatNPR(product.price)}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <div className="flex items-center rounded-full border">
            <button type="button" aria-label="Decrease quantity" onClick={() => (quantity <= 1 ? handleRemove() : setQuantity(product.id, quantity - 1))} className="grid h-9 w-9 place-items-center rounded-full text-foreground transition hover:bg-muted"><Minus className="h-3.5 w-3.5" /></button>
            <span className="w-8 text-center text-sm font-bold tabular-nums text-foreground">{quantity}</span>
            <button type="button" aria-label="Increase quantity" disabled={quantity >= max} onClick={() => setQuantity(product.id, quantity + 1)} className="grid h-9 w-9 place-items-center rounded-full text-foreground transition hover:bg-muted disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button>
          </div>
          <button type="button" onClick={handleRemove} aria-label={`Remove ${product.title}`} className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
        </div>
      </div>
    </motion.li>
  );
}
