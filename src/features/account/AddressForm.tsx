import { useState, type FormEvent } from 'react';
import { Briefcase, Home, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { Field, Notice, SubmitButton, TextInput } from '@/features/auth/FormBits';
import { NEPALI_MOBILE, fromE164, toE164 } from '@/features/auth/types';
import { useDistricts, useMunicipalities, useProvinces } from './locations';
import type { Address, AddressInput, AddressLabel } from './address-types';

const labels: { id: AddressLabel; text: string; icon: typeof Home }[] = [
  { id: 'home', text: 'Home', icon: Home },
  { id: 'work', text: 'Work', icon: Briefcase },
  { id: 'other', text: 'Other', icon: MapPin },
];

const selectClass =
  'h-12 w-full appearance-none rounded-xl border bg-background/60 px-4 text-[15px] text-foreground outline-none transition focus:border-primary/70 focus:ring-4 focus:ring-primary/15 disabled:opacity-50';

function Select({ value, onChange, disabled, placeholder, children }: { value: string; onChange: (v: string) => void; disabled?: boolean; placeholder: string; children: React.ReactNode }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} className={selectClass}>
      <option value="">{placeholder}</option>
      {children}
    </select>
  );
}

export function AddressForm({ initial, defaultName, onSaved }: { initial?: Address; defaultName: string; onSaved: () => void }) {
  const [label, setLabel] = useState<AddressLabel>(initial?.label ?? 'home');
  const [name, setName] = useState(initial?.recipient_name ?? defaultName);
  const [phone, setPhone] = useState(fromE164(initial?.phone ?? null));
  const [provinceId, setProvinceId] = useState<number | null>(initial?.province_id ?? null);
  const [districtId, setDistrictId] = useState<number | null>(initial?.district_id ?? null);
  const [municipalityId, setMunicipalityId] = useState<number | null>(initial?.municipality_id ?? null);
  const [municipalityName, setMunicipalityName] = useState(initial?.municipality_id ? '' : initial?.municipality_name ?? '');
  const [ward, setWard] = useState(initial?.ward ? String(initial.ward) : '');
  const [street, setStreet] = useState(initial?.street ?? '');
  const [landmark, setLandmark] = useState(initial?.landmark ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const provinces = useProvinces();
  const districts = useDistricts(provinceId);
  const municipalities = useMunicipalities(districtId);
  const typedMunicipality = !municipalities.loading && municipalities.data.length === 0;
  const selectedMuni = municipalities.data.find((m) => m.id === municipalityId);
  const maxWard = selectedMuni?.wards ?? 40;

  const wardNum = Number(ward);
  const valid =
    name.trim().length >= 2 &&
    NEPALI_MOBILE.test(phone) &&
    provinceId != null &&
    districtId != null &&
    (typedMunicipality ? municipalityName.trim().length >= 2 : municipalityId != null) &&
    Number.isInteger(wardNum) && wardNum >= 1 && wardNum <= maxWard &&
    street.trim().length >= 2;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!valid || busy || provinceId == null || districtId == null) return;
    setBusy(true);
    setError(null);
    const payload: AddressInput = {
      label,
      recipient_name: name.trim(),
      phone: toE164(phone),
      province_id: provinceId,
      district_id: districtId,
      municipality_id: typedMunicipality ? null : municipalityId,
      municipality_name: typedMunicipality ? municipalityName.trim() : selectedMuni?.name ?? '',
      ward: wardNum,
      street: street.trim(),
      landmark: landmark.trim() || null,
    };
    const { error: err } = initial
      ? await supabase.from('addresses').update(payload).eq('id', initial.id)
      : await supabase.from('addresses').insert(payload);
    setBusy(false);
    if (err) {
      console.error('address save failed', err);
      setError(err.message.includes('limit') ? 'You can save up to 10 addresses. Remove one to add another.' : 'Could not save this address. Please check the details and try again.');
      return;
    }
    onSaved();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="grid grid-cols-3 gap-2">
        {labels.map(({ id, text, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setLabel(id)}
            aria-pressed={label === id}
            className={cn('flex h-11 items-center justify-center gap-2 rounded-xl border text-sm font-bold transition', label === id ? 'border-primary bg-primary/10 text-brand' : 'text-muted-foreground hover:text-foreground')}
          >
            <Icon className="h-4 w-4" /> {text}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Recipient name">
          <TextInput value={name} onChange={(e) => setName(e.target.value.slice(0, 80))} autoComplete="name" />
        </Field>
        <Field label="Mobile number" error={phone.length >= 2 && !/^(98|97)/.test(phone) ? 'Starts with 98 or 97' : undefined}>
          <TextInput inputMode="numeric" placeholder="98XXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Province">
          <Select value={provinceId?.toString() ?? ''} placeholder={provinces.loading ? 'Loading…' : 'Select province'} onChange={(v) => { setProvinceId(v ? Number(v) : null); setDistrictId(null); setMunicipalityId(null); }}>
            {provinces.data.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        <Field label="District">
          <Select value={districtId?.toString() ?? ''} disabled={provinceId == null} placeholder={districts.loading ? 'Loading…' : 'Select district'} onChange={(v) => { setDistrictId(v ? Number(v) : null); setMunicipalityId(null); }}>
            {districts.data.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
        {typedMunicipality ? (
          <Field label="Municipality / Rural municipality" hint={districtId == null ? undefined : 'Type the name of your municipality.'}>
            <TextInput value={municipalityName} disabled={districtId == null} onChange={(e) => setMunicipalityName(e.target.value.slice(0, 80))} placeholder="e.g. Suryodaya" />
          </Field>
        ) : (
          <Field label="Municipality">
            <Select value={municipalityId?.toString() ?? ''} placeholder={municipalities.loading ? 'Loading…' : 'Select municipality'} onChange={(v) => setMunicipalityId(v ? Number(v) : null)}>
              {municipalities.data.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </Select>
          </Field>
        )}
        <Field label="Ward" error={ward && (wardNum < 1 || wardNum > maxWard) ? `1–${maxWard}` : undefined}>
          <TextInput inputMode="numeric" value={ward} onChange={(e) => setWard(e.target.value.replace(/\D/g, '').slice(0, 2))} placeholder="No." />
        </Field>
      </div>

      <Field label="Street / Tole">
        <TextInput value={street} onChange={(e) => setStreet(e.target.value.slice(0, 120))} placeholder="e.g. Jhamsikhel, House 24" />
      </Field>
      <Field label="Landmark (optional)" hint="Helps riders find you faster.">
        <TextInput value={landmark} onChange={(e) => setLandmark(e.target.value.slice(0, 120))} placeholder="e.g. Opposite Bhat-Bhateni" />
      </Field>

      {(provinces.error || districts.error || municipalities.error) && <Notice tone="error">Could not load locations. Please refresh and try again.</Notice>}
      {error && <Notice tone="error">{error}</Notice>}
      <SubmitButton loading={busy} disabled={!valid}>{initial ? 'Save changes' : 'Save address'}</SubmitButton>
    </form>
  );
}
