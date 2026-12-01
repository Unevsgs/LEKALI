import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Smartphone } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AuthShell } from './AuthShell';
import { EmailForm } from './EmailForm';
import { GoogleButton } from './GoogleButton';
import { PhoneOtpForm } from './PhoneOtpForm';

type Method = 'phone' | 'email';

const methods: { id: Method; label: string; icon: typeof Mail }[] = [
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'phone', label: 'Phone', icon: Smartphone },
];

export function AuthPage({ mode }: { mode: 'signin' | 'signup' }) {
  const [method, setMethod] = useState<Method>('email');
  const signup = mode === 'signup';

  return (
    <AuthShell
      eyebrow={signup ? 'Create account' : 'Welcome back'}
      title={signup ? 'Join Lekali' : 'Sign in to Lekali'}
      subtitle={
        signup
          ? 'Create your account in one tap with Google. Buy safely with Lekali Protect and track every order.'
          : 'One tap with your Google account. Your orders, wishlist and store are waiting.'
      }
    >
      <GoogleButton />

      <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-[0.15em] text-muted-foreground">
        <span className="h-px flex-1 bg-border" /> or use <span className="h-px flex-1 bg-border" />
      </div>

      <div role="tablist" aria-label="Sign-in method" className="relative grid grid-cols-2 rounded-xl border bg-muted/40 p-1">
        {methods.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={method === id}
            onClick={() => setMethod(id)}
            className={cn('relative z-10 flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-bold transition', method === id ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
          >
            {method === id && <motion.span layoutId="auth-tab" className="absolute inset-0 -z-10 rounded-lg bg-primary" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {method === 'phone' ? (
          <>
            <PhoneOtpForm />
            {signup && <p className="mt-4 text-xs leading-[1.5] text-muted-foreground">New numbers get an account automatically after the code is verified.</p>}
          </>
        ) : (
          <EmailForm key={mode} mode={mode} />
        )}
      </div>


      <p className="mt-8 text-center text-sm text-muted-foreground">
        {signup ? 'Already have an account? ' : 'New to Lekali? '}
        <Link to={signup ? '/login' : '/signup'} className="font-bold text-brand hover:underline">
          {signup ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
      <p className="mt-4 text-center text-xs leading-[1.5] text-muted-foreground">
        By continuing you agree to Lekali's Terms of Use and Privacy Policy.
      </p>
    </AuthShell>
  );
}
