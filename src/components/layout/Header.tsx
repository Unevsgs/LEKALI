import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Moon, ShieldCheck, ShoppingCart, Sun, Truck, User } from 'lucide-react';
import { usePreferences } from '@/lib/preferences';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCart } from '@/features/cart/CartProvider';
import { Logo } from './Logo';
import { MegaMenu } from './MegaMenu';
import { SearchBar } from './SearchBar';

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid h-10 w-10 place-items-center rounded-full text-foreground transition hover:bg-muted active:scale-95"
    >
      {children}
    </button>
  );
}

export function Header() {
  const { t, theme, toggleTheme, lang, toggleLang } = usePreferences();
  const { user, profile } = useAuth();
  const { count } = useCart();
  const firstName = (profile?.full_name || user?.email?.split('@')[0] || '').split(' ')[0];
  const [params] = useSearchParams();
  const q = params.get('q') ?? '';

  return (
    <>
      <div className="hidden border-b bg-background/60 sm:block">
        <div className="container-x flex h-9 items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-brand" /> Lekali Protect: your money is held safely until you confirm delivery
          </span>
          <span className="hidden items-center gap-1.5 md:flex">
            <Truck className="h-3.5 w-3.5 text-brand" /> Same-day delivery across Kathmandu Valley
          </span>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b glass-strong">
        <div className="container-x flex flex-wrap items-center gap-x-3 gap-y-3 py-3 lg:flex-nowrap lg:gap-x-4">
          <Logo />

          <div className="hidden lg:block">
            <MegaMenu />
          </div>

          <div className="order-last w-full lg:order-none lg:flex-1">
            <SearchBar key={q} initialQuery={q} />
          </div>

          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={lang === 'en' ? 'Switch to Nepali' : 'Switch to English'}
              className="h-10 rounded-full px-3 text-sm font-bold text-foreground transition hover:bg-muted"
            >
              {lang === 'en' ? 'नेपाली' : 'EN'}
            </button>
            <IconButton label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme}>
              {theme === 'dark' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </IconButton>
            <Link to="/cart" aria-label={`${t('cart')} (${count})`} className="relative hidden h-10 w-10 place-items-center rounded-full text-foreground transition hover:bg-muted md:grid">
              <ShoppingCart className="h-[18px] w-[18px]" />
              {count > 0 && (
                <span className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">{count > 99 ? '99+' : count}</span>
              )}
            </Link>
            <Link to="/sell" className="hidden h-10 items-center rounded-full border px-4 text-sm font-medium text-foreground transition hover:border-primary/50 hover:text-brand xl:flex">
              {t('startSelling')}
            </Link>
            {user ? (
              <Link to="/account" className="hidden h-10 items-center gap-2 rounded-full border pl-1 pr-4 text-sm font-bold text-foreground transition hover:border-primary/50 md:flex">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-xs text-primary-foreground">{(firstName[0] ?? 'L').toUpperCase()}</span>
                <span className="max-w-[120px] truncate">{firstName || t('account')}</span>
              </Link>
            ) : (
              <Link to="/login" className="hidden h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:brightness-110 md:flex">
                <User className="h-4 w-4" /> {t('signIn')}
              </Link>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
