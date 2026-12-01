import { useState, type FormEvent } from 'react';
import { supabase } from '@/lib/supabase';
import { usePreferences } from '@/lib/preferences';
import { useAuth } from '@/features/auth/AuthProvider';
import { Field, Notice, SubmitButton, TextInput } from '@/features/auth/FormBits';
import { cn } from '@/lib/utils';

export function ProfilePage() {
  const { profile } = useAuth();
  if (!profile) {
    return (
      <div className="space-y-4" role="status" aria-label="Loading profile">
        <div className="shimmer h-8 w-40 rounded-lg" />
        <div className="shimmer h-12 max-w-xl rounded-xl" />
        <div className="shimmer h-12 max-w-xl rounded-xl" />
      </div>
    );
  }
  return <ProfileForm key={profile.id} />;
}

function ProfileForm() {
  const { profile, user, refreshProfile } = useAuth();
  const { lang, toggleLang } = usePreferences();
  const [name, setName] = useState(profile?.full_name ?? '');
  const [preferred, setPreferred] = useState<'en' | 'ne'>(profile?.preferred_lang ?? 'en');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<'saved' | 'error' | null>(null);

  const dirty = name.trim() !== (profile?.full_name ?? '') || preferred !== profile?.preferred_lang;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user || busy || name.trim().length < 2) return;
    setBusy(true);
    setStatus(null);
    const { error } = await supabase.from('profiles').update({ full_name: name.trim(), preferred_lang: preferred }).eq('id', user.id);
    setBusy(false);
    if (error) {
      console.error('profile save failed', error);
      setStatus('error');
      return;
    }
    if (preferred !== lang) toggleLang();
    await refreshProfile();
    setStatus('saved');
  }

  return (
    <section>
      <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground">Profile</h2>
      <p className="mt-1 text-sm text-muted-foreground">How sellers and riders will address you.</p>

      <form onSubmit={onSubmit} className="mt-6 max-w-xl space-y-5">
        <Field label="Full name">
          <TextInput value={name} onChange={(e) => { setName(e.target.value.slice(0, 80)); setStatus(null); }} autoComplete="name" />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Mobile">
            <TextInput value={profile?.phone ? profile.phone.replace('+977', '+977 ') : 'Not added'} disabled readOnly />
          </Field>
          <Field label="Email">
            <TextInput value={user?.email || 'Not added'} disabled readOnly />
          </Field>
        </div>

        <div>
          <span className="mb-2 block text-sm font-medium text-foreground">Preferred language</span>
          <div className="inline-grid grid-cols-2 rounded-xl border bg-muted/40 p-1">
            {(['en', 'ne'] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => { setPreferred(l); setStatus(null); }}
                className={cn('h-10 rounded-lg px-5 text-sm font-bold transition', preferred === l ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
              >
                {l === 'en' ? 'English' : 'नेपाली'}
              </button>
            ))}
          </div>
        </div>

        {status === 'saved' && <Notice tone="success">Your profile has been updated.</Notice>}
        {status === 'error' && <Notice tone="error">Could not save your profile. Please try again.</Notice>}
        <div className="max-w-[200px]">
          <SubmitButton loading={busy} disabled={!dirty || name.trim().length < 2}>Save profile</SubmitButton>
        </div>
      </form>
    </section>
  );
}
