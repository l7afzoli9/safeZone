import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../../App';
import { api } from '../../../services/api';
import { storage } from '../../../services/storage';
import { computeTourLayout } from '../SpotlightTour';
import type { UserSession } from '../../../types';

function makeSession(overrides: Partial<UserSession> = {}): UserSession {
  return {
    pseudonym: 'amin_test',
    onboarding_completed: true,
    location_consent: false,
    consent_updated_at: null,
    language: 'en',
    theme: 'light',
    notifications: { zone_updates: false },
    rate_limit: { recent_report_timestamps: [], max_reports_per_hour: 3 },
    ...overrides,
  };
}

describe('First-launch language gate & cross-screen spotlight tour', () => {
  const originalScrollIntoView = Element.prototype.scrollIntoView;

  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState({}, '', '/');
    document.cookie = 'amin_language=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    document.cookie = 'lang=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    vi.restoreAllMocks();

    Element.prototype.scrollIntoView = vi.fn();

    vi.spyOn(api, 'getZones').mockResolvedValue({
      min_display_threshold: 5,
      window_days: 14,
      zones: [
        {
          id: 'z_cas_maarif',
          zone_code: 'MA-CAS-008',
          city_key: 'zones.cities.casablanca',
          name_key: 'zones.names.maarif',
          center: [33.588, -7.632],
          polygon: [],
          report_count: 6,
          latest_report_at: null,
          dominant_time_bucket: null,
          category_counts: { theft: 2, harassment: 2, suspicious_activity: 1, other: 1 },
        },
      ],
    });
    vi.spyOn(api, 'getReports').mockResolvedValue([]);
    vi.spyOn(api, 'getStations').mockResolvedValue({
      stations: [],
      fromCache: false,
      cachedAt: null,
    });
    vi.spyOn(api, 'getNeighborhoodsGeoJson').mockResolvedValue({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {
            id: 'z_cas_maarif',
            name_fr: 'Maârif',
            name_ar: 'المعاريف',
          },
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [-7.64, 33.58],
                [-7.62, 33.58],
                [-7.62, 33.595],
                [-7.64, 33.595],
                [-7.64, 33.58],
              ],
            ],
          },
        },
      ],
    });
    vi.spyOn(api, 'getStreetsGeoJson').mockResolvedValue({
      type: 'FeatureCollection',
      features: [],
    });
    vi.spyOn(api, 'getAreaStats').mockResolvedValue([]);
    vi.spyOn(api, 'getRoutePresets').mockResolvedValue([]);
  });

  afterEach(() => {
    Element.prototype.scrollIntoView = originalScrollIntoView;
  });

  it('asks for language on first app start, supports live RTL/LTR preview, flows through onboarding, and auto-starts the tour', async () => {
    const initialSession = makeSession({ onboarding_completed: false, language: 'fr' });
    vi.spyOn(api, 'getSession').mockImplementation(async () => storage.getSession() ?? initialSession);
    vi.spyOn(api, 'updateSession').mockImplementation(async (patch) => {
      const current = storage.getSession() ?? initialSession;
      const updated = { ...current, ...patch };
      storage.setSession(updated);
      return updated;
    });

    render(<App />);

    // 1. First-launch language gate appears immediately
    const gate = await screen.findByTestId('first-launch-language-gate');
    expect(gate).toBeInTheDocument();

    // Preview Arabic switches document direction to RTL live
    fireEvent.click(screen.getByTestId('lang-option-ar'));
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');

    // Switch to English and confirm
    fireEvent.click(screen.getByTestId('lang-option-en'));
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');

    fireEvent.click(screen.getByTestId('lang-continue-btn'));

    expect(localStorage.getItem('amin_language')).toBe('en');
    expect(localStorage.getItem('amin_language_chosen')).toBe('1');

    // 2. Proceeds into /onboarding in chosen English language (tour must NOT be active yet)
    await screen.findByText(/local mutual aid without exposure/i);
    expect(screen.queryByTestId('spotlight-tour-overlay')).not.toBeInTheDocument();

    // Skip to consent & complete onboarding
    fireEvent.click(screen.getByRole('button', { name: /skip to consent/i }));
    await screen.findByText(/your location consent/i);
    fireEvent.click(screen.getByRole('button', { name: /^next$/i }));
    await screen.findByRole('button', { name: /get started with amin/i });
    fireEvent.click(screen.getByRole('button', { name: /get started with amin/i }));

    // 3. Lands on Home dashboard and auto-launches Spotlight Tour at Step 1 of 8
    const dialog = await screen.findByRole('dialog', { name: /product tour/i });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByTestId('tour-step-indicator')).toHaveTextContent('Step 1 of 8');
    expect(dialog).toHaveTextContent(/report an incident quickly/i);
  });

  it('walks through Accueil, Itinéraires, Signaler, and Sécurité with Next, Back, Finish, Arrow keys, and Escape', async () => {
    localStorage.setItem('amin_language', 'en');
    localStorage.setItem('amin_language_chosen', '1');
    const session = makeSession({ onboarding_completed: true, language: 'en' });
    localStorage.setItem('amin_session', JSON.stringify(session));
    vi.spyOn(api, 'getSession').mockResolvedValue(session);

    render(<App />);

    // Step 1: Accueil - quick-report
    await screen.findByTestId('spotlight-popover');
    expect(screen.getByTestId('tour-back-btn')).toBeDisabled();
    expect(screen.getByTestId('tour-step-indicator')).toHaveTextContent('Step 1 of 8');
    expect(window.location.pathname).toBe('/');

    // Step 2: Accueil - emergency-help (Next)
    fireEvent.click(screen.getByTestId('tour-next-btn'));
    expect(screen.getByTestId('tour-step-indicator')).toHaveTextContent('Step 2 of 8');
    expect(screen.getByTestId('tour-back-btn')).toBeEnabled();

    // Step 3: Accueil - reports-filter (ArrowRight)
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByTestId('tour-step-indicator')).toHaveTextContent('Step 3 of 8');

    // Step 4: Itinéraires (/routes) - routes-controls
    fireEvent.click(screen.getByTestId('tour-next-btn'));
    await waitFor(() => {
      expect(window.location.pathname).toBe('/routes');
      expect(screen.getByTestId('tour-step-indicator')).toHaveTextContent('Step 4 of 8');
      expect(screen.getByTestId('spotlight-popover')).toHaveTextContent(/heat map & filters/i);
    });

    // Back from /routes returns to Step 3 on /
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    await waitFor(() => {
      expect(window.location.pathname).toBe('/');
      expect(screen.getByTestId('tour-step-indicator')).toHaveTextContent('Step 3 of 8');
    });

    // Advance forward again through /routes -> /report -> /safety
    fireEvent.click(screen.getByTestId('tour-next-btn'));
    await waitFor(() => expect(screen.getByTestId('tour-step-indicator')).toHaveTextContent('Step 4 of 8'));

    // Step 5: Itinéraires - routes-planner
    fireEvent.click(screen.getByTestId('tour-next-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('tour-step-indicator')).toHaveTextContent('Step 5 of 8');
      expect(screen.getByTestId('spotlight-popover')).toHaveTextContent(/plan & highlight a route/i);
    });

    // Step 6: Signaler (/report) - report-wizard
    fireEvent.click(screen.getByTestId('tour-next-btn'));
    await waitFor(() => {
      expect(window.location.pathname).toBe('/report');
      expect(screen.getByTestId('tour-step-indicator')).toHaveTextContent('Step 6 of 8');
      expect(screen.getByTestId('spotlight-popover')).toHaveTextContent(/3-step anonymous reporting/i);
    });

    // Step 7: Sécurité (/safety) - safety-controls
    fireEvent.click(screen.getByTestId('tour-next-btn'));
    await waitFor(() => {
      expect(window.location.pathname).toBe('/safety');
      expect(screen.getByTestId('tour-step-indicator')).toHaveTextContent('Step 7 of 8');
      expect(screen.getByTestId('spotlight-popover')).toHaveTextContent(/hold-guarded alerts/i);
    });

    // Step 8: Settings - user-settings
    fireEvent.click(screen.getByTestId('tour-next-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('tour-step-indicator')).toHaveTextContent('Step 8 of 8');
      expect(screen.getByTestId('tour-next-btn')).toHaveTextContent('Finish');
    });

    // Click Finish -> closes, persists app_onboarding_completed = "true", and returns to '/'
    fireEvent.click(screen.getByTestId('tour-next-btn'));
    await waitFor(() => {
      expect(screen.queryByTestId('spotlight-popover')).not.toBeInTheDocument();
      expect(window.location.pathname).toBe('/');
    });
    expect(localStorage.getItem('app_onboarding_completed')).toBe('true');

    // Manual restart from header '?' trigger works at any time, and Escape dismisses
    fireEvent.click(screen.getByTestId('tour-header-trigger'));
    await screen.findByTestId('spotlight-popover');
    expect(screen.getByTestId('tour-step-indicator')).toHaveTextContent('Step 1 of 8');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('spotlight-popover')).not.toBeInTheDocument();
  });

  it('does not auto-start when app_onboarding_completed is "true", restarts from Settings, and Skip returns home cleanly', async () => {
    localStorage.setItem('amin_language', 'en');
    localStorage.setItem('amin_language_chosen', '1');
    localStorage.setItem('app_onboarding_completed', 'true');
    const session = makeSession({ onboarding_completed: true, language: 'en' });
    localStorage.setItem('amin_session', JSON.stringify(session));
    vi.spyOn(api, 'getSession').mockResolvedValue(session);

    render(<App />);

    // Wait a tick to ensure tour does NOT auto-launch
    await act(async () => {
      await new Promise((r) => setTimeout(r, 140));
    });
    expect(screen.queryByTestId('spotlight-popover')).not.toBeInTheDocument();

    // Navigate to Settings via header Settings icon and restart tour via "Take a tour"
    fireEvent.click(screen.getByRole('button', { name: /settings/i }));
    const takeTourBtn = await screen.findByTestId('settings-take-tour-btn');
    fireEvent.click(takeTourBtn);

    const popover = await screen.findByTestId('spotlight-popover');
    expect(popover).toBeInTheDocument();
    expect(screen.getByTestId('tour-step-indicator')).toHaveTextContent('Step 1 of 8');

    // Advance to /routes, then click Skip tour -> closes cleanly and returns to '/'
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByTestId('tour-next-btn'));
    }
    await waitFor(() => expect(window.location.pathname).toBe('/routes'));

    fireEvent.click(screen.getByTestId('tour-skip-btn'));
    await waitFor(() => {
      expect(screen.queryByTestId('spotlight-popover')).not.toBeInTheDocument();
      expect(window.location.pathname).toBe('/');
    });
  });

  it('scrolls off-screen targets smoothly into view before highlighting', async () => {
    localStorage.setItem('amin_language', 'en');
    localStorage.setItem('amin_language_chosen', '1');
    const session = makeSession({ onboarding_completed: true, language: 'en' });
    localStorage.setItem('amin_session', JSON.stringify(session));
    vi.spyOn(api, 'getSession').mockResolvedValue(session);

    render(<App />);
    await screen.findByTestId('spotlight-popover');

    const filterEl = document.querySelector<HTMLElement>('[data-tour="reports-filter"]');
    expect(filterEl).not.toBeNull();

    // Simulate filter element being below the visible mobile viewport
    vi.spyOn(filterEl!, 'getBoundingClientRect').mockReturnValue({
      top: 980,
      bottom: 1030,
      left: 16,
      right: 374,
      width: 358,
      height: 50,
      x: 16,
      y: 980,
      toJSON: () => ({}),
    });

    // Advance to Step 3 (reports-filter)
    fireEvent.click(screen.getByTestId('tour-next-btn'));
    fireEvent.click(screen.getByTestId('tour-next-btn'));

    await waitFor(() => {
      expect(filterEl!.scrollIntoView).toHaveBeenCalledWith(
        expect.objectContaining({ block: 'center' })
      );
    });
  });

  it('clamps spotlight and popover layout inside narrow mobile viewports without overflow', () => {
    // Bottom navigation target on narrow 320x568 screen
    const bottomLayout = computeTourLayout({
      targetRect: { top: 498, left: 0, right: 320, bottom: 568, width: 320, height: 70 },
      viewport: { width: 320, height: 568 },
      popoverSize: { width: 296, height: 220 },
      preferredPlacement: 'top',
      borderRadius: 20,
    });

    expect(bottomLayout.popover.placement).toBe('top');
    expect(bottomLayout.popover.left).toBeGreaterThanOrEqual(12);
    expect(bottomLayout.popover.left + bottomLayout.popover.width).toBeLessThanOrEqual(308);
    expect(bottomLayout.popover.top).toBeGreaterThanOrEqual(12);
    expect(bottomLayout.popover.top + 220).toBeLessThanOrEqual(bottomLayout.spotlight.top);

    // Top-right corner target (Settings icon)
    const topRightLayout = computeTourLayout({
      targetRect: { top: 10, left: 330, right: 374, bottom: 54, width: 44, height: 44 },
      viewport: { width: 390, height: 844 },
      popoverSize: { width: 360, height: 220 },
      preferredPlacement: 'bottom',
      borderRadius: 9999,
    });

    expect(topRightLayout.popover.placement).toBe('bottom');
    expect(topRightLayout.popover.left + topRightLayout.popover.width).toBeLessThanOrEqual(378);
    expect(topRightLayout.popover.top).toBeGreaterThanOrEqual(
      topRightLayout.spotlight.top + topRightLayout.spotlight.height
    );
  });
});
