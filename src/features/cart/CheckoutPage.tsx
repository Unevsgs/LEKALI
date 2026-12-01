import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Banknote, CheckCircle2, Loader2, MapPin, Plus, ShieldCheck, ShoppingCart, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { formatNPR } from '@/lib/format';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { EmptyState, PageHeading } from '@/components/EmptyState';
import { Notice } from '@/features/auth/FormBits';
import { useAuth } from '@/features/auth/AuthProvider';
import { AddressForm } from '@/features/account/AddressForm';
import { ADDRESS_COLUMNS, type Address } from '@/features/account/address-types';
import { useCart } from './CartProvider';
import { CartSkeleton } from './CartSkeleton';

const onlineMethods = ['eSewa', 'Khalti', 'Fonepay', 'ConnectIPS'];

function describeOrderError(message: string) {
  if (message.includes('Insufficient stock')) return 'One of your items has fewer units left than you selected. Please lower the quantity.';
  if (message.includes('Item unavailable')) return 'One of your items is no longer available. Please remove it and try again.';
  if (message.includes('Invalid address')) return 'Please choose a delivery address again.';
  if (message.includes('Account blocked')) return 'Your account cannot place orders right now. Please contact support.';
  return 'We could not place your order. Please try again.';
}

export function CheckoutPage() {
  const { profile } = useAuth();
  const { lines, loading: cartLoading, subtotal, deliveryFee, total, clear } = useCart();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [adding, setAdding] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: err } = await supabase.from('addresses').select(ADDRESS_COLUMNS).order('is_default', { ascending: false }).order('created_at');
    if (err) {
      console.error('checkout addresses failed', err);
      setLoadError(true);
    } else {
      const list = (data ?? []) as unknown as Address[];
      setLoadError(false);
      setAddresses(list);
      setSelected((cur) => (cur && list.some((a) => a.id === cur) ? cur : list[0]?.id ?? null));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function placeOrder() {
    if (!selected) return setError('Please add a delivery address.');
    setPlacing(true);
    setError(null);
    const { data, error: err } = await supabase.rpc('place_order', {
      p_address_id: selected,
      p_payment_method: 'cod',
      p_items: lines.map((l) => ({ product_id: l.product.id, quantity: l.quantity })),
    });
    setPlacing(false);
    const row = Array.isArray(data) ? (data[0] as { order_number?: string } | undefined) : undefined;
    if (err || !row?.order_number) {
      console.error('place order failed', err);
      setError(describeOrderError(err?.message ?? ''));
      return;
    }
    clear();
    toast.success(`Order ${row.order_number} placed`, { description: 'Pay in cash when it arrives. Track it in My Orders.' });
    navigate('/account/orders', { replace: true });
  }

  if (cartLoading) return <CartSkeleton eyebrow="Checkout" title="Almost there" />;

  if (lines.length === 0) {
    return (
      <div className="container-x py-10">
        <PageHeading eyebrow="Checkout" title="Checkout" />
        <div className="mt-8"><EmptyState icon={ShoppingCart} title="Nothing to check out" body="Your cart is empty. Add something you love first." action={{ label: 'Browse products', to: '/c/all' }} /></div>
      </div>
    );
  }

  return (
    <div className="container-x py-10">
      <PageHeading eyebrow="Checkout" title="Almost there" body="Choose where to deliver and how to pay." />
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="rounded-3xl border bg-card/40 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-bold text-foreground"><MapPin className="h-5 w-5 text-brand" /> Delivery address</h2>
              {addresses.length > 0 && addresses.length < 10 && (
                <button type="button" onClick={() => setAdding(true)} className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold text-foreground transition hover:bg-muted"><Plus className="h-3.5 w-3.5" /> New</button>
              )}
            </div>
            {loading ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">{[0, 1].map((i) => <div key={i} className="shimmer h-28 rounded-2xl border" />)}</div>
            ) : loadError ? (
              <div className="mt-4"><Notice tone="error">Could not load your addresses. Please refresh the page.</Notice></div>
            ) : addresses.length === 0 ? (
              <button type="button" onClick={() => setAdding(true)} className="mt-4 flex w-full flex-col items-center rounded-2xl border border-dashed px-6 py-10 text-center transition hover:border-primary/50">
                <Plus className="h-6 w-6 text-brand" />
                <span className="mt-2 font-bold text-foreground">Add a delivery address</span>
                <span className="mt-1 text-sm text-muted-foreground">Province, district, municipality and ward</span>
              </button>
            ) : (
              <div role="radiogroup" className="mt-4 grid gap-3 sm:grid-cols-2">
                {addresses.map((a) => (
                  <button key={a.id} type="button" role="radio" aria-checked={selected === a.id} onClick={() => setSelected(a.id)} className={cn('relative rounded-2xl border p-4 text-left transition', selected === a.id ? 'border-primary bg-primary/5' : 'hover:border-foreground/20')}>
                    {selected === a.id && <CheckCircle2 className="absolute right-3 top-3 h-5 w-5 text-brand" />}
                    <p className="text-sm font-bold capitalize text-foreground">{a.label}</p>
                    <p className="mt-1 text-sm text-foreground">{a.recipient_name}</p>
                    <p className="mt-1 text-xs leading-[1.5] text-muted-foreground">{a.street}, {a.municipality_name}-{a.ward}, {a.districts?.name}</p>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-3xl border bg-card/40 p-5 sm:p-6">
            <h2 className="text-lg font-bold text-foreground">Payment</h2>
            <div className="mt-4 space-y-3">
              <div role="radio" aria-checked className="flex items-center gap-4 rounded-2xl border border-primary bg-primary/5 p-4">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-primary-foreground"><Banknote className="h-5 w-5" /></span>
                <div className="flex-1">
                  <p className="font-bold text-foreground">Cash on delivery</p>
                  <p className="text-xs text-muted-foreground">Pay the rider in cash or by QR when your order arrives.</p>
                </div>
                <CheckCircle2 className="h-5 w-5 text-brand" />
              </div>
              <div className="flex items-center gap-4 rounded-2xl border p-4 opacity-60" aria-disabled>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-muted text-muted-foreground"><Smartphone className="h-5 w-5" /></span>
                <div className="flex-1">
                  <p className="font-bold text-foreground">{onlineMethods.join(', ')}</p>
                  <p className="text-xs text-muted-foreground">Wallet payments with escrow switch on once Lekali's merchant accounts are connected.</p>
                </div>
              </div>
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-3xl border bg-card/40 p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-xl font-bold text-foreground">Your order</h2>
          <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
            {lines.map((l) => (
              <li key={l.product.id} className="flex items-center gap-3">
                <img src={l.product.image} alt="" className="h-12 w-12 rounded-xl object-cover" />
                <span className="line-clamp-2 flex-1 text-sm text-foreground">{l.product.title} <span className="text-muted-foreground">x{l.quantity}</span></span>
                <span className="text-sm font-medium text-foreground">{formatNPR(l.product.price * l.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-5 space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Subtotal</dt><dd className="text-foreground">{formatNPR(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Delivery</dt><dd className="text-foreground">{deliveryFee === 0 ? 'Free' : formatNPR(deliveryFee)}</dd></div>
            <div className="flex justify-between pt-2 text-base"><dt className="font-bold text-foreground">Total</dt><dd className="font-bold text-foreground">{formatNPR(total)}</dd></div>
          </dl>
          {error && <div className="mt-4"><Notice tone="error">{error}</Notice></div>}
          <button type="button" onClick={placeOrder} disabled={placing || !selected} className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-bold text-primary-foreground transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
            {placing && <Loader2 className="h-4 w-4 animate-spin" />} Place order
          </button>
          <p className="mt-4 flex items-start gap-2 text-xs leading-[1.5] text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" /> Prices are confirmed by Lekali when you place the order.</p>
          <Link to="/cart" className="mt-3 block text-center text-sm font-medium text-muted-foreground hover:text-foreground">Back to cart</Link>
        </aside>
      </div>

      <Sheet open={adding} onOpenChange={setAdding}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader className="mb-6 text-left">
            <SheetTitle className="font-display text-2xl tracking-[-0.02em]">New address</SheetTitle>
            <SheetDescription>Riders use this to reach your door.</SheetDescription>
          </SheetHeader>
          {adding && <AddressForm defaultName={profile?.full_name ?? ''} onSaved={() => { setAdding(false); load(); toast.success('Address saved'); }} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}
