import { NavLink, Outlet } from 'react-router-dom';
import { BadgeCheck, Gavel, History, LayoutDashboard, Package, Percent, ShieldCheck, Store, Tags, Users, Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/features/auth/AuthProvider';
import { FINANCE_ROLES, MODERATION_ROLES, STAFF_ROLES } from '@/features/auth/types';

const nav = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true, roles: STAFF_ROLES },
  { to: '/admin/sellers', label: 'Seller KYC', icon: BadgeCheck, end: false, roles: MODERATION_ROLES },
  { to: '/admin/orders', label: 'Orders', icon: Package, end: false, roles: STAFF_ROLES },
  { to: '/admin/disputes', label: 'Disputes', icon: Gavel, end: false, roles: STAFF_ROLES },
  { to: '/admin/payouts', label: 'Escrow & payouts', icon: Wallet, end: false, roles: FINANCE_ROLES },
  { to: '/admin/listings', label: 'Listings', icon: Tags, end: false, roles: MODERATION_ROLES },
  { to: '/admin/stores', label: 'Stores & trust', icon: Store, end: false, roles: MODERATION_ROLES },
  { to: '/admin/users', label: 'Users & roles', icon: Users, end: false, roles: STAFF_ROLES },
  { to: '/admin/commission', label: 'Commission', icon: Percent, end: false, roles: STAFF_ROLES },
  { to: '/admin/audit', label: 'Activity log', icon: History, end: false, roles: STAFF_ROLES },
];

export function AdminLayout() {
  const { hasRole } = useAuth();
  return (
    <div className="container-x py-8 md:py-12">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-foreground"><ShieldCheck className="h-6 w-6" /></span>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">Lekali Control</p>
          <h1 className="font-display text-2xl font-bold tracking-[-0.03em] text-foreground md:text-3xl">Admin console</h1>
        </div>
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Admin" className="no-scrollbar flex gap-2 overflow-x-auto lg:flex-col">
          {nav.filter((n) => hasRole(n.roles)).map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('flex h-11 shrink-0 items-center gap-3 rounded-xl px-4 text-sm font-bold transition', isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
              <Icon className="h-4 w-4" /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="min-w-0 rounded-[24px] border bg-card/30 p-5 md:p-8"><Outlet /></div>
      </div>
    </div>
  );
}
