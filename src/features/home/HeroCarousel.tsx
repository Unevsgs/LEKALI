import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { usePreferences } from '@/lib/preferences';
import { MagneticButton } from './MagneticButton';

const slides = [
  {
    image: '/hero-ilam.webp',
    eyebrow: 'Ilam Tea Picks',
    title: 'Straight from the gardens of Ilam.',
    body: 'First flush teas, cliff honey and handwoven pashmina from verified local makers.',
    to: '/c/ilam-tea',
  },
  {
    image: '/hero-tech.webp',
    eyebrow: 'Electronics Week',
    title: 'Next-gen tech. Up to 40% off.',
    body: 'Official warranty phones, laptops and audio, with money held safely until delivery.',
    to: '/c/electronics',
  },
  {
    image: '/hero-festival.webp',
    eyebrow: 'Tihar Collection',
    title: 'Light up every home this Tihar.',
    body: 'Diyo, marigold garlands, sweets and gifts delivered same-day across the Valley.',
    to: '/c/gifts-festivals',
  },
];

const DURATION = 6500;

export function HeroCarousel() {
  const { t } = usePreferences();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = useCallback((dir: number) => setIndex((i) => (i + dir + slides.length) % slides.length), []);

  useEffect(() => {
    if (paused) return;
    const id = window.setTimeout(() => go(1), DURATION);
    return () => window.clearTimeout(id);
  }, [index, paused, go]);

  const slide = slides[index];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured collections"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative h-[560px] overflow-hidden bg-black sm:h-[600px] md:rounded-[2rem] lg:h-[640px]"
    >
      <AnimatePresence initial={false}>
        <motion.img
          key={slide.image}
          src={slide.image}
          alt=""
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ opacity: { duration: 0.9 }, scale: { duration: 7, ease: 'linear' } }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

      <div className="relative flex h-full flex-col justify-end px-6 pb-20 sm:px-10 lg:px-16 lg:pb-24">
        <AnimatePresence mode="wait">
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-2xl"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium uppercase tracking-wider text-white backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C6FF3D]" /> {slide.eyebrow}
            </span>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.05] tracking-[-0.03em] text-white sm:text-5xl lg:text-7xl">
              {slide.title}
            </h1>
            <p className="mt-5 max-w-lg text-base text-white/80 sm:text-lg">{slide.body}</p>
            <div className="mt-8">
              <MagneticButton>
                <Link
                  to={slide.to}
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-[#C6FF3D] px-6 text-sm font-bold text-[#0A0A0B] shadow-[0_10px_40px_-10px_rgba(198,255,61,0.7)] transition hover:brightness-110"
                >
                  {t('shopNow')} <ArrowRight className="h-4 w-4" />
                </Link>
              </MagneticButton>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="absolute inset-x-6 bottom-8 flex items-center gap-4 sm:inset-x-10 lg:inset-x-16">
        <div className="flex flex-1 gap-2">
          {slides.map((s, i) => (
            <button
              key={s.image}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show slide ${i + 1}: ${s.eyebrow}`}
              aria-current={i === index}
              className="h-1 flex-1 overflow-hidden rounded-full bg-white/25 sm:max-w-24"
            >
              {i === index && (
                <motion.span
                  key={`${index}-${paused}`}
                  className="block h-full origin-left bg-white"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: paused ? 0.02 : 1 }}
                  transition={{ duration: paused ? 0.2 : DURATION / 1000, ease: 'linear' }}
                />
              )}
              {i < index && <span className="block h-full bg-white/70" />}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {[{ dir: -1, Icon: ChevronLeft, label: 'Previous slide' }, { dir: 1, Icon: ChevronRight, label: 'Next slide' }].map(({ dir, Icon, label }) => (
            <button
              key={label}
              type="button"
              onClick={() => go(dir)}
              aria-label={label}
              className="grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-white hover:text-black"
            >
              <Icon className="h-5 w-5" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
