import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gavel, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { formatNPR } from '@/lib/format';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/features/auth/FormBits';
import { formatDate } from '@/features/account/OrdersPage';
import { disputeReasons, type DisputeReason } from '@/features/orders/DisputeDialog';

interface DisputeRow {
  id: string;
  order_id: string;
  reason: DisputeReason;
  details: string;
  status: 'open' | 'refunded' | 'released';
  resolution_note: string | null;
  created_at: string;
  orders: { order_number: string; total: number } | null;
}

export function AdminDisputes() {
  const [open, setOpen] = useState(true);
  const [rows, setRows] = useState<DisputeRow[] | null>(null);
  const [error, setError] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setRows(null);
    let q = supabase.from('disputes').select('id, order_id, reason, details, status, resolution_note, created_at, orders(order_number, total)').order('created_at', { ascending: !open }).limit(200);
    q = open ? q.eq('status', 'open') : q.neq('status', 'open');
    const { data, error: err } = await q;
    if (err) {
      console.error('disputes failed', err);
      return setError(true);
    }
    setError(false);
    setRows((data ?? []) as unknown as DisputeRow[]);
  }, [open]);

  useEffect(() => {
    load();
  }, [load]);

  async function resolve(d: DisputeRow, decision: 'refunded' | 'released') {
    const note = notes[d.id]?.trim() ?? '';
    if (note.length < 3) return toast.error('Add a short note for both parties first.');
    setBusy(d.id + decision);
    const { error: err } = await supabase.rpc('admin_resolve_dispute', { p_dispute_id: d.id, p_decision: decision, p_note: note });
    setBusy(null);
    if (err) {
      console.error('resolve failed', err);
      return toast.error('Could not resolve this dispute.');
    }
    toast.success(decision === 'refunded' ? 'Buyer will be refunded' : 'Seller payment released');
    load();
  }

  if (error) return <Notice tone="error">Could not load disputes. Please refresh.</Notice>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-foreground">Disputes</h2>
        <div className="flex gap-2">
          {[true, false].map((v) => (
            <button key={String(v)} type="button" onClick={() => setOpen(v)} className={cn('h-9 rounded-full px-4 text-xs font-bold transition', open === v ? 'bg-primary text-primary-foreground' : 'border text-muted-foreground hover:text-foreground')}>{v ? 'Open' : 'Resolved'}</button>
          ))}
        </div>
      </div>
      <div className="mt-5">
        {!rows ? (
          <div className="space-y-2">{[0, 1].map((i) => <div key={i} className="shimmer h-32 rounded-xl border" />)}</div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Gavel} title={open ? 'No open disputes' : 'No resolved disputes'} body={open ? 'Buyers and sellers are happy right now.' : 'Resolved cases appear here.'} />
        ) : (
          <ul className="space-y-3">
            {rows.map((d) => (
              <li key={d.id} className="rounded-2xl border bg-card/40 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/orders/${d.order_id}`} className="font-mono text-sm font-bold text-foreground hover:text-brand">{d.orders?.order_number}</Link>
                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-500">{disputeReasons[d.reason]}</span>
                  {d.orders && <span className="text-xs text-muted-foreground">{formatNPR(d.orders.total)}</span>}
                  <span className="ml-auto text-xs text-muted-foreground">{formatDate(d.created_at)}</span>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-[1.5] text-foreground">{d.details}</p>
                {d.status === 'open' ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <input value={notes[d.id] ?? ''} onChange={(e) => setNotes((n) => ({ ...n, [d.id]: e.target.value }))} maxLength={500} placeholder="Decision note shown to both parties" className="h-10 min-w-0 flex-1 rounded-full border bg-background/60 px-4 text-sm text-foreground outline-none focus:border-primary/70" />
                    <button type="button" disabled={!!busy} onClick={() => resolve(d, 'refunded')} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-destructive/50 px-4 text-xs font-bold text-destructive transition hover:bg-destructive/10 disabled:opacity-50">
                      {busy === d.id + 'refunded' && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Refund buyer
                    </button>
                    <button type="button" disabled={!!busy} onClick={() => resolve(d, 'released')} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-bold text-primary-foreground transition hover:brightness-110 disabled:opacity-50">
                      {busy === d.id + 'released' && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Pay seller
                    </button>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-muted-foreground">{d.status === 'refunded' ? 'Refunded to buyer' : 'Paid to seller'}{d.resolution_note ? `: ${d.resolution_note}` : ''}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
