import type { CityStationCount, StationRecord } from '../types';

const CACHE_PREFIX = 'amin_stations_city_';
const FLAGS_KEY = 'amin_station_flags_mock';
export const STATIONS_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface CachedCityPayload {
  fetched_at: string;
  stations: StationRecord[];
}

function normalizeCityKey(city: string): string {
  return city.trim().toLowerCase();
}

export function readCachedCityStations(city: string): {
  stations: StationRecord[];
  fetchedAt: string;
  isFresh: boolean;
} | null {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${normalizeCityKey(city)}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedCityPayload;
    if (!parsed || !Array.isArray(parsed.stations) || !parsed.fetched_at) return null;
    const ageMs = Date.now() - new Date(parsed.fetched_at).getTime();
    return {
      stations: parsed.stations,
      fetchedAt: parsed.fetched_at,
      isFresh: Number.isFinite(ageMs) && ageMs >= 0 && ageMs < STATIONS_CACHE_TTL_MS,
    };
  } catch {
    return null;
  }
}

export function writeCachedCityStations(city: string, stations: StationRecord[]): string {
  const fetchedAt = new Date().toISOString();
  try {
    const payload: CachedCityPayload = { fetched_at: fetchedAt, stations };
    localStorage.setItem(`${CACHE_PREFIX}${normalizeCityKey(city)}`, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors cleanly
  }
  return fetchedAt;
}

export function writeStationsGroupedByCity(stations: StationRecord[]): void {
  const byCity = new Map<string, StationRecord[]>();
  for (const st of stations) {
    const cityKey = st.city.trim();
    if (!cityKey) continue;
    const bucket = byCity.get(cityKey) ?? [];
    bucket.push(st);
    byCity.set(cityKey, bucket);
  }
  for (const [city, list] of byCity.entries()) {
    writeCachedCityStations(city, list);
  }
}

export function readAllCachedStations(): {
  stations: StationRecord[];
  fetchedAt: string | null;
} {
  const collected: StationRecord[] = [];
  const seenIds = new Set<number>();
  let latestTimestamp: string | null = null;

  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(CACHE_PREFIX)) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as CachedCityPayload;
      if (!parsed || !Array.isArray(parsed.stations)) continue;
      if (!latestTimestamp || (parsed.fetched_at && parsed.fetched_at > latestTimestamp)) {
        latestTimestamp = parsed.fetched_at ?? latestTimestamp;
      }
      for (const st of parsed.stations) {
        if (!seenIds.has(st.id)) {
          seenIds.add(st.id);
          collected.push(st);
        }
      }
    }
  } catch {
    // Return whatever was gathered cleanly
  }

  return { stations: collected, fetchedAt: latestTimestamp };
}

export function deriveCitiesFromCache(): CityStationCount[] {
  const { stations } = readAllCachedStations();
  const counts = new Map<string, number>();
  for (const st of stations) {
    if (!st.city) continue;
    counts.set(st.city, (counts.get(st.city) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([city, station_count]) => ({ city, station_count }))
    .sort((a, b) => b.station_count - a.station_count || a.city.localeCompare(b.city));
}

export function readMockStationFlags(): Array<Record<string, unknown>> {
  try {
    const raw = localStorage.getItem(FLAGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Array<Record<string, unknown>>) : [];
  } catch {
    return [];
  }
}

export function saveMockStationFlag(entry: Record<string, unknown>): void {
  try {
    const list = readMockStationFlags();
    localStorage.setItem(FLAGS_KEY, JSON.stringify([entry, ...list].slice(0, 50)));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearStationsCacheAndFlags(): void {
  try {
    const keysToRemove: string[] = [FLAGS_KEY];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith(CACHE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors cleanly
  }
}
