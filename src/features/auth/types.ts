export type Role = 'buyer' | 'seller' | 'rider' | 'moderator' | 'finance' | 'admin' | 'super_admin';

export const STAFF_ROLES: Role[] = ['moderator', 'finance', 'admin', 'super_admin'];
export const MODERATION_ROLES: Role[] = ['moderator', 'admin', 'super_admin'];
export const FINANCE_ROLES: Role[] = ['finance', 'admin', 'super_admin'];
export const ADMIN_ROLES: Role[] = ['admin', 'super_admin'];

export interface Profile {
  id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  preferred_lang: 'en' | 'ne';
  phone_verified: boolean;
  is_blocked: boolean;
  created_at: string;
}

export const NEPALI_MOBILE = /^(98|97)\d{8}$/;

export function toE164(localNumber: string) {
  return `+977${localNumber}`;
}

export function fromE164(phone: string | null) {
  return phone?.replace(/^\+977/, '') ?? '';
}
