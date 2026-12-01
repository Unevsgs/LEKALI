import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, MessageSquareText, Smartphone } from 'lucide-react';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { supabase } from '@/lib/supabase';
import { classifyAuthError, describeAuthError } from './auth-errors';
import { Field, Notice, SubmitButton } from './FormBits';
import { NEPALI_MOBILE, toE164 } from './types';

const RESEND_SECONDS = 60;
const RATE_LIMIT_COOLDOWN = 600;

function useCountdown() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (seconds <= 0) return;
    const id = window.setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [seconds]);
  return [seconds, setSeconds] as const;
}

function formatClock(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function PhoneOtpForm() {
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rateLimited, setRateLimited] = useState(false);
  const [cooldown, setCooldown] = useCountdown();

  const phoneValid = NEPALI_MOBILE.test(phone);
  const phoneError = phone.length >= 2 && !/^(98|97)/.test(phone) ? 'Nepali mobile numbers start with 98 or 97.' : undefined;

  async function sendCode() {
    setBusy(true);
    setError(null);
    setRateLimited(false);
    const { error: err } = await supabase.auth.signInWithOtp({ phone: toE164(phone) });
    setBusy(false);
    if (err) {
      const limited = classifyAuthError(err) === 'rate_limited';
      setRateLimited(limited);
      if (limited) setCooldown(RATE_LIMIT_COOLDOWN);
      setError(describeAuthError(err));
      return false;
    }
    setCooldown(RESEND_SECONDS);
    return true;
  }

  async function onSubmitPhone(e: FormEvent) {
    e.preventDefault();
    if (!phoneValid || busy) return;
    if (await sendCode()) {
      setCode('');
      setStep('code');
    }
  }

  async function verify(token: string) {
    if (token.length !== 6 || busy) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.verifyOtp({ phone: toE164(phone), token, type: 'sms' });
    setBusy(false);
    if (err) {
      setError(describeAuthError(err));
      setCode('');
    }
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {step === 'phone' ? (
        <motion.form key="phone" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} onSubmit={onSubmitPhone} className="space-y-5">
          <Field label="Mobile number" hint="We will text you a 6-digit code. Standard SMS rates may apply." error={phoneError}>
            <div className="flex h-12 items-center overflow-hidden rounded-xl border bg-background/60 transition focus-within:border-primary/70 focus-within:ring-4 focus-within:ring-primary/15">
              <span className="flex h-full items-center gap-2 border-r bg-muted/50 px-3 text-[15px] font-medium text-foreground">
                <Smartphone className="h-4 w-4 text-brand" /> +977
              </span>
              <input
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="98XXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="h-full flex-1 bg-transparent px-3 text-[15px] tracking-wide text-foreground outline-none placeholder:text-muted-foreground"
                aria-label="Mobile number without country code"
              />
            </div>
          </Field>
          {error && <Notice tone={rateLimited ? 'warning' : 'error'}>{error}{rateLimited && cooldown > 0 && ` You can try again in ${formatClock(cooldown)}.`}</Notice>}
          <SubmitButton loading={busy} disabled={!phoneValid || (rateLimited && cooldown > 0)}>Send code</SubmitButton>
        </motion.form>
      ) : (
        <motion.div key="code" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} className="space-y-6">
          <button type="button" onClick={() => { setStep('phone'); setError(null); }} className="flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Change number
          </button>
          <div className="flex items-start gap-3 rounded-2xl border bg-muted/30 p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-brand">
              <MessageSquareText className="h-5 w-5" />
            </span>
            <p className="text-sm leading-[1.5] text-muted-foreground">
              Enter the 6-digit code we sent to <span className="font-bold text-foreground">+977 {phone.slice(0, 3)}-{phone.slice(3, 6)}-{phone.slice(6)}</span>. It expires in 5 minutes.
            </p>
          </div>

          <InputOTP
            maxLength={6}
            value={code}
            onChange={setCode}
            onComplete={verify}
            disabled={busy}
            autoFocus
            inputMode="numeric"
            pattern="^[0-9]*$"
            containerClassName="justify-between"
            aria-label="Verification code"
          >
            <InputOTPGroup className="w-full justify-between gap-2 sm:gap-3">
              {Array.from({ length: 6 }, (_, i) => (
                <InputOTPSlot
                  key={i}
                  index={i}
                  className="h-14 w-full max-w-[60px] rounded-xl border bg-background/60 font-display text-2xl font-bold text-foreground first:rounded-xl first:border last:rounded-xl data-[active=true]:border-primary"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>

          {error && <Notice tone={rateLimited ? 'warning' : 'error'}>{error}</Notice>}

          <form onSubmit={(e) => { e.preventDefault(); verify(code); }}>
            <SubmitButton loading={busy} disabled={code.length !== 6}>Verify and continue</SubmitButton>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            Didn't get it?{' '}
            {cooldown > 0 ? (
              <span>Resend in <span className="font-bold tabular-nums text-foreground">{formatClock(cooldown)}</span></span>
            ) : (
              <button type="button" onClick={sendCode} disabled={busy} className="font-bold text-brand hover:underline disabled:opacity-60">Resend code</button>
            )}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
