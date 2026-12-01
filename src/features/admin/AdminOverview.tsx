import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Banknote, Gavel, Package, Tags, Wallet } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatNPR } from '@/lib/format';
import { Notice } from '@/features/auth/FormBits';

interface Stats {
  orders: number;
  openOrders: number;
  revenue: number;
  pendingKyc: number;
  listings: number;
  held: number;
  disputes: number;
}

export function AdminOverview() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [orders, kyc, listings, payouts, disputes] = await Promise.all([
        supabase.from('orders').select('status, total'),
        supabase.from('seller_profiles').select('user_id', { count: 'exact', head: true }).eq('kyc_status', 'submitted'),
        supabase.from('products').select('id', { count: 'exact', head: true }).eq('active', true).eq('blocked', false),
        supabase.from('seller_payouts').select('net').eq('status', 'held'),
        supabase.from('disputes').select('id', { count: 'exact', head: true }).eq('status', 'open'),
      ]);
      if (!alive) return;
      const failed = orders.error ?? kyc.error ?? listings.error ?? payouts.error ?? disputes.error;
      if (failed) {
        console.error('admin stats failed', failed);
        setError(true);
        return;
      }
      const rows = (orders.data ?? []) as { status: string; total: number }[];
      setStats({
        orders: rows.length,
        openOrders: rows.filter((r) => !['delivered', 'cancelled'].includes(r.status)).length,
        revenue: rows.filter((r) => r.status !== 'cancelled').reduce((s, r) => s + Number(r.total), 0),
        pendingKyc: kyc.count ?? 0,
        listings: listings.count ?? 0,
        held: ((payouts.data ?? []) as { net: number }[]).reduce((s, r) => s + Number(r.net), 0),
        disputes: disputes.count ?? 0,
      });
    })();
    return () => { alive = false; };
  }, []);

  if (error) return <Notice tone="error">Could not load the dashboard. Please refresh.</Notice>;

  const cards = [
    { label: 'Gross order value', value: stats ? formatNPR(stats.revenue) : null, icon: Banknote, to: '/admin/orders' },
    { label: 'Held in escrow', value: stats ? formatNPR(stats.held) : null, icon: Wallet, to: '/admin/payouts' },
    { label: 'Open disputes', value: stats ? String(stats.disputes) : null, icon: Gavel, to: '/admin/disputes' },
    { label: 'Open orders', value: stats ? `${stats.openOrders} of ${stats.orders}` : null, icon: Package, to: '/admin/orders' },
    { label: 'KYC awaiting review', value: stats ? String(stats.pendingKyc) : null, icon: BadgeCheck, to: '/admin/sellers' },
    { label: 'Live listings', value: stats ? String(stats.listings) : null, icon: Tags, to: '/admin/listings' },
  ];

  return (
    <div>
      <h2 className="text-xl font-bold text-foreground">Today at a glance</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {cards.map(({ label, value, icon: Icon, to }) => (
          <Link key={label} to={to} className="group rounded-2xl border bg-background/40 p-5 transition hover:border-primary/50">
            <div className="flex items-center justify-between">
              <Icon className="h-5 w-5 text-brand" />
              <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-brand" />
            </div>
            {value == null ? <div className="shimmer mt-4 h-8 w-28 rounded-lg" /> : <p className="mt-4 font-display text-2xl font-bold text-foreground">{value}</p>}
            <p className="mt-1 text-sm text-muted-foreground">{label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
