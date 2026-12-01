import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';

export interface OrderLocation {
  user_id: string;
  party: 'buyer' | 'seller';
  lat: number;
  lng: number;
  accuracy_m: number | null;
  updated_at: string;
}

export type ShareState = 'off' | 'starting' | 'on' | 'denied' | 'unsupported' | 'error';

const SEND_EVERY_MS = 10_000;

export function useOrderLocations(orderId: string | undefined) {
  const [locations, setLocations] = useState<OrderLocation[]>([]);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    if (!orderId) return;
    const { data, error: err } = await supabase.from('order_locations').select('user_id, party, lat, lng, accuracy_m, updated_at').eq('order_id', orderId);
    if (err) {
      console.error('locations load failed', err);
      return setError(true);
    }
    setError(false);
    setLocations((data ?? []) as OrderLocation[]);
  }, [orderId]);

  useEffect(() => {
    if (!orderId) return;
    load();
    const channel = supabase
      .channel(`order-locations-${orderId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'order_locations', filter: `order_id=eq.${orderId}` }, () => load())
      .subscribe();
    const poll = window.setInterval(load, 20_000);
    return () => {
      window.clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [orderId, load]);

  return { locations, error, reload: load };
}

export function useShareLocation(orderId: string | undefined, onSent: () => void) {
  const [state, setState] = useState<ShareState>('off');
  const watchId = useRef<number | null>(null);
  const lastSent = useRef(0);

  const stopWatch = useCallback(() => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
  }, []);

  useEffect(() => stopWatch, [stopWatch]);

  const start = useCallback(() => {
    if (!orderId) return;
    if (!('geolocation' in navigator)) return setState('unsupported');
    setState('starting');
    lastSent.current = 0;
    watchId.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const now = Date.now();
        if (now - lastSent.current < SEND_EVERY_MS) return;
        lastSent.current = now;
        const { error } = await supabase.rpc('share_order_location', {
          p_order_id: orderId,
          p_lat: pos.coords.latitude,
          p_lng: pos.coords.longitude,
          p_accuracy: Math.round(pos.coords.accuracy),
        });
        if (error) {
          console.error('share location failed', error);
          stopWatch();
          return setState('error');
        }
        setState('on');
        onSent();
      },
      (err) => {
        console.error('geolocation failed', err);
        stopWatch();
        setState(err.code === err.PERMISSION_DENIED ? 'denied' : 'error');
      },
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 20_000 },
    );
  }, [orderId, onSent, stopWatch]);

  const stop = useCallback(async () => {
    stopWatch();
    setState('off');
    if (!orderId) return;
    const { error } = await supabase.rpc('stop_order_location', { p_order_id: orderId });
    if (error) console.error('stop location failed', error);
    onSent();
  }, [orderId, onSent, stopWatch]);

  return { state, start, stop };
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}
