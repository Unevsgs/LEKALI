import { useState, type FormEvent } from 'react';
import { Building2, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { Field, Notice, SubmitButton, TextInput } from '@/features/auth/FormBits';
import { slugify } from './seller-types';

export function StoreSetupForm({ onCreated }: { onCreated: () => void }) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [type, setType] = useState<'individual' | 'business'>('individual');
  const [pan, setPan] = useState('');
  const [address, setAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finalSlug = slugTouched ? slug : slugify(name);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setError('Store name must be at least 2 characters.');
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(finalSlug)) return setError('Store link can use only lowercase letters, numbers and dashes.');
    if (pan && !/^\d{9}$/.test(pan)) return setError('PAN/VAT number must be exactly 9 digits.');
    if (type === 'business' && !pan) return setError('Businesses need a PAN or VAT number.');
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.from('seller_profiles').insert({
      store_name: name.trim().slice(0, 80),
      store_slug: finalSlug,
      seller_type: type,
      pan_vat_number: pan || null,
      business_address: address.trim().slice(0, 300) || null,
    });
    setBusy(false);
    if (err) {
      console.error('store create failed', err);
      setError(err.code === '23505' ? 'That store link is already taken. Try another.' : 'Could not create your store. Please try again.');
      return;
    }
    onCreated();
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        {([['individual', 'Individual', User, 'Sell personal or home-made items'], ['business', 'Business', Building2, 'Registered shop or company']] as const).map(([id, label, Icon, hint]) => (
          <button key={id} type="button" onClick={() => setType(id)} aria-pressed={type === id} className={cn('rounded-2xl border p-4 text-left transition', type === id ? 'border-primary bg-primary/5' : 'hover:border-foreground/20')}>
            <Icon className={cn('h-5 w-5', type === id ? 'text-brand' : 'text-muted-foreground')} />
            <p className="mt-2 font-bold text-foreground">{label}</p>
            <p className="text-xs text-muted-foreground">{hint}</p>
          </button>
        ))}
      </div>
      <Field label="Store name">
        <TextInput value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Ilam Organic Tea House" />
      </Field>
      <Field label="Store link" hint={`lekali.com/store/${finalSlug || 'your-store'}`}>
        <TextInput value={finalSlug} onChange={(e) => { setSlugTouched(true); setSlug(slugify(e.target.value)); }} maxLength={60} placeholder="ilam-organic" />
      </Field>
      <Field label={type === 'business' ? 'PAN / VAT number' : 'PAN number (optional)'}>
        <TextInput inputMode="numeric" value={pan} onChange={(e) => setPan(e.target.value.replace(/\D/g, '').slice(0, 9))} placeholder="9 digits" />
      </Field>
      <Field label="Business address (optional)">
        <TextInput value={address} onChange={(e) => setAddress(e.target.value)} maxLength={300} placeholder="Fikkal, Ilam" />
      </Field>
      {error && <Notice tone="error">{error}</Notice>}
      <SubmitButton loading={busy}>Create my store</SubmitButton>
    </form>
  );
}
