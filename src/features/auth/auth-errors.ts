import type { AuthError } from '@supabase/supabase-js';

export type AuthErrorKind = 'rate_limited' | 'invalid_credentials' | 'invalid_code' | 'phone_unavailable' | 'signup_failed' | 'weak_password' | 'provider_disabled' | 'generic';

export function classifyAuthError(error: AuthError | Error): AuthErrorKind {
  const status = 'status' in error ? error.status : undefined;
  const code = 'code' in error ? String(error.code ?? '') : '';
  const msg = error.message.toLowerCase();

  if (status === 429 || code.includes('rate_limit') || code === 'over_sms_send_rate_limit' || msg.includes('too many')) return 'rate_limited';
  if (code === 'invalid_credentials' || msg.includes('invalid login')) return 'invalid_credentials';
  if (code === 'otp_expired' || msg.includes('token has expired') || msg.includes('invalid otp')) return 'invalid_code';
  if (code === 'sms_send_failed' || code === 'phone_provider_disabled' || msg.includes('phone provider') || msg.includes('sms')) return 'phone_unavailable';
  if ((code === 'validation_failed' && msg.includes('provider')) || msg.includes('provider is not enabled') || msg.includes('unsupported provider')) return 'provider_disabled';
  if (code === 'weak_password' || msg.includes('password should')) return 'weak_password';
  if (code === 'user_already_exists' || code === 'email_exists' || msg.includes('already registered')) return 'signup_failed';
  return 'generic';
}

export const authErrorText: Record<AuthErrorKind, string> = {
  rate_limited: 'Too many attempts. Please wait a few minutes before trying again.',
  invalid_credentials: 'That email and password do not match. Please try again.',
  invalid_code: 'That code is wrong or has expired. Check the SMS or request a new code.',
  phone_unavailable: 'We could not send an SMS right now. Please try again shortly, or sign in with email.',
  signup_failed: 'We could not create an account with that email. If you already have one, sign in instead.',
  weak_password: 'Please choose a stronger password (at least 8 characters).',
  provider_disabled: 'Google sign-in is not switched on yet. Please use email for now, or try again later.',
  generic: 'Something went wrong. Please check your connection and try again.',
};

export function describeAuthError(error: AuthError | Error) {
  console.error('auth error', error);
  return authErrorText[classifyAuthError(error)];
}
