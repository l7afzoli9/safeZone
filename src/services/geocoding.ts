import type { Language } from '../types';

export const GLOBAL_CUSTOM_ZONE_ID = 'z_world_custom';

export interface WorldPlaceResult {
  id: string;
  label: string;
  sublabel: string;
  lat: number;
  lng: number;
}

const searchCache = new Map<string, WorldPlaceResult[]>();
const reverseCache = new Map<string, string>();

interface NominatimSearchRow {
  place_id?: number;
  display_name?: string;
  name?: string;
  lat?: string;
  lon?: string;
  address?: {
    suburb?: string;
    neighbourhood?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
  };
}

function formatShortPlace(row: NominatimSearchRow): { label: string; sublabel: string } {
  const addr = row.address;
  const primary =
    row.name ||
    addr?.neighbourhood ||
    addr?.suburb ||
    addr?.city ||
    addr?.town ||
    addr?.village ||
    (row.display_name ? row.display_name.split(',')[0]?.trim() : '') ||
    '';

  const secondaryParts = [
    addr?.city || addr?.town || addr?.village || addr?.state,
    addr?.country,
  ].filter((part): part is string => Boolean(part && part !== primary));

  const sublabel =
    secondaryParts.length > 0
      ? secondaryParts.join(', ')
      : row.display_name
        ? row.display_name
            .split(',')
            .slice(1, 3)
            .map((s) => s.trim())
            .filter(Boolean)
            .join(', ')
        : '';

  return { label: primary || row.display_name || '', sublabel };
}

export async function searchWorldPlaces(
  query: string,
  language: Language,
  signal?: AbortSignal
): Promise<WorldPlaceResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return [];
  if (typeof fetch !== 'function') return [];

  const cacheKey = `${language}:${trimmed.toLowerCase()}`;
  const cached = searchCache.get(cacheKey);
  if (cached) return cached;

  try {
    const url =
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5` +
      `&accept-language=${encodeURIComponent(language)}` +
      `&q=${encodeURIComponent(trimmed)}`;

    const res = await fetch(url, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as NominatimSearchRow[];
    if (!Array.isArray(rows)) return [];

    const mapped: WorldPlaceResult[] = [];
    for (const row of rows) {
      const lat = Number(row.lat);
      const lng = Number(row.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      const { label, sublabel } = formatShortPlace(row);
      if (!label) continue;
      mapped.push({
        id: `world-${row.place_id ?? `${lat.toFixed(4)}_${lng.toFixed(4)}`}`,
        label,
        sublabel,
        lat,
        lng,
      });
    }
    searchCache.set(cacheKey, mapped);
    return mapped;
  } catch {
    return [];
  }
}

export async function reverseGeocodeWorldPlace(
  lat: number,
  lng: number,
  language: Language
): Promise<string> {
  const fallback = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return fallback;
  if (typeof fetch !== 'function') return fallback;

  const key = `${language}:${lat.toFixed(3)},${lng.toFixed(3)}`;
  const cached = reverseCache.get(key);
  if (cached) return cached;

  try {
    const url =
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&addressdetails=1` +
      `&accept-language=${encodeURIComponent(language)}` +
      `&lat=${encodeURIComponent(lat.toFixed(6))}` +
      `&lon=${encodeURIComponent(lng.toFixed(6))}`;

    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return fallback;
    const row = (await res.json()) as NominatimSearchRow;
    const { label, sublabel } = formatShortPlace(row);
    const formatted = label ? (sublabel ? `${label}, ${sublabel}` : label) : fallback;
    reverseCache.set(key, formatted);
    return formatted;
  } catch {
    return fallback;
  }
}
