import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, MapPin, MapPinned, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { supabase } from '@/lib/supabase';
import { Notice } from '@/features/auth/FormBits';
import { useAuth } from '@/features/auth/AuthProvider';
import { AddressForm } from './AddressForm';
import { ADDRESS_COLUMNS, type Address } from './address-types';

export function AddressBook() {
  const { profile } = useAuth();
  const [items, setItems] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Address | 'new' | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error: err } = await supabase.from('addresses').select(ADDRESS_COLUMNS).order('is_default', { ascending: false }).order('created_at');
    if (err) {
      console.error('addresses load failed', err);
      setError('Could not load your addresses. Please refresh the page.');
    } else {
      setError(null);
      setItems((data ?? []) as unknown as Address[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function makeDefault(id: string) {
    setPending(id);
    const { error: err } = await supabase.rpc('set_default_address', { p_id: id });
    if (err) {
      console.error('set default failed', err);
      setError('Could not change your default address. Please try again.');
    }
    await load();
    setPending(null);
  }

  async function remove(id: string) {
    if (!window.confirm('Remove this address?')) return;
    setPending(id);
    const { error: err } = await supabase.from('addresses').delete().eq('id', id);
    if (err) {
      console.error('delete failed', err);
      setError('Could not remove this address. Please try again.');
    }
    await load();
    setPending(null);
  }

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground">Delivery addresses</h2>
          <p className="mt-1 text-sm text-muted-foreground">Save up to 10 places. Your default address is used at checkout.</p>
        </div>
        {items.length > 0 && items.length < 10 && (
          <button type="button" onClick={() => setEditing('new')} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:brightness-110">
            <Plus className="h-4 w-4" /> Add address
          </button>
        )}
      </div>

      {error && <div className="mt-6"><Notice tone="error">{error}</Notice></div>}

      {loading ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {[0, 1].map((i) => <div key={i} className="shimmer h-44 rounded-2xl border" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed px-6 py-14 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary/15 text-brand"><MapPinned className="h-7 w-7" /></span>
          <h3 className="mt-5 text-lg font-bold text-foreground">No addresses yet</h3>
          <p className="mt-2 max-w-sm text-sm leading-[1.5] text-muted-foreground">Add your home or office so checkout takes seconds. We deliver to every ward in Nepal.</p>
          <button type="button" onClick={() => setEditing('new')} className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:brightness-110">
            <Plus className="h-4 w-4" /> Add your first address
          </button>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {items.map((a, i) => (
            <motion.li
              key={a.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className={`relative rounded-2xl border bg-card/50 p-5 transition hover:border-foreground/20 ${a.is_default ? 'border-primary/60' : ''}`}
            >
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-brand" />
                <span className="text-sm font-bold capitalize text-foreground">{a.label}</span>
                {a.is_default && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">Default</span>}
                {pending === a.id && <Loader2 className="ml-auto h-4 w-4 animate-spin text-muted-foreground" />}
              </div>
              <p className="mt-3 font-medium text-foreground">{a.recipient_name} <span className="text-muted-foreground">· {a.phone.replace('+977', '+977 ')}</span></p>
              <p className="mt-1 text-sm leading-[1.5] text-muted-foreground">
                {a.street}{a.landmark ? ` (near ${a.landmark})` : ''}, {a.municipality_name}-{a.ward}, {a.districts?.name}, {a.provinces?.name}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={() => setEditing(a)} className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold text-foreground transition hover:bg-muted"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                {!a.is_default && (
                  <button type="button" disabled={pending != null} onClick={() => makeDefault(a.id)} className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold text-foreground transition hover:bg-muted disabled:opacity-50"><Star className="h-3.5 w-3.5" /> Set default</button>
                )}
                <button type="button" disabled={pending != null} onClick={() => remove(a.id)} className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold text-destructive transition hover:bg-destructive/10 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" /> Remove</button>
              </div>
            </motion.li>
          ))}
        </ul>
      )}

      <Sheet open={editing != null} onOpenChange={(o) => !o && setEditing(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          <SheetHeader className="mb-6 text-left">
            <SheetTitle className="font-display text-2xl tracking-[-0.02em]">{editing === 'new' ? 'New address' : 'Edit address'}</SheetTitle>
            <SheetDescription>Province, district, municipality and ward help riders reach you.</SheetDescription>
          </SheetHeader>
          {editing && (
            <AddressForm
              key={editing === 'new' ? 'new' : editing.id}
              initial={editing === 'new' ? undefined : editing}
              defaultName={profile?.full_name ?? ''}
              onSaved={() => { setEditing(null); load(); }}
            />
          )}
        </SheetContent>
      </Sheet>
    </section>
  );
}
