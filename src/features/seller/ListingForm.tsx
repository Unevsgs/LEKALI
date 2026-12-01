import { useState, type FormEvent } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/AuthProvider';
import { Field, Notice, SubmitButton, TextInput } from '@/features/auth/FormBits';
import { categories, findCategory } from '@/features/catalog/categories';
import type { ProductRow } from '@/features/catalog/product-row';
import { buildAttributes, emptyValues, purchasableTemplates, templateFields, valuesFromAttributes, type FieldValues } from './listing-fields';

const inputClass = 'w-full rounded-xl border bg-background/60 px-4 text-[15px] text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary/70 focus:ring-4 focus:ring-primary/15';
const MAX_IMAGE = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function friendlyError(message: string) {
  if (message.includes('Seller not verified')) return 'Your store must be verified before you can list items.';
  if (message.includes('Invalid original price')) return 'The original price must be higher than the selling price.';
  if (message.includes('Invalid price')) return 'Enter a price between Rs. 1 and Rs. 10,00,00,000.';
  if (message.includes('Invalid title')) return 'The title should be 4 to 120 characters.';
  if (message.includes('Invalid location')) return 'Enter where the item is located.';
  return 'We could not save this listing. Please try again.';
}

export function ListingForm({ listing, onSaved }: { listing?: ProductRow; onSaved: () => void }) {
  const { user } = useAuth();
  const [categorySlug, setCategorySlug] = useState(listing?.category_slug ?? 'ilam-tea');
  const template = findCategory(categorySlug)?.template ?? 'physical';
  const [title, setTitle] = useState(listing?.title ?? '');
  const [price, setPrice] = useState(listing ? String(listing.price) : '');
  const [originalPrice, setOriginalPrice] = useState(listing?.original_price ? String(listing.original_price) : '');
  const [stock, setStock] = useState(listing?.stock != null ? String(listing.stock) : '');
  const [location, setLocation] = useState(listing?.location ?? '');
  const [description, setDescription] = useState(listing?.description ?? '');
  const [image, setImage] = useState(listing?.image ?? '');
  const [uploading, setUploading] = useState(false);
  const [values, setValues] = useState<FieldValues>(() => (listing ? valuesFromAttributes(listing.template, listing.attributes ?? {}) : emptyValues(template)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sellsOnline = purchasableTemplates.includes(template);

  function changeCategory(slug: string) {
    const next = findCategory(slug)?.template ?? 'physical';
    if (next !== template) setValues(emptyValues(next));
    setCategorySlug(slug);
  }

  async function uploadImage(file: File) {
    if (!user) return;
    if (!IMAGE_TYPES.includes(file.type)) return setError('Use a JPG, PNG or WebP photo.');
    if (file.size > MAX_IMAGE) return setError('Photos must be 5 MB or smaller.');
    setError(null);
    setUploading(true);
    const ext = file.type.split('/')[1];
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from('listing-images').upload(path, file, { contentType: file.type, upsert: false });
    setUploading(false);
    if (upErr) {
      console.error('listing image upload failed', upErr);
      return setError('Photo upload failed. Please try again.');
    }
    setImage(supabase.storage.from('listing-images').getPublicUrl(path).data.publicUrl);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const priceNum = Number(price);
    const originalNum = originalPrice ? Number(originalPrice) : null;
    const stockNum = sellsOnline && stock !== '' ? Number(stock) : null;
    if (!Number.isInteger(priceNum) || priceNum < 1) return setError('Enter a valid price in whole rupees.');
    if (originalNum != null && (!Number.isInteger(originalNum) || originalNum <= priceNum)) return setError('The original price must be higher than the selling price.');
    if (stockNum != null && (!Number.isInteger(stockNum) || stockNum < 0)) return setError('Stock must be a whole number.');
    if (template === 'physical' && stockNum == null) return setError('Enter how many you have in stock.');
    if (!image) return setError('Add a photo of your item.');
    const built = buildAttributes(template, values);
    if ('error' in built) return setError(built.error);

    setSaving(true);
    const { error: rpcErr } = await supabase.rpc('seller_save_listing', {
      p_id: listing?.id ?? null,
      p_category_slug: categorySlug,
      p_template: template,
      p_title: title.trim(),
      p_price: priceNum,
      p_original_price: originalNum,
      p_stock: stockNum,
      p_location: location.trim(),
      p_description: description.trim(),
      p_image: image,
      p_attributes: built.attributes,
    });
    setSaving(false);
    if (rpcErr) {
      console.error('save listing failed', rpcErr);
      return setError(friendlyError(rpcErr.message ?? ''));
    }
    toast.success(listing ? 'Listing updated' : 'Listing published', { description: listing ? undefined : 'Buyers can find it now.' });
    onSaved();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <Field label="Category" hint={`Form adapts to this category · ${templateFields[template].length} extra details`}>
        <select value={categorySlug} onChange={(e) => changeCategory(e.target.value)} className={cn(inputClass, 'h-12')}>
          {categories.map((c) => <option key={c.slug} value={c.slug} className="bg-background">{c.name}</option>)}
        </select>
      </Field>

      <div>
        <span className="mb-2 block text-sm font-medium text-foreground">Photo</span>
        <label className={cn('relative flex aspect-[16/9] cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed bg-muted/40 transition hover:border-primary/60', uploading && 'pointer-events-none opacity-70')}>
          {image ? <img src={image} alt="Listing photo" className="h-full w-full object-cover" /> : (
            <span className="flex flex-col items-center gap-2 text-sm text-muted-foreground"><ImagePlus className="h-7 w-7 text-brand" /> Add a clear photo (JPG, PNG, WebP, up to 5 MB)</span>
          )}
          {uploading && <span className="absolute inset-0 grid place-items-center bg-background/60"><Loader2 className="h-6 w-6 animate-spin text-brand" /></span>}
          {image && !uploading && <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">Change photo</span>}
          <input type="file" accept={IMAGE_TYPES.join(',')} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) uploadImage(f); }} />
        </label>
      </div>

      <Field label="Title"><TextInput value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="Ilam First Flush Orthodox Tea" required /></Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Price (Rs.)"><TextInput type="number" inputMode="numeric" min={1} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="850" required /></Field>
        <Field label="Original price (optional)" hint="Shows a discount badge."><TextInput type="number" inputMode="numeric" min={1} value={originalPrice} onChange={(e) => setOriginalPrice(e.target.value)} placeholder="1100" /></Field>
        {sellsOnline && (
          <Field label={template === 'physical' ? 'Stock' : 'Stock (optional)'} hint={template === 'physical' ? undefined : 'Leave blank for unlimited.'}>
            <TextInput type="number" inputMode="numeric" min={0} value={stock} onChange={(e) => setStock(e.target.value)} placeholder="25" />
          </Field>
        )}
        <Field label="Location"><TextInput value={location} onChange={(e) => setLocation(e.target.value)} maxLength={80} placeholder="Ilam" required /></Field>
      </div>

      <fieldset className="rounded-2xl border bg-card/40 p-4 sm:p-5">
        <legend className="px-2 text-xs font-bold uppercase tracking-[0.2em] text-brand">{findCategory(categorySlug)?.name} details</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {templateFields[template].map((f) => f.kind === 'toggle' ? (
            <label key={f.key} className="flex h-12 items-center gap-3 self-end rounded-xl border px-4 text-sm text-foreground sm:col-span-2">
              <input type="checkbox" checked={values[f.key] === true} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.checked }))} className="h-4 w-4 accent-[hsl(var(--primary))]" />
              {f.label}
            </label>
          ) : f.kind === 'select' ? (
            <Field key={f.key} label={f.label}>
              <select value={String(values[f.key])} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} className={cn(inputClass, 'h-12 capitalize')}>
                {f.options!.map((o) => <option key={o} value={o} className="bg-background">{o}</option>)}
              </select>
            </Field>
          ) : (
            <Field key={f.key} label={f.required ? f.label : `${f.label} (optional)`} hint={f.hint}>
              <TextInput type={f.kind === 'number' ? 'number' : 'text'} min={f.min} max={f.max} value={String(values[f.key] ?? '')} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))} placeholder={f.placeholder} />
            </Field>
          ))}
        </div>
      </fieldset>

      <Field label="Description (optional)">
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} rows={4} placeholder="What makes it special, what is included, delivery notes..." className={cn(inputClass, 'py-3 leading-[1.5]')} />
      </Field>

      {error && <Notice tone="error">{error}</Notice>}
      <SubmitButton loading={saving} disabled={uploading}>{listing ? 'Save changes' : 'Publish listing'}</SubmitButton>
    </form>
  );
}
