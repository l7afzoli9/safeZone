import type {
  IncidentReport,
  Language,
  PoiLayerPreferences,
  RecentPlaceEntry,
  SafetyContact,
  ThemePreference,
  UserSession,
  VoteChoice,
} from '../types';
import { clearStationsCacheAndFlags } from './stationsCache';

const KEYS = {
  LANGUAGE: 'amin_language',
  LANGUAGE_CHOSEN: 'amin_language_chosen',
  THEME: 'amin_theme',
  SESSION: 'amin_session',
  INSTALL_ID: 'amin_install_id',
  USER_REPORTS: 'amin_user_reports',
  REPORT_VOTES: 'amin_report_votes',
  INSTALL_ELIGIBLE: 'amin_install_eligible',
  INSTALL_DISMISSED: 'amin_install_dismissed',
  RECENT_PATHS: 'amin_recent_paths',
  RECENT_PLACES_5D: 'amin_recent_places_5d',
  SAFETY_CONTACTS: 'amin_safety_contacts',
  POI_LAYERS: 'amin_poi_layers',
  TOUR_COMPLETED: 'app_onboarding_completed',
} as const;

const LEGACY_KEYS = [
  'amin_contacts',
  'amin_contacts_initialized',
  'amin_active_trip',
] as const;

const PROTECTED_KEYS = new Set<string>([
  KEYS.LANGUAGE,
  KEYS.LANGUAGE_CHOSEN,
  KEYS.THEME,
  KEYS.SESSION,
  KEYS.INSTALL_ELIGIBLE,
]);

const DEFAULT_VALID_ZONE_IDS = new Set<string>([
  'z_cas_al_fida',
  'z_cas_anfa',
  'z_cas_ain_sebaa',
  'z_cas_ain_chock',
  'z_cas_ben_msick',
  'z_cas_hay_hassani',
  'z_cas_hay_mohammadi',
  'z_cas_maarif',
  'z_cas_mers_sultan',
  'z_cas_moulay_rachid',
  'z_cas_roches_noires',
  'z_cas_sbata',
  'z_cas_sidi_belyout',
  'z_cas_sidi_bernoussi',
  'z_cas_sidi_moumen',
  'z_cas_sidi_othmane',
]);

const VALID_STREET_IDS = new Set<string>([
  'st_cas_avenue_2_mars',
  'st_cas_avenue_ahmed_charci',
  'st_cas_avenue_des_forces_armees_royales',
  'st_cas_boulevard_abdelmoumen',
  'st_cas_boulevard_al_massira_al_khadra',
  'st_cas_boulevard_anoual',
  'st_cas_boulevard_el_fida',
  'st_cas_boulevard_ghandi',
  'st_cas_boulevard_mohamed_zerktouni',
  'st_cas_boulevard_mohammed_vi',
  'st_cas_boulevard_moulay_hassan_ier',
  'st_cas_boulevard_youssef_ibn_tachafine',
  'st_cas_boulevard_ziraoui',
  'st_cas_boulevard_de_bordeaux',
  'st_cas_boulevard_de_bourgogne',
  'st_cas_boulevard_du_9_avril',
]);

function containsStaleAreaId(rawValue: string, validZones: Set<string>): boolean {
  const zoneMatches = rawValue.match(/z_(?:cas|rab)_[a-z0-9_]+/gi) ?? [];
  for (const id of zoneMatches) {
    if (!validZones.has(id)) return true;
  }
  const streetMatches = rawValue.match(/st_(?:cas|rab)_[a-z0-9_]+/gi) ?? [];
  for (const id of streetMatches) {
    if (!VALID_STREET_IDS.has(id)) return true;
  }
  return false;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or private browsing guard
  }
}

function readCookie(name: string): string | null {
  try {
    const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

export function normalizeLocale(raw: string | null | undefined): Language | null {
  if (!raw || !raw.trim()) return null;
  const norm = raw.trim().toLowerCase();
  if (norm === 'fr' || norm.startsWith('fr-')) return 'fr';
  if (norm === 'en' || norm.startsWith('en-')) return 'en';
  if (norm === 'ar' || norm.startsWith('ar-')) return 'ar';
  return null;
}

export const storage = {
  migrateStaleZoneData(validZoneIds?: Iterable<string>): string[] {
    const clearedKeys: string[] = [];
    const validZones = validZoneIds ? new Set(validZoneIds) : DEFAULT_VALID_ZONE_IDS;
    try {
      const keysToCheck: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('amin_') && !PROTECTED_KEYS.has(k)) {
          keysToCheck.push(k);
        }
      }
      for (const key of keysToCheck) {
        const raw = localStorage.getItem(key);
        if (raw && containsStaleAreaId(raw, validZones)) {
          // Only refetchable caches may be deleted wholesale. User reports, votes,
          // recent places and station flags must never be wiped because an area id
          // drifted out of the current dataset: rendering already ignores records
          // whose zone no longer exists.
          if (!key.startsWith('amin_stations_city_')) continue;
          localStorage.removeItem(key);
          clearedKeys.push(key);
        }
      }
    } catch {
      // Ignore storage access errors
    }
    return clearedKeys;
  },

  cleanupLegacyData(validZoneIds?: Iterable<string>): void {
    try {
      for (const legacyKey of LEGACY_KEYS) {
        localStorage.removeItem(legacyKey);
      }
    } catch {
      // Ignore storage access errors
    }
    this.migrateStaleZoneData(validZoneIds);
  },

  getLanguage(): Language {
    try {
      const urlParam = new URLSearchParams(window.location.search).get('lang');
      const fromUrl = normalizeLocale(urlParam);
      if (fromUrl) {
        localStorage.setItem(KEYS.LANGUAGE, fromUrl);
        return fromUrl;
      }

      const rawLs = localStorage.getItem(KEYS.LANGUAGE);
      const fromLs = normalizeLocale(rawLs);
      if (fromLs) {
        if (rawLs !== fromLs) localStorage.setItem(KEYS.LANGUAGE, fromLs);
        return fromLs;
      }

      const fromCookie =
        normalizeLocale(readCookie(KEYS.LANGUAGE)) ?? normalizeLocale(readCookie('lang'));
      if (fromCookie) {
        localStorage.setItem(KEYS.LANGUAGE, fromCookie);
        return fromCookie;
      }
    } catch {
      // Ignore storage/URL access errors
    }
    return 'fr';
  },

  hasChosenLanguage(): boolean {
    try {
      if (localStorage.getItem(KEYS.LANGUAGE_CHOSEN) === '1') return true;
      const fromUrl = normalizeLocale(new URLSearchParams(window.location.search).get('lang'));
      if (fromUrl) return true;
      const fromLs = normalizeLocale(localStorage.getItem(KEYS.LANGUAGE));
      if (fromLs) return true;
      const fromCookie =
        normalizeLocale(readCookie(KEYS.LANGUAGE)) ?? normalizeLocale(readCookie('lang'));
      if (fromCookie) return true;
      if (this.getSession()?.onboarding_completed === true) return true;
    } catch {
      // Ignore storage/URL access errors
    }
    return false;
  },

  setLanguage(lang: Language): void {
    try {
      localStorage.setItem(KEYS.LANGUAGE, lang);
      localStorage.setItem(KEYS.LANGUAGE_CHOSEN, '1');
    } catch {
      // Ignore storage quota or private browsing errors
    }
  },

  isTourCompleted(): boolean {
    try {
      return localStorage.getItem(KEYS.TOUR_COMPLETED) === 'true';
    } catch {
      return false;
    }
  },

  setTourCompleted(completed: boolean): void {
    try {
      if (completed) {
        localStorage.setItem(KEYS.TOUR_COMPLETED, 'true');
      } else {
        localStorage.removeItem(KEYS.TOUR_COMPLETED);
      }
    } catch {
      // Ignore storage quota or private browsing errors
    }
  },

  getTheme(): ThemePreference {
    try {
      const val = localStorage.getItem(KEYS.THEME);
      if (val === 'system' || val === 'light' || val === 'dark') return val;
    } catch {
      // Ignore storage access errors
    }
    return 'system';
  },

  setTheme(theme: ThemePreference): void {
    try {
      localStorage.setItem(KEYS.THEME, theme);
    } catch {
      // Ignore storage quota or private browsing errors
    }
  },

  /**
   * Stable per-install identifier used as the anonymous client identity.
   * Older builds shipped a shared constant (`amin_7f4a`), which collapsed every
   * user into one server-side reporter/voter hash; those values are replaced on
   * read by `ensurePseudonym()`.
   */
  getInstallId(): string {
    try {
      const existing = localStorage.getItem(KEYS.INSTALL_ID);
      if (existing && /^amin_[a-z0-9]{8,32}$/i.test(existing)) return existing;
      const random =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
          : `${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
      const id = `amin_${random}`;
      localStorage.setItem(KEYS.INSTALL_ID, id);
      return id;
    } catch {
      return `amin_${Math.random().toString(36).slice(2, 10)}`;
    }
  },

  ensurePseudonym(pseudonym: string | undefined | null): string {
    const legacy = new Set(['amin_7f4a']);
    if (pseudonym && !legacy.has(pseudonym)) return pseudonym;
    return this.getInstallId();
  },

  getSession(): UserSession | null {
    return readJson<UserSession | null>(KEYS.SESSION, null);
  },

  setSession(session: UserSession): void {
    writeJson(KEYS.SESSION, session);
    try {
      const alreadyStored =
        localStorage.getItem(KEYS.LANGUAGE_CHOSEN) === '1' ||
        localStorage.getItem(KEYS.LANGUAGE) !== null;
      if (alreadyStored || session.onboarding_completed) {
        this.setLanguage(session.language);
      }
    } catch {
      // Ignore storage access errors
    }
    this.setTheme(session.theme);
  },

  getUserReports(): IncidentReport[] {
    const raw = readJson<Array<IncidentReport & { note?: unknown; note_key?: unknown }>>(
      KEYS.USER_REPORTS,
      []
    );
    return raw.map(({ note: _note, note_key: _noteKey, ...clean }) => clean);
  },

  setUserReports(reports: IncidentReport[]): void {
    const sanitized = reports.map((r) => {
      const { note: _note, note_key: _noteKey, ...clean } = r as IncidentReport & {
        note?: unknown;
        note_key?: unknown;
      };
      return clean;
    });
    writeJson(KEYS.USER_REPORTS, sanitized);
  },

  getReportVotes(): Record<string, VoteChoice> {
    return readJson<Record<string, VoteChoice>>(KEYS.REPORT_VOTES, {});
  },

  setReportVotes(votes: Record<string, VoteChoice>): void {
    writeJson(KEYS.REPORT_VOTES, votes);
  },

  isInstallHintEligible(): boolean {
    try {
      return localStorage.getItem(KEYS.INSTALL_ELIGIBLE) === '1';
    } catch {
      return false;
    }
  },

  markInstallHintEligible(): void {
    try {
      localStorage.setItem(KEYS.INSTALL_ELIGIBLE, '1');
    } catch {
      // Ignore storage quota errors cleanly
    }
  },

  isInstallHintDismissed(): boolean {
    try {
      return localStorage.getItem(KEYS.INSTALL_DISMISSED) === '1';
    } catch {
      return false;
    }
  },

  dismissInstallHint(): void {
    try {
      localStorage.setItem(KEYS.INSTALL_DISMISSED, '1');
    } catch {
      // Ignore storage quota errors cleanly
    }
  },

  getPoiLayers(): PoiLayerPreferences {
    const raw = readJson<Partial<PoiLayerPreferences>>(KEYS.POI_LAYERS, {});
    return {
      hospital: Boolean(raw.hospital),
      mosque: Boolean(raw.mosque),
      church: Boolean(raw.church),
    };
  },

  setPoiLayers(layers: PoiLayerPreferences): void {
    writeJson(KEYS.POI_LAYERS, layers);
  },

  getRecentPathZoneIds(): string[] {
    return readJson<string[]>(KEYS.RECENT_PATHS, []);
  },

  addRecentPathZoneIds(zoneIds: string[]): void {
    const existing = this.getRecentPathZoneIds();
    const merged = Array.from(new Set([...zoneIds, ...existing])).slice(0, 12);
    writeJson(KEYS.RECENT_PATHS, merged);
  },

  getSafetyContacts(): SafetyContact[] {
    return readJson<SafetyContact[]>(KEYS.SAFETY_CONTACTS, []);
  },

  setSafetyContacts(contacts: SafetyContact[]): void {
    writeJson(KEYS.SAFETY_CONTACTS, contacts);
  },

  getRecentPlaces5Days(): RecentPlaceEntry[] {
    const fiveDaysAgo = Date.now() - 5 * 24 * 60 * 60 * 1000;
    const raw = readJson<RecentPlaceEntry[]>(KEYS.RECENT_PLACES_5D, []);
    const fresh = raw.filter((p) => {
      const ts = new Date(p.visitedAt).getTime();
      return Number.isFinite(ts) && ts >= fiveDaysAgo;
    });
    if (fresh.length !== raw.length) {
      writeJson(KEYS.RECENT_PLACES_5D, fresh);
    }
    return fresh;
  },

  addRecentPlace(entry: Omit<RecentPlaceEntry, 'visitedAt'>): void {
    const existing = this.getRecentPlaces5Days().filter(
      (p) => p.zoneId !== entry.zoneId || (entry.label && p.label !== entry.label)
    );
    const next: RecentPlaceEntry = {
      ...entry,
      visitedAt: new Date().toISOString(),
    };
    writeJson(KEYS.RECENT_PLACES_5D, [next, ...existing].slice(0, 10));
  },

  clearAllUserData(): void {
    try {
      localStorage.removeItem(KEYS.SESSION);
      localStorage.removeItem(KEYS.USER_REPORTS);
      localStorage.removeItem(KEYS.REPORT_VOTES);
      localStorage.removeItem(KEYS.INSTALL_ELIGIBLE);
      localStorage.removeItem(KEYS.INSTALL_DISMISSED);
      localStorage.removeItem(KEYS.RECENT_PATHS);
      localStorage.removeItem(KEYS.RECENT_PLACES_5D);
      localStorage.removeItem(KEYS.SAFETY_CONTACTS);
      localStorage.removeItem(KEYS.POI_LAYERS);
    } catch {
      // Ignore storage access errors
    }
    clearStationsCacheAndFlags();
    this.cleanupLegacyData();
  },
};
