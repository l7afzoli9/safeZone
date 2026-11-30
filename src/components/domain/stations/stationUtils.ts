import type { Language, StationRecord } from '../../../types';

const EARTH_RADIUS_M = 6371000;

export function getStationDisplayName(station: StationRecord, lang: Language): string {
  if (lang === 'ar') {
    return station.name_ar?.trim() || station.name_fr?.trim() || station.name;
  }
  return station.name_fr?.trim() || station.name;
}

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const p1 = toRad(lat1);
  const p2 = toRad(lat2);
  const dp = toRad(lat2 - lat1);
  const dl = toRad(lon2 - lon1);
  const a =
    Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatStationDistance(
  meters: number,
  lang: Language,
  t: (key: string, params?: Record<string, string | number>) => string
): string {
  const locale = lang === 'fr' ? 'fr-MA' : lang === 'en' ? 'en-US' : 'ar-MA';
  if (meters < 1000) {
    const rounded = Math.max(50, Math.round(meters / 10) * 10);
    const num = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(rounded);
    return t('stations.distanceMeters', { value: num });
  }
  const km = meters / 1000;
  const num = new Intl.NumberFormat(locale, {
    minimumFractionDigits: km < 10 ? 1 : 0,
    maximumFractionDigits: 1,
  }).format(km);
  return t('stations.distanceKm', { value: num });
}
