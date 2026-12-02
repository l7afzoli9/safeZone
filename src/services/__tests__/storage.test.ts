import { beforeEach, describe, expect, it } from 'vitest';
import { readMockStationFlags, saveMockStationFlag, writeCachedCityStations } from '../stationsCache';
import { normalizeLocale, storage } from '../storage';

describe('storage & stationsCache privacy controls', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState({}, '', '/');
    document.cookie = 'amin_language=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    document.cookie = 'lang=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  });

  it('normalizes supported locales and rejects unknown ones', () => {
    expect(normalizeLocale('FR-ma')).toBe('fr');
    expect(normalizeLocale('en-US')).toBe('en');
    expect(normalizeLocale('ar-MA')).toBe('ar');
    expect(normalizeLocale('es')).toBeNull();
    expect(normalizeLocale('')).toBeNull();
  });

  it('resolves language priority URL > localStorage > cookie > fr fallback', () => {
    expect(storage.getLanguage()).toBe('fr');

    document.cookie = 'amin_language=ar; path=/';
    expect(storage.getLanguage()).toBe('ar');

    localStorage.setItem('amin_language', 'en');
    expect(storage.getLanguage()).toBe('en');

    window.history.replaceState({}, '', '/?lang=fr');
    expect(storage.getLanguage()).toBe('fr');
  });

  it('prunes expired 5-day places from localStorage immediately on read', () => {
    const sixDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString();
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    localStorage.setItem(
      'amin_recent_places_5d',
      JSON.stringify([
        { zoneId: 'z_cas_anfa', visitedAt: sixDaysAgo },
        { zoneId: 'z_cas_maarif', visitedAt: oneHourAgo },
      ])
    );

    const active = storage.getRecentPlaces5Days();
    expect(active).toHaveLength(1);
    expect(active[0].zoneId).toBe('z_cas_maarif');

    const persisted = JSON.parse(localStorage.getItem('amin_recent_places_5d') ?? '[]');
    expect(persisted).toHaveLength(1);
    expect(persisted[0].zoneId).toBe('z_cas_maarif');
  });

  it('wipes all user keys including station cache/flags, POI layers, and install dismissal while keeping language & theme', () => {
    storage.setLanguage('en');
    storage.setTheme('dark');
    storage.setSafetyContacts([{ id: 'c1', name: 'Test', phone: '+212612345678' }]);
    storage.setPoiLayers({ hospital: true, mosque: false, church: true });
    storage.dismissInstallHint();
    storage.markInstallHintEligible();
    storage.addRecentPathZoneIds(['z_cas_maarif']);
    storage.addRecentPlace({ zoneId: 'z_cas_maarif' });
    storage.setReportVotes({ rep_901: 'confirm' });
    saveMockStationFlag({ id: 1, flag_type: 'closed' });
    writeCachedCityStations('Casablanca', []);

    expect(readMockStationFlags()).toHaveLength(1);
    expect(localStorage.getItem('amin_stations_city_casablanca')).not.toBeNull();

    storage.clearAllUserData();

    expect(storage.getLanguage()).toBe('en');
    expect(storage.getTheme()).toBe('dark');
    expect(storage.getSafetyContacts()).toEqual([]);
    expect(storage.getPoiLayers()).toEqual({ hospital: false, mosque: false, church: false });
    expect(storage.isInstallHintDismissed()).toBe(false);
    expect(storage.isInstallHintEligible()).toBe(false);
    expect(storage.getRecentPathZoneIds()).toEqual([]);
    expect(storage.getRecentPlaces5Days()).toEqual([]);
    expect(storage.getReportVotes()).toEqual({});
    expect(readMockStationFlags()).toEqual([]);
    expect(localStorage.getItem('amin_stations_city_casablanca')).toBeNull();
  });
});
