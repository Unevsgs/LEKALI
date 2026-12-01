import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { describeAuthError } from './auth-errors';
import { Field, Notice, SubmitButton, TextInput } from './FormBits';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function EmailForm({ mode }: { mode: 'signin' | 'signup' }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const signup = mode === 'signup';
  const valid = EMAIL.test(email) && password.length >= (signup ? 8 : 1) && (!signup || name.trim().length >= 2);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    setInfo(null);

    if (signup) {
      const { data, error: err } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: name.trim() } },
      });
      setBusy(false);
      if (err) return setError(describeAuthError(err));
      if (!data.session) setInfo('Account created. Please check your email to confirm, then sign in.');
      return;
    }

    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (err) setError(describeAuthError(err));
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {signup && (
        <Field label="Full name">
          <TextInput value={name} onChange={(e) => setName(e.target.value.slice(0, 80))} autoComplete="name" placeholder="Sita Sharma" />
        </Field>
      )}
      <Field label="Email">
        <TextInput type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" />
      </Field>
      <Field label="Password" hint={signup ? 'At least 8 characters.' : undefined}>
        <div className="relative">
          <TextInput
            type={show ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={signup ? 'new-password' : 'current-password'}
            placeholder="••••••••"
            className="pr-12"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Hide password' : 'Show password'}
            className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </Field>
      {error && <Notice tone="error">{error}</Notice>}
      {info && <Notice tone="success">{info}</Notice>}
      <SubmitButton loading={busy} disabled={!valid}>{signup ? 'Create account' : 'Sign in'}</SubmitButton>
    </form>
  );
}
