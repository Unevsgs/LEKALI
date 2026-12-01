import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Heart, LayoutDashboard, LogOut, MapPin, MessagesSquare, Package, ShieldCheck, Store, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useAuth } from '@/features/auth/AuthProvider';
import { STAFF_ROLES } from '@/features/auth/types';

const nav = [
  { to: '/account', label: 'Profile', icon: User, end: true },
  { to: '/account/orders', label: 'Orders', icon: Package, end: false },
  { to: '/account/wishlist', label: 'Wishlist', icon: Heart, end: false },
  { to: '/account/enquiries', label: 'Enquiries', icon: MessagesSquare, end: false },
  { to: '/account/addresses', label: 'Addresses', icon: MapPin, end: false },
  { to: '/seller', label: 'Seller Center', icon: Store, end: false },
];

const roleLabel: Record<string, string> = {
  buyer: 'Buyer', seller: 'Seller', rider: 'Rider', moderator: 'Moderator', finance: 'Finance', admin: 'Admin', super_admin: 'Super admin',
};

export function AccountLayout() {
  const { profile, user, roles, signOut, hasRole } = useAuth();
  const isStaff = hasRole(STAFF_ROLES);
  const navigate = useNavigate();
  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'Lekali shopper';
  const initials = displayName.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  async function handleSignOut() {
    await signOut();
    toast.success('Signed out. See you soon.');
    navigate('/', { replace: true });
  }

  return (
    <div className="container-x py-8 md:py-12">
      <div className="relative overflow-hidden rounded-[28px] border bg-card/40 p-6 md:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-5">
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-primary font-display text-xl font-bold text-primary-foreground">{initials}</span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">My account</p>
            <h1 className="mt-1 truncate font-display text-2xl font-bold tracking-[-0.03em] text-foreground md:text-3xl">Namaste, {displayName.split(' ')[0]}</h1>
            <div className="mt-2 flex flex-wrap gap-2">
              {roles.map((r) => (
                <span key={r} className="rounded-full border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">{roleLabel[r] ?? r}</span>
              ))}
              {profile?.phone_verified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-500"><ShieldCheck className="h-3 w-3" /> Phone verified</span>
              )}
            </div>
          </div>
          <button type="button" onClick={handleSignOut} className="inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-bold text-foreground transition hover:border-destructive/50 hover:text-destructive">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Account" className="no-scrollbar flex gap-2 overflow-x-auto lg:flex-col">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cn('flex h-11 shrink-0 items-center gap-3 rounded-xl px-4 text-sm font-bold transition', isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}
            >
              <Icon className="h-4 w-4" /> {label}
            </NavLink>
          ))}
          {isStaff && (
            <NavLink to="/admin" className="flex h-11 shrink-0 items-center gap-3 rounded-xl border border-primary/30 px-4 text-sm font-bold text-brand transition hover:bg-primary/10">
              <LayoutDashboard className="h-4 w-4" /> Admin console
            </NavLink>
          )}
        </nav>
        <div className="min-w-0 rounded-[24px] border bg-card/30 p-5 md:p-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
