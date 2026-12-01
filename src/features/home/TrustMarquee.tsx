import { CreditCard, ShieldCheck, Smartphone, Truck, Wallet, Zap } from 'lucide-react';

const items = [
  { icon: ShieldCheck, label: 'Lekali Protect escrow' },
  { icon: Wallet, label: 'eSewa' },
  { icon: Smartphone, label: 'Khalti' },
  { icon: Zap, label: 'Fonepay QR' },
  { icon: CreditCard, label: 'ConnectIPS' },
  { icon: Truck, label: 'Cash on Delivery' },
  { icon: Truck, label: 'Same-day in Kathmandu Valley' },
];

export function TrustMarquee() {
  const loop = [...items, ...items];
  return (
    <div className="relative mt-8 overflow-hidden border-y py-4 [mask-image:linear-gradient(90deg,transparent,black_10%,black_90%,transparent)]">
      <ul className="flex w-max animate-marquee gap-10 hover:[animation-play-state:paused]">
        {loop.map((item, i) => (
          <li key={i} aria-hidden={i >= items.length} className="flex items-center gap-2 whitespace-nowrap text-sm font-medium text-muted-foreground">
            <item.icon className="h-4 w-4 text-brand" /> {item.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
