import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, Store, Users } from 'lucide-react';
import { usePreferences } from '@/lib/preferences';
import { MagneticButton } from './MagneticButton';

const stats = [
  { icon: Users, value: '2.4M+', label: 'Monthly shoppers' },
  { icon: Store, value: '38,000', label: 'Active sellers' },
  { icon: BarChart3, value: '77', label: 'Districts served' },
];

export function SellCta() {
  const { t } = usePreferences();
  return (
    <section className="container-x mt-24">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-violet-600 via-fuchsia-600 to-pink-500 p-8 text-white sm:p-12 lg:p-16">
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-[#C6FF3D]/30 blur-3xl" />
        <div className="relative grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/80">Lekali Seller Center</p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-[1.05] tracking-[-0.03em] sm:text-5xl">
              Your shop, open to all of Nepal.
            </h2>
            <p className="mt-4 max-w-lg text-white/85">
              List tea from your estate, phones from your store, or the bike in your garage. Lekali builds the right listing for whatever you sell.
            </p>
            <div className="mt-8">
              <MagneticButton>
                <Link to="/sell" className="inline-flex h-12 items-center gap-2 rounded-full bg-[#0A0A0B] px-6 text-sm font-bold text-[#C6FF3D] transition hover:scale-[1.02]">
                  {t('startSelling')} <ArrowRight className="h-4 w-4" />
                </Link>
              </MagneticButton>
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-3">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
                <s.icon className="h-5 w-5 text-white/80" />
                <dd className="mt-3 font-display text-xl font-bold sm:text-2xl">{s.value}</dd>
                <dt className="text-xs text-white/75">{s.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
