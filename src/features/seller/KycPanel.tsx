import { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, Loader2, Send, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { Notice } from '@/features/auth/FormBits';
import { useAuth } from '@/features/auth/AuthProvider';
import { docLabels, KYC_COLUMNS, type DocType, type KycDocument, type SellerProfile } from './seller-types';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_BYTES = 5 * 1024 * 1024;

export function KycPanel({ seller, onChanged }: { seller: SellerProfile; onChanged: () => void }) {
  const { user } = useAuth();
  const [docs, setDocs] = useState<KycDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [docType, setDocType] = useState<DocType>(seller.seller_type === 'business' ? 'pan_certificate' : 'citizenship_front');
  const [busy, setBusy] = useState<'upload' | 'submit' | string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const editable = seller.kyc_status === 'not_submitted' || seller.kyc_status === 'rejected';

  const load = useCallback(async () => {
    if (!user) return;
    const { data, error: err } = await supabase.from('kyc_documents').select(KYC_COLUMNS).eq('user_id', user.id).order('created_at');
    if (err) {
      console.error('kyc load failed', err);
      setError('Could not load your documents. Please refresh.');
    } else {
      setError(null);
      setDocs((data ?? []) as KycDocument[]);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  async function upload(file: File) {
    if (!user) return;
    if (!ALLOWED.includes(file.type)) return setError('Upload a JPG, PNG, WEBP or PDF file.');
    if (file.size > MAX_BYTES) return setError('Files must be 5 MB or smaller.');
    setBusy('upload');
    setError(null);
    const ext = file.type === 'application/pdf' ? 'pdf' : file.type.split('/')[1];
    const path = `${user.id}/${docType}-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from('kyc-documents').upload(path, file, { contentType: file.type, upsert: false });
    if (upErr) {
      console.error('kyc upload failed', upErr);
      setBusy(null);
      return setError('Upload failed. Please try again.');
    }
    const { error: rowErr } = await supabase.from('kyc_documents').insert({ doc_type: docType, storage_path: path });
    setBusy(null);
    if (rowErr) {
      console.error('kyc row failed', rowErr);
      await supabase.storage.from('kyc-documents').remove([path]);
      return setError('Could not save the document. Please try again.');
    }
    toast.success(`${docLabels[docType]} uploaded`);
    load();
  }

  async function remove(doc: KycDocument) {
    setBusy(doc.id);
    const { error: err } = await supabase.from('kyc_documents').delete().eq('id', doc.id);
    if (!err) await supabase.storage.from('kyc-documents').remove([doc.storage_path]);
    setBusy(null);
    if (err) {
      console.error('kyc delete failed', err);
      return toast.error('Could not remove that document.');
    }
    load();
  }

  async function submit() {
    setBusy('submit');
    const { error: err } = await supabase.rpc('submit_seller_kyc');
    setBusy(null);
    if (err) {
      console.error('kyc submit failed', err);
      return toast.error('Upload at least one document before submitting.');
    }
    toast.success('Submitted for review', { description: 'We usually review within one working day.' });
    onChanged();
  }

  const pending = docs.filter((d) => d.status === 'pending');

  return (
    <section className="rounded-3xl border bg-card/40 p-5 sm:p-6">
      <h2 className="text-lg font-bold text-foreground">Verification documents</h2>
      <p className="mt-1 text-sm text-muted-foreground">Files are private. Only you and the Lekali review team can see them.</p>

      {loading ? (
        <div className="mt-4 space-y-2">{[0, 1].map((i) => <div key={i} className="shimmer h-14 rounded-xl border" />)}</div>
      ) : docs.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center gap-3 rounded-xl border px-4 py-3">
              <FileText className="h-4 w-4 text-brand" />
              <span className="flex-1 text-sm font-medium text-foreground">{docLabels[d.doc_type]}</span>
              <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold capitalize', d.status === 'approved' ? 'bg-emerald-500/15 text-emerald-500' : d.status === 'rejected' ? 'bg-destructive/15 text-destructive' : 'bg-muted text-muted-foreground')}>{d.status}</span>
              {d.status === 'pending' && editable && (
                <button type="button" aria-label="Remove document" disabled={busy != null} onClick={() => remove(d)} className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive disabled:opacity-50">
                  {busy === d.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">No documents uploaded yet.</p>
      )}

      {error && <div className="mt-4"><Notice tone="error">{error}</Notice></div>}

      {editable && (
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <select value={docType} onChange={(e) => setDocType(e.target.value as DocType)} className="h-12 flex-1 rounded-xl border bg-background/60 px-4 text-sm text-foreground outline-none focus:border-primary/70">
            {(Object.keys(docLabels) as DocType[]).map((k) => <option key={k} value={k} className="bg-background">{docLabels[k]}</option>)}
          </select>
          <input ref={fileRef} type="file" accept={ALLOWED.join(',')} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f); }} />
          <button type="button" disabled={busy != null} onClick={() => fileRef.current?.click()} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border px-5 text-sm font-bold text-foreground transition hover:bg-muted disabled:opacity-50">
            {busy === 'upload' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Upload file
          </button>
          <button type="button" disabled={busy != null || pending.length === 0} onClick={submit} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:brightness-110 disabled:opacity-50">
            {busy === 'submit' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Submit for review
          </button>
        </div>
      )}
    </section>
  );
}
