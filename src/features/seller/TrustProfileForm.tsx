import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BadgeCheck, Clock, Facebook } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { Field, Notice, SubmitButton, TextInput } from '@/features/auth/FormBits';
import { FACEBOOK_URL } from '@/features/store/store-api';
import type { SellerProfile } from './seller-types';

export function TrustProfileForm({ seller, onSaved }: { seller: SellerProfile; onSaved: () => void }) {
  const [facebook, setFacebook] = useState(seller.facebook_url ?? '');
  const [bio, setBio] = useState(seller.bio ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const fb = facebook.trim().replace(/\/+$/, '');
    if (fb && !FACEBOOK_URL.test(fb)) return setError('Paste the full link to your Facebook page or profile, starting with https://facebook.com/');
    if (bio.length > 500) return setError('Keep your store bio under 500 characters.');
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.from('seller_profiles').update({ facebook_url: fb || null, bio: bio.trim() || null }).eq('user_id', seller.user_id);
    setBusy(false);
    if (err) {
      console.error('trust profile save failed', err);
      return setError('Could not save your trust profile. Please try again.');
    }
    toast.success('Trust profile saved');
    onSaved();
  }

  const changed = facebook.trim().replace(/\/+$/, '') !== (seller.facebook_url ?? '');

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <form onSubmit={submit} className="space-y-5 rounded-3xl border bg-card/40 p-5 sm:p-6">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground">Trust profile</h2>
          <p className="mt-1 text-sm text-muted-foreground">Buyers see this on your store and on every listing. More proof means more sales.</p>
        </div>
        <Field label="Facebook page or profile" hint="Example: https://facebook.com/ilamorganic">
          <TextInput type="url" inputMode="url" value={facebook} onChange={(e) => setFacebook(e.target.value)} placeholder="https://facebook.com/yourstore" maxLength={200} />
        </Field>
        {seller.facebook_url && !changed && (
          seller.facebook_verified ? (
            <p className="inline-flex items-center gap-2 rounded-full bg-primary/15 px-3 py-1.5 text-xs font-bold text-brand"><BadgeCheck className="h-3.5 w-3.5" /> Verified by Lekali</p>
          ) : (
            <p className="inline-flex items-center gap-2 rounded-full bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-500"><Clock className="h-3.5 w-3.5" /> Waiting for Lekali to confirm</p>
          )
        )}
        {changed && seller.facebook_verified && <Notice tone="warning">Changing your Facebook link removes the verified badge until Lekali checks the new one.</Notice>}
        <Field label="Store bio" hint={`${bio.length}/500 · Tell buyers who you are and where you ship from.`}>
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={500} rows={4} className="w-full rounded-xl border bg-background/60 px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary/60 focus:ring-2 focus:ring-primary/20" placeholder="Family tea garden in Ilam since 1998..." />
        </Field>
        {error && <Notice tone="error">{error}</Notice>}
        <SubmitButton loading={busy}>Save trust profile</SubmitButton>
      </form>

      <aside className="space-y-4">
        <div className="rounded-3xl border bg-card/40 p-6">
          <Facebook className="h-6 w-6 text-[#5B9BFF]" />
          <h3 className="mt-3 font-bold text-foreground">How Facebook verification works</h3>
          <ol className="mt-3 list-decimal space-y-2 pl-4 text-sm leading-[1.5] text-muted-foreground">
            <li>Paste your Facebook page link here and save.</li>
            <li>Add your Lekali store link to your Facebook page's About or a pinned post.</li>
            <li>Our team checks both match and switches on your verified badge.</li>
          </ol>
          <p className="mt-4 break-all rounded-xl bg-muted px-3 py-2 font-mono text-xs text-foreground">{window.location.origin}/store/{seller.store_slug}</p>
        </div>
        <Link to={`/store/${seller.store_slug}`} className="flex items-center justify-between rounded-3xl border bg-card/40 p-5 text-sm font-bold text-foreground transition hover:border-primary/40">
          View your public store <ArrowUpRight className="h-4 w-4" />
        </Link>
      </aside>
    </div>
  );
}
