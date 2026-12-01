import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { categories } from '@/features/catalog/categories';
import { Logo } from './Logo';

const columns = [
  { title: 'Shop', links: categories.slice(0, 6).map((c) => ({ label: c.name, to: `/c/${c.slug}` })) },
  { title: 'Sell on Lekali', links: [{ label: 'Start selling', to: '/sell' }, { label: 'Seller Center', to: '/seller' }, { label: 'Fees & commission', to: '/sell#fees' }, { label: 'Seller KYC', to: '/seller' }] },
  { title: 'Help', links: [{ label: 'Lekali Protect', to: '/protect' }, { label: 'Track an order', to: '/account/orders' }, { label: 'Returns & refunds', to: '/help#returns' }, { label: 'Contact support', to: '/help#contact' }, { label: 'About Lekali', to: '/about' }] },
];

const payments = ['eSewa', 'Khalti', 'Fonepay', 'ConnectIPS', 'Cash on Delivery'];

export function Footer() {
  return (
    <footer className="mt-24 border-t bg-background/60 pb-24 md:pb-0">
      <div className="container-x grid gap-10 py-16 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">
            Nepal's marketplace, from Ilam tea estates to New Road electronics. Every order is protected until it reaches you.
          </p>
          <p className="flex items-center gap-2 text-sm text-foreground">
            <ShieldCheck className="h-4 w-4 text-brand" /> Escrow-protected payments
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h4 className="mb-4 text-sm font-bold text-foreground">{col.title}</h4>
            <ul className="space-y-2.5">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="text-sm text-muted-foreground transition hover:text-foreground">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t">
        <div className="container-x flex flex-col gap-4 py-6 text-xs text-muted-foreground md:flex-row md:items-center md:justify-between">
          <p>&copy; 2026 Lekali Pvt. Ltd. Owned by Devendra Rimal &middot; Ilam Organic. Made in Nepal.</p>
          <ul className="flex flex-wrap gap-2">
            {payments.map((p) => (
              <li key={p} className="rounded-md border px-2.5 py-1 font-medium text-foreground/80">{p}</li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
