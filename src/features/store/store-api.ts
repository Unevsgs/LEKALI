import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export interface PublicStore {
  seller_id: string;
  store_name: string;
  store_slug: string;
  seller_type: 'individual' | 'business';
  bio: string | null;
  facebook_url: string | null;
  facebook_verified: boolean;
  kyc_verified: boolean;
  pan_registered: boolean;
  phone_verified: boolean;
  vacation_mode: boolean;
  member_since: string;
  live_listings: number;
  completed_orders: number;
  rating: number | null;
}

export type StoreState = { status: 'loading' } | { status: 'error' } | { status: 'missing' } | { status: 'ready'; store: PublicStore };

export const FACEBOOK_URL = /^https:\/\/(www\.|m\.|web\.)?facebook\.com\/[A-Za-z0-9._/?=&%-]{2,}$/;

function isStore(value: unknown): value is PublicStore {
  return !!value && typeof value === 'object' && typeof (value as PublicStore).store_slug === 'string';
}

export function usePublicStore(key: { slug?: string; sellerId?: string }) {
  const [state, setState] = useState<StoreState>({ status: 'loading' });
  const { slug, sellerId } = key;

  useEffect(() => {
    if (!slug && !sellerId) {
      setState({ status: 'missing' });
      return;
    }
    let live = true;
    setState({ status: 'loading' });
    supabase.rpc('get_public_store', { p_slug: slug ?? null, p_seller: sellerId ?? null }).then(({ data, error }) => {
      if (!live) return;
      if (error) {
        console.error('store load failed', error);
        setState({ status: 'error' });
      } else setState(isStore(data) ? { status: 'ready', store: data } : { status: 'missing' });
    });
    return () => {
      live = false;
    };
  }, [slug, sellerId]);

  return state;
}

export function memberSince(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}
