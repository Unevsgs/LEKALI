import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronDown, LayoutGrid } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePreferences } from '@/lib/preferences';
import { categories } from '@/features/catalog/categories';

export function MegaMenu() {
  const { t, lang } = usePreferences();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(categories[0]);
  const wrapRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname, location.search]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="static">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        className={cn(
          'flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition',
          open ? 'border-primary/50 bg-primary text-primary-foreground' : 'border-input bg-muted/60 text-foreground hover:border-primary/40',
        )}
      >
        <LayoutGrid className="h-4 w-4" />
        {t('categories')}
        <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-x-0 top-full z-50 pt-2"
          >
            <div className="container-x">
              <div className="grid grid-cols-[280px_1fr] overflow-hidden rounded-3xl border glass-strong shadow-2xl">
                <ul className="max-h-[70vh] overflow-y-auto border-r p-2 no-scrollbar">
                  {categories.map((c) => (
                    <li key={c.slug}>
                      <Link
                        to={`/c/${c.slug}`}
                        onMouseEnter={() => setActive(c)}
                        onFocus={() => setActive(c)}
                        className={cn(
                          'flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition',
                          active.slug === c.slug ? 'bg-primary/10 text-foreground' : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        <c.icon className={cn('h-4 w-4', active.slug === c.slug && 'text-brand')} />
                        <span className="truncate">{lang === 'ne' ? c.nameNe : c.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>

                <div className="grid grid-cols-[1fr_280px] gap-6 p-6">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Browse</p>
                    <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground">
                      {lang === 'ne' ? active.nameNe : active.name}
                    </h3>
                    <div className="mt-5 grid grid-cols-2 gap-2">
                      {active.subcategories.map((s) => (
                        <Link
                          key={s}
                          to={`/c/${active.slug}`}
                          className="group flex items-center justify-between rounded-xl border bg-muted/40 px-4 py-3 text-sm text-foreground transition hover:border-primary/40 hover:bg-primary/5"
                        >
                          {s}
                          <ArrowRight className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                        </Link>
                      ))}
                    </div>
                    <Link to="/categories" className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
                      {t('allCategories')} <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>

                  <Link to={`/c/${active.slug}`} className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-600 to-pink-600">
                    {active.image && (
                      <img src={active.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70 transition duration-700 group-hover:scale-105" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="relative flex h-full min-h-[240px] flex-col justify-end p-5 text-white">
                      <active.icon className="mb-3 h-7 w-7 text-[#C6FF3D]" />
                      <p className="font-display text-lg font-bold leading-tight">Shop {active.name}</p>
                      <p className="mt-1 text-sm text-white/80">Protected by Lekali escrow</p>
                    </div>
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
