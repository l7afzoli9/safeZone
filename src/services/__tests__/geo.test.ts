import { afterEach, describe, expect, it, vi } from 'vitest';
import { getConsentedCurrentPosition, getConsentedPositionDetailed } from '../geo';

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
