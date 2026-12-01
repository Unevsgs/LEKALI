import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Flame } from 'lucide-react';
import { discountPercent, formatNPR } from '@/lib/format';
import { usePreferences } from '@/lib/preferences';
import { useCatalog } from '@/features/catalog/CatalogProvider';

function msUntilMidnight() {
  const now = new Date();
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  return end.getTime() - now.getTime();
}

function useCountdown() {
  const [ms, setMs] = useState(msUntilMidnight);
  useEffect(() => {
    const id = window.setInterval(() => setMs(msUntilMidnight()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const total = Math.floor(ms / 1000);
  return [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
}

function TimeBox({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="grid h-12 w-12 place-items-center rounded-xl bg-[#0A0A0B] font-display text-xl font-bold tabular-nums text-[#C6FF3D] sm:h-14 sm:w-14 sm:text-2xl">
        {String(value).padStart(2, '0')}
      </span>
      <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#0A0A0B]/70">{label}</span>
    </div>
  );
}

export function FlashDeals() {
  const { t } = usePreferences();
  const [h, m, s] = useCountdown();
  const { status, flashDeals } = useCatalog();

  if (status === 'error' || (status === 'ready' && flashDeals.length === 0)) return null;

  return (
    <section className="container-x mt-20">
      <div className="overflow-hidden rounded-[2rem] bg-[#C6FF3D] p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#0A0A0B] text-[#C6FF3D]">
              <Flame className="h-7 w-7" />
            </span>
            <div>
              <h2 className="font-display text-3xl font-bold tracking-[-0.03em] text-[#0A0A0B] sm:text-4xl">{t('flashDeals')}</h2>
              <p className="text-sm font-medium text-[#0A0A0B]/70">New drops every midnight. Limited stock.</p>
            </div>
          </div>
          <div className="flex items-center gap-3" role="timer" aria-label={`${t('endsIn')} ${h} hours ${m} minutes`}>
            <span className="mr-1 text-sm font-bold text-[#0A0A0B]">{t('endsIn')}</span>
            <TimeBox value={h} label="hrs" />
            <TimeBox value={m} label="min" />
            <TimeBox value={s} label="sec" />
          </div>
        </div>

        <div className="no-scrollbar -mx-5 mt-8 flex snap-x gap-3 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-6 lg:overflow-visible lg:px-0">
          {status === 'loading' && Array.from({ length: 6 }, (_, i) => <div key={i} aria-hidden className="shimmer h-[300px] w-[180px] shrink-0 rounded-2xl bg-[#0A0A0B]/80 lg:w-auto" />)}
          {flashDeals.map(({ product, soldPercent }, i) => (
            <motion.article
              key={product.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="group w-[180px] shrink-0 snap-start overflow-hidden rounded-2xl bg-[#0A0A0B] lg:w-auto"
            >
              <Link to={`/p/${product.id}`} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6FF3D]">
              <div className="relative aspect-square overflow-hidden">
                <img src={product.image} alt={product.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                <span className="absolute left-2 top-2 rounded-full bg-pink-500 px-2 py-0.5 text-[11px] font-bold text-white">
                  -{discountPercent(product.price, product.originalPrice)}%
                </span>
              </div>
              <div className="space-y-2 p-3">
                <p className="line-clamp-1 text-sm text-white/90">{product.title}</p>
                <div>
                  <p className="font-bold text-white">{formatNPR(product.price)}</p>
                  {product.originalPrice && <p className="text-xs text-white/50 line-through">{formatNPR(product.originalPrice)}</p>}
                </div>
                <div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#C6FF3D] to-pink-500" style={{ width: `${soldPercent}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] text-white/60">{soldPercent}% claimed</p>
                </div>
              </div>
              </Link>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
