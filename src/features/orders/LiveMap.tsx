import { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation } from 'lucide-react';
import type { OrderLocation } from './useOrderLocations';

interface LatLng { lat: number; lng: number }
interface GMap { fitBounds(bounds: GBounds, padding?: number): void; setCenter(c: LatLng): void; setZoom(z: number): void }
interface GBounds { extend(p: LatLng): void }
interface GMarker { setMap(map: GMap | null): void }
interface GoogleMapsApi {
  maps: {
    Map: new (el: HTMLElement, opts: Record<string, unknown>) => GMap;
    Marker: new (opts: Record<string, unknown>) => GMarker;
    LatLngBounds: new () => GBounds;
    SymbolPath: { CIRCLE: number };
  };
}

const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
const NEPAL: LatLng = { lat: 28.3949, lng: 84.124 };

let loader: Promise<GoogleMapsApi> | null = null;

function loadGoogleMaps(key: string) {
  loader ??= new Promise<GoogleMapsApi>((resolve, reject) => {
    const w = window as unknown as Record<string, unknown>;
    w.__lekaliMapsReady = () => resolve(w.google as GoogleMapsApi);
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&callback=__lekaliMapsReady`;
    script.async = true;
    script.onerror = () => {
      loader = null;
      reject(new Error('maps load failed'));
    };
    document.head.appendChild(script);
  });
  return loader;
}

const DARK_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#141416' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8a8a8f' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0a0a0b' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#26262a' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0d1b2a' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
];

const partyColor = { buyer: '#38BDF8', seller: '#C6FF3D' };

function embedUrl(buyer?: LatLng, seller?: LatLng) {
  const p = (x: LatLng) => `${x.lat.toFixed(6)},${x.lng.toFixed(6)}`;
  if (buyer && seller) return `https://maps.google.com/maps?saddr=${p(seller)}&daddr=${p(buyer)}&output=embed`;
  const one = buyer ?? seller;
  return one ? `https://maps.google.com/maps?q=${p(one)}&z=15&output=embed` : `https://maps.google.com/maps?q=Nepal&z=7&output=embed`;
}

export function directionsUrl(from: LatLng, to: LatLng) {
  return `https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lng}&destination=${to.lat},${to.lng}&travelmode=driving`;
}

export function LiveMap({ locations }: { locations: OrderLocation[] }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<GMap | null>(null);
  const api = useRef<GoogleMapsApi | null>(null);
  const markers = useRef<GMarker[]>([]);
  const [jsFailed, setJsFailed] = useState(false);
  const useJs = !!MAPS_KEY && !jsFailed;

  const buyer = locations.find((l) => l.party === 'buyer');
  const seller = locations.find((l) => l.party === 'seller');

  useEffect(() => {
    if (!useJs || !MAPS_KEY || !el.current) return;
    let live = true;
    loadGoogleMaps(MAPS_KEY)
      .then((g) => {
        if (!live || !el.current) return;
        api.current = g;
        map.current ??= new g.maps.Map(el.current, { center: NEPAL, zoom: 7, styles: DARK_STYLE, disableDefaultUI: true, zoomControl: true, gestureHandling: 'greedy' });
        drawMarkers();
      })
      .catch((err) => {
        console.error('google maps failed', err);
        if (live) setJsFailed(true);
      });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useJs]);

  useEffect(() => {
    drawMarkers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locations]);

  function drawMarkers() {
    const g = api.current;
    const m = map.current;
    if (!g || !m) return;
    markers.current.forEach((mk) => mk.setMap(null));
    markers.current = locations.map(
      (l) =>
        new g.maps.Marker({
          map: m,
          position: { lat: l.lat, lng: l.lng },
          title: l.party === 'buyer' ? 'Buyer' : 'Seller',
          label: { text: l.party === 'buyer' ? 'B' : 'S', color: '#0A0A0B', fontWeight: '700' },
          icon: { path: g.maps.SymbolPath.CIRCLE, scale: 13, fillColor: partyColor[l.party], fillOpacity: 1, strokeColor: '#0A0A0B', strokeWeight: 3 },
        }),
    );
    if (locations.length === 1) {
      m.setCenter({ lat: locations[0].lat, lng: locations[0].lng });
      m.setZoom(15);
    } else if (locations.length > 1) {
      const b = new g.maps.LatLngBounds();
      locations.forEach((l) => b.extend({ lat: l.lat, lng: l.lng }));
      m.fitBounds(b, 64);
    }
  }

  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border bg-muted sm:aspect-[16/9]">
      {useJs ? (
        <div ref={el} className="h-full w-full" />
      ) : (
        <iframe title="Order map" src={embedUrl(buyer, seller)} className="h-full w-full border-0 [filter:invert(0.92)_hue-rotate(180deg)_saturate(0.8)]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      )}
      <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-2">
        {(['seller', 'buyer'] as const).map((p) => {
          const here = p === 'buyer' ? buyer : seller;
          return (
            <span key={p} className="inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
              <span className="relative flex h-2.5 w-2.5">
                {here && <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75" style={{ background: partyColor[p] }} />}
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full" style={{ background: here ? partyColor[p] : '#555' }} />
              </span>
              {p === 'buyer' ? 'Buyer' : 'Seller'} {here ? 'live' : 'not sharing'}
            </span>
          );
        })}
      </div>
      {locations.length === 0 && (
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 rounded-2xl bg-black/75 p-3 text-xs text-white backdrop-blur">
          <MapPin className="h-4 w-4 shrink-0 text-primary" /> Nobody is sharing a live location yet. Tap "Share my live location" below.
        </div>
      )}
      {buyer && seller && (
        <a href={directionsUrl(seller, buyer)} target="_blank" rel="noopener noreferrer" className="absolute bottom-3 right-3 inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-xs font-bold text-primary-foreground shadow-lg transition hover:brightness-110">
          <Navigation className="h-3.5 w-3.5" /> Directions
        </a>
      )}
    </div>
  );
}
