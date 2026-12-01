import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Eye, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { EmptyState } from '@/components/EmptyState';
import { Notice } from '@/features/auth/FormBits';
import { formatDate } from '@/features/account/OrdersPage';
import { docLabels, KYC_COLUMNS, SELLER_COLUMNS, type KycDocument, type SellerProfile } from '@/features/seller/seller-types';

type Applicant = SellerProfile & { docs: KycDocument[]; owner?: { full_name: string | null; phone: string | null } };

export function SellerReview() {
  const [items, setItems] = useState<Applicant[] | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const { data: sellers, error: sErr } = await supabase.from('seller_profiles').select(SELLER_COLUMNS).eq('kyc_status', 'submitted').order('created_at');
    if (sErr) {
      console.error('kyc queue failed', sErr);
      return setError(true);
    }
    const list = (sellers ?? []) as SellerProfile[];
    const ids = list.map((s) => s.user_id);
    const [docs, owners] = ids.length
      ? await Promise.all([
          supabase.from('kyc_documents').select(KYC_COLUMNS).in('user_id', ids),
          supabase.from('profiles').select('id, full_name, phone').in('id', ids),
        ])
      : [{ data: [], error: null }, { data: [], error: null }];
    if (docs.error || owners.error) {
      console.error('kyc docs failed', docs.error ?? owners.error);
      return setError(true);
    }
    const docRows = (docs.data ?? []) as KycDocument[];
    const ownerRows = (owners.data ?? []) as { id: string; full_name: string | null; phone: string | null }[];
    setError(false);
    setItems(list.map((s) => ({ ...s, docs: docRows.filter((d) => d.user_id === s.user_id), owner: ownerRows.find((o) => o.id === s.user_id) })));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function view(doc: KycDocument) {
    const { data, error: err } = await supabase.storage.from('kyc-documents').createSignedUrl(doc.storage_path, 300);
    if (err || !data?.signedUrl) {
      console.error('signed url failed', err);
      return toast.error('Could not open that document.');
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  }

  async function decide(s: Applicant, decision: 'approved' | 'rejected') {
    const note = (notes[s.user_id] ?? '').trim();
    if (decision === 'rejected' && note.length < 3) return toast.error('Add a short note telling the seller what to fix.');
    setBusy(s.user_id + decision);
    const { error: err } = await supabase.rpc('review_seller', { p_user: s.user_id, p_decision: decision, p_note: note.slice(0, 500) || null });
    setBusy(null);
    if (err) {
      console.error('review failed', err);
      return toast.error('Could not save the decision. Please try again.');
    }
    toast.success(decision === 'approved' ? `${s.store_name} is now a verified seller` : `${s.store_name} was asked for changes`);
    load();
  }

  if (error) return <Notice tone="error">Could not load the KYC queue. Please refresh.</Notice>;
  if (!items) return <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="shimmer h-32 rounded-2xl border" />)}</div>;
  if (items.length === 0) return <EmptyState icon={BadgeCheck} title="Queue is clear" body="No sellers are waiting for verification right now." />;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-foreground">Seller verification <span className="text-muted-foreground">({items.length})</span></h2>
      {items.map((s) => (
        <article key={s.user_id} className="rounded-2xl border bg-background/40 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-bold text-foreground">{s.store_name}</h3>
            <span className="text-xs text-muted-foreground">Applied {formatDate(s.created_at)}</span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {s.owner?.full_name || 'Unnamed'} · {s.owner?.phone || 'No phone'} · {s.seller_type === 'business' ? 'Business' : 'Individual'}{s.pan_vat_number ? ` · PAN ${s.pan_vat_number}` : ''}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {s.docs.map((d) => (
              <button key={d.id} type="button" onClick={() => view(d)} className="inline-flex h-9 items-center gap-2 rounded-full border px-3 text-xs font-bold text-foreground transition hover:border-primary/50">
                <Eye className="h-3.5 w-3.5 text-brand" /> {docLabels[d.doc_type]}
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input value={notes[s.user_id] ?? ''} onChange={(e) => setNotes((n) => ({ ...n, [s.user_id]: e.target.value }))} maxLength={500} placeholder="Note to seller (required to reject)" className="h-11 flex-1 rounded-xl border bg-background/60 px-4 text-sm text-foreground outline-none focus:border-primary/70" />
            <button type="button" disabled={busy != null} onClick={() => decide(s, 'rejected')} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold text-foreground transition hover:border-destructive/50 hover:text-destructive disabled:opacity-50">
              {busy === s.user_id + 'rejected' ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />} Reject
            </button>
            <button type="button" disabled={busy != null} onClick={() => decide(s, 'approved')} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:brightness-110 disabled:opacity-50">
              {busy === s.user_id + 'approved' ? <Loader2 className="h-4 w-4 animate-spin" /> : <BadgeCheck className="h-4 w-4" />} Approve
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
