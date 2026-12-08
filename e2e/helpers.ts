import type { Page } from '@playwright/test';

export type SeedLang = 'fr' | 'en' | 'ar';

interface SeedSession {
  pseudonym: string;
  onboarding_completed: boolean;
  location_consent: boolean;
  consent_updated_at: string | null;
  language: SeedLang;
  theme: string;
  notifications: { zone_updates: boolean };
  rate_limit: { recent_report_timestamps: string[]; max_reports_per_hour: number };
}

function buildSession(lang: SeedLang): SeedSession {
  return {
    pseudonym: 'amin_e2e_test',
    onboarding_completed: true,
    location_consent: false,
    consent_updated_at: null,
    language: lang,
    theme: 'light',
    notifications: { zone_updates: false },
    rate_limit: { recent_report_timestamps: [], max_reports_per_hour: 3 },
  };
}

/**
 * Re-seeds localStorage before every document, then navigates. Use when a test
 * reloads and must not lose the seeded state.
 */
export async function seedBeforeNav(page: Page, lang: SeedLang = 'en'): Promise<void> {
  await page.addInitScript(({ session }: { session: SeedSession }) => {
    localStorage.setItem('amin_language', session.language);
    localStorage.setItem('amin_language_chosen', '1');
    localStorage.setItem('amin_session', JSON.stringify(session));
    localStorage.setItem('app_onboarding_completed', '1');
  }, { session: buildSession(lang) });
}

/**
 * Seeds once from the app origin (first visit shows the language gate, which is
 * harmless) and does NOT re-seed on later navigations or reloads. Use when the
 * test changes persisted state and then verifies persistence.
 */
export async function seedOnce(page: Page, lang: SeedLang = 'en'): Promise<void> {
  await page.goto('/');
  await page.evaluate((session) => {
    localStorage.setItem('amin_language', session.language);
    localStorage.setItem('amin_language_chosen', '1');
    localStorage.setItem('amin_session', JSON.stringify(session));
    localStorage.setItem('app_onboarding_completed', '1');
  }, buildSession(lang));
}
