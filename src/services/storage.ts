import type {
  ActiveTrip,
  IncidentReport,
  Language,
  ThemePreference,
  UserSession,
  VoteChoice,
} from '../types';

const KEYS = {
  LANGUAGE: 'amin_language',
  THEME: 'amin_theme',
  SESSION: 'amin_session',
  ACTIVE_TRIP: 'amin_active_trip',
  USER_REPORTS: 'amin_user_reports',
  REPORT_VOTES: 'amin_report_votes',
  INSTALL_ELIGIBLE: 'amin_install_eligible',
} as const;

const LEGACY_KEYS = [
  'amin_contacts',
  'amin_contacts_initialized',
] as const;

const PROTECTED_KEYS = new Set<string>([
  KEYS.LANGUAGE,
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
  return raw.trim().toLowerCase() === 'fr' ? 'fr' : 'ar';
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

  setLanguage(lang: Language): void {
    localStorage.setItem(KEYS.LANGUAGE, lang);
  },

  getTheme(): ThemePreference {
    const val = localStorage.getItem(KEYS.THEME);
    if (val === 'system' || val === 'light' || val === 'dark') return val;
    return 'system';
  },

  setTheme(theme: ThemePreference): void {
    localStorage.setItem(KEYS.THEME, theme);
  },

  getSession(): UserSession | null {
    return readJson<UserSession | null>(KEYS.SESSION, null);
  },

  setSession(session: UserSession): void {
    writeJson(KEYS.SESSION, session);
    this.setLanguage(session.language);
    this.setTheme(session.theme);
  },

  getUserReports(): IncidentReport[] {
    return readJson<IncidentReport[]>(KEYS.USER_REPORTS, []);
  },

  setUserReports(reports: IncidentReport[]): void {
    writeJson(KEYS.USER_REPORTS, reports);
  },

  getReportVotes(): Record<string, VoteChoice> {
    return readJson<Record<string, VoteChoice>>(KEYS.REPORT_VOTES, {});
  },

  setReportVotes(votes: Record<string, VoteChoice>): void {
    writeJson(KEYS.REPORT_VOTES, votes);
  },

  getActiveTrip(): ActiveTrip | null {
    return readJson<ActiveTrip | null>(KEYS.ACTIVE_TRIP, null);
  },

  setActiveTrip(trip: ActiveTrip | null): void {
    if (!trip) {
      localStorage.removeItem(KEYS.ACTIVE_TRIP);
      return;
    }
    writeJson(KEYS.ACTIVE_TRIP, trip);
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

  clearAllUserData(): void {
    localStorage.removeItem(KEYS.SESSION);
    localStorage.removeItem(KEYS.ACTIVE_TRIP);
    localStorage.removeItem(KEYS.USER_REPORTS);
    localStorage.removeItem(KEYS.REPORT_VOTES);
    localStorage.removeItem(KEYS.INSTALL_ELIGIBLE);
    this.cleanupLegacyData();
  },
};
