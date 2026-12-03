import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getConsentedCurrentPosition,
  getConsentedPositionDetailed,
  quantizeCoordinatesToZoneWithin,
} from '../geo';

const originalGeoDescriptor = Object.getOwnPropertyDescriptor(navigator, 'geolocation');

function mockGeolocation(mockGeo: Partial<Geolocation> | undefined) {
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: mockGeo,
  });
}

afterEach(() => {
  if (originalGeoDescriptor) {
    Object.defineProperty(navigator, 'geolocation', originalGeoDescriptor);
  } else {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: undefined,
    });
  }
  vi.restoreAllMocks();
});

describe('getConsentedPositionDetailed', () => {
  it('never calls navigator.geolocation when consent is false', async () => {
    const getCurrentPosition = vi.fn();
    mockGeolocation({ getCurrentPosition });

    const res = await getConsentedPositionDetailed(false);
    expect(res).toEqual({ coords: null, status: 'consent_required' });
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });

  it('returns denied when geolocation permission is denied (code 1)', async () => {
    mockGeolocation({
      getCurrentPosition: (_ok, err) => err?.({ code: 1 } as GeolocationPositionError),
    });

    const res = await getConsentedPositionDetailed(true);
    expect(res).toEqual({ coords: null, status: 'denied' });
  });

  it('returns timeout when geolocation times out (code 3)', async () => {
    mockGeolocation({
      getCurrentPosition: (_ok, err) => err?.({ code: 3 } as GeolocationPositionError),
    });

    const res = await getConsentedPositionDetailed(true);
    expect(res).toEqual({ coords: null, status: 'timeout' });
  });

  it('returns unavailable when geolocation is missing or fails (code 2)', async () => {
    mockGeolocation(undefined);
    expect(await getConsentedPositionDetailed(true)).toEqual({ coords: null, status: 'unavailable' });

    mockGeolocation({
      getCurrentPosition: (_ok, err) => err?.({ code: 2 } as GeolocationPositionError),
    });
    expect(await getConsentedPositionDetailed(true)).toEqual({ coords: null, status: 'unavailable' });
  });

  it('flags inaccurate coordinates (> 1500m) while preserving reported accuracy', async () => {
    mockGeolocation({
      getCurrentPosition: (ok) =>
        ok({
          coords: { latitude: 33.58, longitude: -7.63, accuracy: 2400 } as GeolocationCoordinates,
          timestamp: Date.now(),
          toJSON: () => ({}),
        }),
    });

    const res = await getConsentedPositionDetailed(true);
    expect(res.status).toBe('inaccurate');
    expect(res.coords).toEqual({ latitude: 33.58, longitude: -7.63, accuracy: 2400 });
  });

  it('returns ok and does not reuse stale coordinates after a subsequent failure', async () => {
    mockGeolocation({
      getCurrentPosition: (ok) =>
        ok({
          coords: { latitude: 33.586, longitude: -7.632, accuracy: 20 } as GeolocationCoordinates,
          timestamp: Date.now(),
          toJSON: () => ({}),
        }),
    });
    const first = await getConsentedPositionDetailed(true);
    expect(first).toEqual({
      coords: { latitude: 33.586, longitude: -7.632, accuracy: 20 },
      status: 'ok',
    });

    mockGeolocation({
      getCurrentPosition: (_ok, err) => err?.({ code: 3 } as GeolocationPositionError),
    });
    const second = await getConsentedPositionDetailed(true);
    expect(second).toEqual({ coords: null, status: 'timeout' });
  });
});

describe('getConsentedCurrentPosition', () => {
  it('returns null when consent is false without calling geolocation', async () => {
    const getCurrentPosition = vi.fn();
    mockGeolocation({ getCurrentPosition });

    expect(await getConsentedCurrentPosition(false)).toBeNull();
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });
});

describe('quantizeCoordinatesToZoneWithin', () => {
  const sampleZones = [
    {
      id: 'z_cas_hay_hassani',
      zone_code: 'MA-CAS-007',
      city_key: 'zones.cities.casablanca',
      name_key: 'zones.names.hayHassani',
      center: [33.5535, -7.682] as [number, number],
      polygon: [],
      report_count: 5,
      latest_report_at: null,
      dominant_time_bucket: null,
      category_counts: { theft: 0, harassment: 0, suspicious_activity: 0, other: 0 },
    },
  ];

  it('matches Casablanca zone when inside threshold distance', () => {
    const z = quantizeCoordinatesToZoneWithin(33.554, -7.681, sampleZones, 25);
    expect(z?.id).toBe('z_cas_hay_hassani');
  });

  it('returns null when coordinates are outside threshold (e.g. Rabat or Paris)', () => {
    expect(quantizeCoordinatesToZoneWithin(34.0209, -6.8416, sampleZones, 25)).toBeNull();
    expect(quantizeCoordinatesToZoneWithin(48.8566, 2.3522, sampleZones, 25)).toBeNull();
  });
});
