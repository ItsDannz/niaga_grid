import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { Map as LeafletMap, Marker as LeafletMarker } from 'leaflet';
import { Button } from '@/components/ui/button';

export interface CheckoutMapResult {
  address: string;
  city: string;
  postalCode: string;
  latitude: number;
  longitude: number;
}

interface CheckoutMapProps {
  onSelect: (result: CheckoutMapResult) => void;
  disabled?: boolean;
}

interface PlaceResult extends CheckoutMapResult {
  id: string;
  label: string;
}

const GEOAPIFY_API_KEY = (process.env.NEXT_PUBLIC_GEOAPIFY_API_KEY ?? '').trim();
const GEOAPIFY_AUTOCOMPLETE = 'https://api.geoapify.com/v1/geocode/autocomplete';
const GEOAPIFY_REVERSE = 'https://api.geoapify.com/v1/geocode/reverse';
const NOMINATIM_SEARCH = 'https://nominatim.openstreetmap.org/search';
const NOMINATIM_REVERSE = 'https://nominatim.openstreetmap.org/reverse';
const DEFAULT_CENTER: [number, number] = [-2.5489, 118.0149];

interface NominatimSearchItem {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  address?: Record<string, string | undefined>;
}

interface NominatimReverseResponse {
  display_name?: string;
  address?: Record<string, string | undefined>;
}

interface GeoapifyProperties {
  formatted?: string;
  name?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  town?: string;
  county?: string;
  state?: string;
  postcode?: string;
  place_id?: string;
}

interface GeoapifyFeature {
  properties?: GeoapifyProperties;
  geometry?: { coordinates?: [number, number] };
}

interface GeoapifyResponse {
  features?: GeoapifyFeature[];
}

function pickCity(address: Record<string, string | undefined> | undefined): string {
  if (!address) return '';
  return (
    address.city ||
    address.town ||
    address.county ||
    address.municipality ||
    address.city_district ||
    address.state_district ||
    address.village ||
    address.state ||
    ''
  );
}

function formatStreetAddress(
  address: Record<string, string | undefined> | undefined,
  fallback: string,
): string {
  if (!address?.road) return fallback;
  const street = `${address.road}${address.house_number ? ` No. ${address.house_number}` : ''}`;
  const area = address.suburb || address.village || address.neighbourhood || address.city_district;
  const city = address.city || address.town || address.county || address.municipality;
  return [street, area, city, address.state, address.postcode].filter(Boolean).join(', ');
}

function geoapifyAddress(props: GeoapifyProperties): string {
  if (props.formatted) return props.formatted;
  return [props.address_line1, props.address_line2].filter(Boolean).join(', ') || props.name || '';
}

function geoapifyCity(props: GeoapifyProperties): string {
  return props.city || props.town || props.county || props.state || '';
}

function mapGeoapifyFeature(feature: GeoapifyFeature, index: number): PlaceResult | null {
  const props = feature.properties;
  const coordinates = feature.geometry?.coordinates;
  if (!props || !coordinates) return null;
  const longitude = Number(coordinates[0]);
  const latitude = Number(coordinates[1]);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  const address = geoapifyAddress(props).slice(0, 500);
  if (!address) return null;
  return {
    id: props.place_id ? String(props.place_id) : `geo-${latitude}-${longitude}-${index}`,
    label: address,
    address,
    city: geoapifyCity(props).slice(0, 100),
    postalCode: (props.postcode ?? '').slice(0, 20),
    latitude,
    longitude,
  };
}

async function searchGeoapify(term: string): Promise<PlaceResult[]> {
  const params = new URLSearchParams({
    text: term,
    filter: 'countrycode:id',
    lang: 'id',
    limit: '8',
    apiKey: GEOAPIFY_API_KEY,
  });
  const res = await fetch(`${GEOAPIFY_AUTOCOMPLETE}?${params.toString()}`);
  if (!res.ok) throw new Error('geoapify autocomplete failed');
  const data = (await res.json()) as GeoapifyResponse;
  return (data.features ?? [])
    .map((feature, index) => mapGeoapifyFeature(feature, index))
    .filter((item): item is PlaceResult => item !== null);
}

async function searchNominatim(term: string): Promise<PlaceResult[]> {
  const params = new URLSearchParams({
    format: 'jsonv2',
    q: term,
    addressdetails: '1',
    limit: '8',
    countrycodes: 'id',
    viewbox: '94.97,-11.07,141.05,6.08',
    bounded: '1',
    'accept-language': 'id',
  });
  const res = await fetch(`${NOMINATIM_SEARCH}?${params.toString()}`);
  if (!res.ok) throw new Error('nominatim search failed');
  const data = (await res.json()) as NominatimSearchItem[];
  return (Array.isArray(data) ? data : []).map((item) => ({
    id: String(item.place_id),
    label: item.display_name,
    address: formatStreetAddress(item.address, item.display_name).slice(0, 500),
    city: pickCity(item.address).slice(0, 100),
    postalCode: (item.address?.postcode ?? '').slice(0, 20),
    latitude: Number(item.lat),
    longitude: Number(item.lon),
  }));
}

async function searchPlaces(term: string): Promise<PlaceResult[]> {
  if (GEOAPIFY_API_KEY) {
    try {
      const results = await searchGeoapify(term);
      if (results.length > 0) return results;
    } catch {

    }
  }
  return searchNominatim(term);
}

async function reverseGeoapify(lat: number, lng: number): Promise<CheckoutMapResult | null> {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    lang: 'id',
    apiKey: GEOAPIFY_API_KEY,
  });
  const res = await fetch(`${GEOAPIFY_REVERSE}?${params.toString()}`);
  if (!res.ok) throw new Error('geoapify reverse failed');
  const data = (await res.json()) as GeoapifyResponse;
  const feature = data.features?.[0];
  const props = feature?.properties;
  if (!props) return null;
  const address = geoapifyAddress(props).slice(0, 500);
  if (!address) return null;
  return {
    address,
    city: geoapifyCity(props).slice(0, 100),
    postalCode: (props.postcode ?? '').slice(0, 20),
    latitude: lat,
    longitude: lng,
  };
}

async function reverseNominatim(lat: number, lng: number): Promise<CheckoutMapResult | null> {
  const params = new URLSearchParams({
    format: 'jsonv2',
    lat: String(lat),
    lon: String(lng),
    zoom: '18',
    addressdetails: '1',
    'accept-language': 'id',
  });
  const res = await fetch(`${NOMINATIM_REVERSE}?${params.toString()}`);
  if (!res.ok) throw new Error('nominatim reverse failed');
  const data = (await res.json()) as NominatimReverseResponse;
  if (!data.display_name) return null;
  return {
    address: formatStreetAddress(data.address, data.display_name).slice(0, 500),
    city: pickCity(data.address).slice(0, 100),
    postalCode: (data.address?.postcode ?? '').slice(0, 20),
    latitude: lat,
    longitude: lng,
  };
}

async function reversePlace(lat: number, lng: number): Promise<CheckoutMapResult | null> {
  if (GEOAPIFY_API_KEY) {
    try {
      const result = await reverseGeoapify(lat, lng);
      if (result) return result;
    } catch {

    }
  }
  return reverseNominatim(lat, lng);
}

export function CheckoutMap({ onSelect, disabled = false }: CheckoutMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<LeafletMarker | null>(null);
  const placeMarkerRef = useRef<((lat: number, lng: number, fillForm: boolean) => void) | null>(null);
  const onSelectRef = useRef(onSelect);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!containerRef.current || mapRef.current) return;
      const L = (await import('leaflet')).default;
      if (cancelled || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center: DEFAULT_CENTER,
        zoom: 5,
        scrollWheelZoom: false,
      });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      const pinIcon = L.divIcon({
        className: '',
        html: '<div style="width:22px;height:22px;border-radius:50% 50% 50% 0;background:#151311;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3)"></div>',
        iconSize: [22, 22],
        iconAnchor: [11, 22],
      });

      async function reverseGeocode(lat: number, lng: number) {
        try {
          const result = await reversePlace(lat, lng);
          if (!result) {
            setMessage('Alamat tidak ditemukan dari titik tersebut. Silakan isi alamat manual.');
            return;
          }
          onSelectRef.current(result);
          setMessage('Alamat, kota, dan kode pos diperbarui dari titik peta. Periksa kembali sebelum membuat pesanan.');
        } catch {
          setMessage('Gagal mengambil alamat dari titik peta. Periksa koneksi lalu coba lagi.');
        }
      }

      function placeMarker(lat: number, lng: number, fillForm: boolean) {
        const marker =
          markerRef.current ??
          L.marker([lat, lng], { draggable: true, icon: pinIcon })
            .on('dragend', () => {
              const point = marker.getLatLng();
              void reverseGeocode(point.lat, point.lng);
            })
            .addTo(map);
        markerRef.current = marker;
        marker.setLatLng([lat, lng]);
        map.setView([lat, lng], Math.max(map.getZoom(), 15), { animate: true });
        if (fillForm) void reverseGeocode(lat, lng);
      }

      map.on('click', (event) => {
        placeMarker(event.latlng.lat, event.latlng.lng, true);
      });

      mapRef.current = map;
      placeMarkerRef.current = placeMarker;
    }

    void init();

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
      placeMarkerRef.current = null;
    };
  }, []);

  async function handleSearch() {
    const term = query.trim();
    if (!term) {
      setResults([]);
      setMessage('Ketik alamat atau nama tempat yang ingin dicari.');
      return;
    }
    setSearching(true);
    setMessage(null);
    try {
      let data = await searchPlaces(term);
      let simplified = '';
      if (!data.length) {

        simplified = term
          .replace(/\b(blok|no\.?|nomor|rt|rw)\s*[\w./-]+/gi, ' ')
          .replace(/[,]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (simplified && simplified.toLowerCase() !== term.toLowerCase()) {
          await new Promise((resolve) => setTimeout(resolve, GEOAPIFY_API_KEY ? 300 : 1100));
          data = await searchPlaces(simplified);
        }
      }
      setResults(data);
      if (!data.length) {
        setMessage('Lokasi tidak ditemukan. Coba nama jalan dan kelurahan saja, atau klik langsung pada peta.');
      } else if (simplified && simplified.toLowerCase() !== term.toLowerCase()) {
        setMessage(
          `Hasil dicari dengan "${simplified}". Tambahkan nomor rumah/blok secara manual bila belum tercantum.`,
        );
      }
    } catch {
      setMessage('Pencarian alamat gagal. Periksa koneksi lalu coba lagi.');
    } finally {
      setSearching(false);
    }
  }

  function selectResult(item: PlaceResult) {
    setResults([]);
    setQuery(item.label);

    placeMarkerRef.current?.(item.latitude, item.longitude, false);
    mapRef.current?.setView([item.latitude, item.longitude], 17);
    onSelectRef.current({
      address: item.address,
      city: item.city,
      postalCode: item.postalCode,
      latitude: item.latitude,
      longitude: item.longitude,
    });
    setMessage('Lokasi dipilih dari hasil pencarian. Geser pin peta bila titiknya belum tepat.');
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setMessage('Browser ini tidak mendukung fitur lokasi.');
      return;
    }
    setLocating(true);
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const { latitude, longitude, accuracy } = position.coords;
        const roundedAccuracy = Math.round(accuracy);

        if (roundedAccuracy > 500) {
          placeMarkerRef.current?.(latitude, longitude, false);
          const label =
            roundedAccuracy >= 1000
              ? `±${(roundedAccuracy / 1000).toFixed(1)} km`
              : `±${roundedAccuracy} m`;
          setMessage(
            `Lokasi perangkat hanya perkiraan (akurasi ${label}). Alamat tidak diisi otomatis — geser pin, klik peta, atau cari alamat secara manual.`,
          );
        } else {
          placeMarkerRef.current?.(latitude, longitude, true);
          setMessage(`Lokasi ditemukan (akurasi ±${roundedAccuracy} m). Periksa kembali alamat sebelum membuat pesanan.`);
        }
      },
      (error) => {
        setLocating(false);
        setMessage(
          error.code === error.PERMISSION_DENIED
            ? 'Izin lokasi ditolak. Pilih lokasi lewat pencarian atau klik peta.'
            : 'Lokasi saat ini gagal diambil. Coba lagi atau pilih manual di peta.',
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }

  return (
    <section aria-labelledby="checkout-map-label" className="space-y-3 rounded-card border border-line bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="checkout-map-label" className="font-display text-base font-semibold tracking-tight text-ink">
            Pilih Lokasi di Peta
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-ink-soft sm:text-sm">
            Cari alamat atau klik langsung peta; alamat, kota, dan kode pos terisi otomatis. Opsional — Anda tetap bisa
            mengetik manual.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          loading={locating}
          loadingLabel="Mencari lokasi..."
          disabled={disabled}
          onClick={useCurrentLocation}
        >
          Gunakan Lokasi Saya
        </Button>
      </div>

      <div role="search" className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="checkout-map-query" className="sr-only">
          Cari alamat di peta
        </label>
        <input
          id="checkout-map-query"
          type="search"
          value={query}
          disabled={disabled || searching}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              void handleSearch();
            }
          }}
          placeholder="Cari jalan, tempat, atau kota..."
          className="h-10 w-full rounded-control border border-field bg-canvas px-4 font-body text-sm text-ink placeholder:text-ink-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
        />
        <Button
          type="button"
          variant="secondary"
          loading={searching}
          loadingLabel="Mencari..."
          disabled={disabled}
          onClick={() => void handleSearch()}
        >
          Cari Alamat
        </Button>
      </div>

      {results.length > 0 ? (
        <ul className="divide-y divide-line rounded-card border border-line bg-canvas" role="list">
          {results.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => selectResult(item)}
                className="block w-full px-3 py-2 text-left text-xs leading-relaxed text-ink-soft motion-safe:transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset sm:text-sm"
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {message ? (
        <p role="status" className="text-xs font-medium text-ink-soft">
          {message}
        </p>
      ) : null}

      <div
        ref={containerRef}
        aria-label="Peta interaktif untuk memilih lokasi pengiriman"
        className="relative z-0 h-64 w-full overflow-hidden rounded-card border border-line bg-subtle sm:h-80"
      />
      <p className="text-[11px] text-ink-muted">
        {GEOAPIFY_API_KEY ? (
          <>
            Pencarian &amp; reverse geocoding oleh{' '}
            <a
              href="https://www.geoapify.com/"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2"
            >
              Geoapify
            </a>
            ; peta &copy; OpenStreetMap contributors.
          </>
        ) : (
          'Peta dan pencarian alamat oleh OpenStreetMap contributors / Nominatim.'
        )}
      </p>
    </section>
  );
}
