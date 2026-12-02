import type { PoiCategory, PoiRecord } from '../types';

const ALLOWED_CATEGORIES = new Set<PoiCategory>(['hospital', 'mosque', 'church']);

// Casablanca metropolitan bounding box
const CASA_BOUNDS = {
  minLat: 33.42,
  maxLat: 33.72,
  minLng: -7.85,
  maxLng: -7.35,
};

export interface PoisLoadResult {
  pois: PoiRecord[];
  isSample: boolean;
}

let cachedResult: PoisLoadResult | null = null;

function isValidPoi(raw: unknown): raw is PoiRecord {
  if (!raw || typeof raw !== 'object') return false;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || !item.id.trim()) return false;
  if (typeof item.name !== 'string' || !item.name.trim()) return false;
  if (typeof item.category !== 'string' || !ALLOWED_CATEGORIES.has(item.category as PoiCategory)) {
    return false;
  }
  if (typeof item.lat !== 'number' || !Number.isFinite(item.lat)) return false;
  if (typeof item.lng !== 'number' || !Number.isFinite(item.lng)) return false;
  if (
    item.lat < CASA_BOUNDS.minLat ||
    item.lat > CASA_BOUNDS.maxLat ||
    item.lng < CASA_BOUNDS.minLng ||
    item.lng > CASA_BOUNDS.maxLng
  ) {
    return false;
  }
  return true;
}

export async function loadPois(): Promise<PoisLoadResult> {
  if (cachedResult) {
    return cachedResult;
  }

  try {
    const response = await fetch('/data/pois.json');
    if (!response.ok) {
      return { pois: [], isSample: false };
    }
    const payload = (await response.json()) as {
      _sample?: unknown;
      pois?: unknown[];
    };
    const rawList = Array.isArray(payload?.pois) ? payload.pois : [];
    const pois = rawList.filter(isValidPoi);
    const result: PoisLoadResult = {
      pois,
      isSample: Boolean(payload?._sample),
    };
    cachedResult = result;
    return result;
  } catch {
    return { pois: [], isSample: false };
  }
}
