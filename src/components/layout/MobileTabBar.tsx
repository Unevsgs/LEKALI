import { NavLink } from 'react-router-dom';
import { Home, LayoutGrid, Plus, ShoppingCart, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePreferences, type StringKey } from '@/lib/preferences';

const tabs: { to: string; key: StringKey; icon: typeof Home }[] = [
  { to: '/', key: 'home', icon: Home },
  { to: '/categories', key: 'categories', icon: LayoutGrid },
  { to: '/sell', key: 'sell', icon: Plus },
  { to: '/cart', key: 'cart', icon: ShoppingCart },
  { to: '/account', key: 'account', icon: User },
];

export function MobileTabBar() {
  const { t } = usePreferences();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t glass-strong pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {tabs.map(({ to, key, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn('flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition', isActive ? 'text-brand' : 'text-muted-foreground')
              }
            >
              {key === 'sell' ? (
                <span className="-mt-6 grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-[0_8px_30px_-6px_hsl(var(--primary)/0.6)]">
                  <Icon className="h-6 w-6" strokeWidth={2.5} />
                </span>
              ) : (
                <Icon className="h-5 w-5" />
              )}
              {t(key)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
