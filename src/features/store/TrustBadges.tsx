import { BadgeCheck, Building2, CalendarDays, Facebook, PackageCheck, Phone, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { memberSince, type PublicStore } from './store-api';

interface Signal {
  icon: LucideIcon;
  label: string;
  detail: string;
  ok: boolean;
}

export function trustSignals(store: PublicStore): Signal[] {
  return [
    { icon: BadgeCheck, label: 'Identity verified', detail: 'Citizenship or company papers checked by Lekali', ok: store.kyc_verified },
    { icon: Facebook, label: store.facebook_verified ? 'Facebook verified' : store.facebook_url ? 'Facebook linked' : 'No Facebook linked', detail: store.facebook_verified ? 'Lekali confirmed this page belongs to the seller' : store.facebook_url ? 'Linked by the seller, not yet confirmed' : 'Seller has not linked a Facebook profile', ok: store.facebook_verified },
    { icon: Phone, label: store.phone_verified ? 'Phone verified' : 'Phone not verified', detail: 'Nepali mobile number confirmed by SMS', ok: store.phone_verified },
    { icon: Building2, label: store.pan_registered ? 'PAN / VAT registered' : 'No PAN on file', detail: store.seller_type === 'business' ? 'Registered business' : 'Individual seller', ok: store.pan_registered },
    { icon: PackageCheck, label: `${store.completed_orders} delivered ${store.completed_orders === 1 ? 'order' : 'orders'}`, detail: 'Completed through Lekali Protect', ok: store.completed_orders > 0 },
    { icon: CalendarDays, label: `Since ${memberSince(store.member_since)}`, detail: 'Selling on Lekali', ok: true },
  ];
}

export function trustScore(store: PublicStore) {
  const signals = trustSignals(store);
  return Math.round((signals.filter((s) => s.ok).length / signals.length) * 100);
}

export function TrustBadges({ store, compact = false }: { store: PublicStore; compact?: boolean }) {
  const signals = trustSignals(store);
  return (
    <ul className={cn('grid gap-2', compact ? 'grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3')}>
      {signals.map(({ icon: Icon, label, detail, ok }) => (
        <li key={label} className={cn('flex items-start gap-3 rounded-2xl border p-3 transition', ok ? 'border-primary/30 bg-primary/[0.06]' : 'opacity-70')}>
          <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-xl', ok ? 'bg-primary/20 text-brand' : 'bg-muted text-muted-foreground')}>
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold leading-[1.2] text-foreground">{label}</p>
            {!compact && <p className="mt-1 text-xs leading-[1.5] text-muted-foreground">{detail}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function TrustRing({ score, size = 64 }: { score: number; size?: number }) {
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} aria-label={`Trust score ${score} out of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={5} className="text-muted" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={5} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * score) / 100} className="text-primary transition-[stroke-dashoffset] duration-1000" />
      </svg>
      <span className="absolute font-display text-sm font-bold text-foreground">{score}</span>
    </div>
  );
}
