import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { describeAuthError } from './auth-errors';
import { Notice } from './FormBits';

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function isEmbedded() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function GoogleButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openedTab, setOpenedTab] = useState(false);
  const embedded = isEmbedded();

  async function onClick() {
    setBusy(true);
    setError(null);
    const { data, error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/account`, skipBrowserRedirect: embedded },
    });
    if (err) {
      setBusy(false);
      setError(describeAuthError(err));
      return;
    }
    if (embedded) {
      setBusy(false);
      if (data?.url && window.open(data.url, '_blank', 'noopener')) setOpenedTab(true);
      else setError('Your browser blocked the Google window. Open Lekali in its own tab and try again.');
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={onClick}
        disabled={busy}
        className="group relative flex h-14 w-full items-center justify-center gap-3 overflow-hidden rounded-2xl bg-white text-[15px] font-bold text-neutral-900 shadow-[0_10px_40px_-12px_rgba(198,255,61,0.45)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_50px_-12px_rgba(198,255,61,0.6)] active:scale-[0.99] disabled:opacity-60"
      >
        <span aria-hidden className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-black/5 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleMark />}
        Continue with Google
      </button>
      {openedTab && <Notice tone="success">Google sign-in opened in a new tab. Finish there and you will land in your account.</Notice>}
      {embedded && !openedTab && !error && (
        <p className="text-center text-xs leading-[1.5] text-muted-foreground">You are viewing a preview. Google sign-in opens in a new tab here, and works directly on the live site.</p>
      )}
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
