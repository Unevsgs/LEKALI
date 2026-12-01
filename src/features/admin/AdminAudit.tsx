import { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/features/auth/FormBits';

interface LogRow {
  id: number;
  actor_id: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

const actionLabels: Record<string, string> = {
  'order.status': 'Order status changed',
  'listing.block': 'Listing blocked',
  'listing.restore': 'Listing restored',
  'order.buyer_confirmed': 'Buyer confirmed receipt',
  'dispute.open': 'Dispute opened',
  'dispute.resolve': 'Dispute resolved',
  'payout.release': 'Payout released',
  'commission.set': 'Commission changed',
  'seller.facebook_verified': 'Facebook verification',
  'role.grant': 'Role granted',
  'role.revoke': 'Role removed',
  'user.block': 'User blocked',
  'user.unblock': 'User unblocked',
};

function summary(meta: LogRow['metadata']) {
  if (!meta) return '';
  return Object.entries(meta)
    .filter(([, v]) => typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')
    .map(([k, v]) => `${k}: ${String(v)}`)
    .join(' · ');
}

export function AdminAudit() {
  const [rows, setRows] = useState<LogRow[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    supabase.from('audit_logs').select('id, actor_id, action, entity, entity_id, metadata, created_at').order('created_at', { ascending: false }).limit(150).then(({ data, error: err }) => {
      if (err) {
        console.error('audit failed', err);
        return setError(true);
      }
      setRows((data ?? []) as LogRow[]);
    });
  }, []);

  if (error) return <Notice tone="error">Could not load the activity log. Please refresh.</Notice>;

  return (
    <div>
      <h2 className="text-xl font-bold text-foreground">Activity log</h2>
      <p className="mt-1 text-sm text-muted-foreground">Every money, moderation and permission action, newest first.</p>
      <div className="mt-5">
        {!rows ? (
          <div className="space-y-2">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="shimmer h-14 rounded-xl border" />)}</div>
        ) : rows.length === 0 ? (
          <EmptyState icon={History} title="No activity yet" body="Staff actions will be recorded here." />
        ) : (
          <ol className="relative space-y-1 border-l pl-5">
            {rows.map((r) => (
              <li key={r.id} className="relative rounded-xl p-3 transition hover:bg-muted/40">
                <span aria-hidden className="absolute -left-[26px] top-4 h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-background" />
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <p className="text-sm font-bold text-foreground">{actionLabels[r.action] ?? r.action}</p>
                  <time className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</time>
                </div>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{[r.entity, r.entity_id?.slice(0, 8), summary(r.metadata)].filter(Boolean).join(' · ')}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
