import type { Zone } from '../types';
import { getNativeCurrentPosition, isNativePlatform } from '../lib/native';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Privacy-by-design coarse quantization:
 * Converts raw browser coordinates on-device into the nearest named neighborhood zone ID
 * and immediately discards exact coordinates without storing or transmitting them.
 */
export function quantizeCoordinatesToZone(
  lat: number,
  lng: number,
  zones: Zone[]
): Zone | null {
  return quantizeCoordinatesToZoneWithin(lat, lng, zones, Infinity);
}

/**
 * Quantizes coordinates to the nearest known zone only when within `maxDistanceKm`.
 * Prevents locations outside the mapped city from snapping to an unrelated neighborhood.
 */
export function quantizeCoordinatesToZoneWithin(
  lat: number,
  lng: number,
  zones: Zone[],
  maxDistanceKm = 25
): Zone | null {
  if (zones.length === 0) return null;
  let closest = zones[0];
  let bestDist = haversineKm(lat, lng, closest.center[0], closest.center[1]);
  for (let i = 1; i < zones.length; i++) {
    const candidate = zones[i];
    const dist = haversineKm(lat, lng, candidate.center[0], candidate.center[1]);
    if (dist < bestDist) {
      bestDist = dist;
      closest = candidate;
    }
  }
  return bestDist <= maxDistanceKm ? closest : null;
}

export type GeoLookupStatus =
  | 'ok'
  | 'consent_required'
  | 'denied'
  | 'timeout'
  | 'unavailable'
  | 'inaccurate';

export interface GeoLookupResult {
  coords: {
    latitude: number;
    longitude: number;
    accuracy: number;
  } | null;
  status: GeoLookupStatus;
}

const MAX_ACCEPTABLE_ACCURACY_METERS = 1500;

/**
 * Consent-gated browser geolocation helper returning detailed failure/accuracy status.
 * Never touches navigator.geolocation unless hasLocationConsent is explicitly true.
 */
export async function getConsentedPositionDetailed(
  hasLocationConsent: boolean,
  options: PositionOptions = {
    enableHighAccuracy: false,
    timeout: 6000,
    maximumAge: 0,
  }
): Promise<GeoLookupResult> {
  if (!hasLocationConsent) {
    return { coords: null, status: 'consent_required' };
  }

  if (isNativePlatform()) {
    const nativeResult = await getNativeCurrentPosition(options);
    if (!nativeResult.coords) {
      return { coords: null, status: nativeResult.status };
    }
    if (nativeResult.coords.accuracy > MAX_ACCEPTABLE_ACCURACY_METERS) {
      return { coords: nativeResult.coords, status: 'inaccurate' };
    }
    return { coords: nativeResult.coords, status: 'ok' };
  }

  if (typeof navigator === 'undefined' || !navigator.geolocation?.getCurrentPosition) {
    return { coords: null, status: 'unavailable' };
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          resolve({ coords: null, status: 'unavailable' });
          return;
        }
        const acc = Number.isFinite(accuracy) ? accuracy : 0;
        if (acc > MAX_ACCEPTABLE_ACCURACY_METERS) {
          resolve({
            coords: { latitude, longitude, accuracy: acc },
            status: 'inaccurate',
          });
          return;
        }
        resolve({
          coords: { latitude, longitude, accuracy: acc },
          status: 'ok',
        });
      },
      (err) => {
        if (err.code === 1) {
          resolve({ coords: null, status: 'denied' });
        } else if (err.code === 3) {
          resolve({ coords: null, status: 'timeout' });
        } else {
          resolve({ coords: null, status: 'unavailable' });
        }
      },
      options
    );
  });
}

/**
 * Single consent-gated geolocation helper.
 * Never touches native or browser geolocation unless session.location_consent is explicitly true.
 */
export async function getConsentedCurrentPosition(
  hasLocationConsent: boolean,
  options: PositionOptions = {
    enableHighAccuracy: false,
    timeout: 6000,
    maximumAge: 60000,
  }
): Promise<{ latitude: number; longitude: number; accuracy: number } | null> {
  const result = await getConsentedPositionDetailed(hasLocationConsent, options);
  return result.coords;
}

export async function detectApproximateZone(
  zones: Zone[],
  hasLocationConsent: boolean
): Promise<Zone | null> {
  const coords = await getConsentedCurrentPosition(hasLocationConsent);
  if (!coords) {
    return null;
  }
  // Immediately convert to coarse neighborhood zone; raw coords never leave this function
  return quantizeCoordinatesToZone(coords.latitude, coords.longitude, zones);
}
