import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../context/AppContext';
import { ThemeProvider } from '../../context/ThemeContext';
import { I18nProvider } from '../../i18n';
import { api } from '../../services/api';
import { ReportIncidentPage } from '../ReportIncidentPage';

const originalGeolocation = Object.getOwnPropertyDescriptor(navigator, 'geolocation');

function seedSession(locationConsent: boolean) {
  localStorage.setItem('amin_language', 'en');
  localStorage.setItem(
    'amin_session',
    JSON.stringify({
      pseudonym: 'TestUser',
      onboarding_completed: true,
      location_consent: locationConsent,
      consent_updated_at: null,
      language: 'en',
      theme: 'light',
      notifications: { zone_updates: false },
      rate_limit: {
        recent_report_timestamps: [],
        max_reports_per_hour: 5,
      },
    })
  );
}

function renderReportPage() {
  return render(
    <ThemeProvider>
      <I18nProvider>
        <AppProvider>
          <MemoryRouter initialEntries={['/report']}>
            <Routes>
              <Route path="/report" element={<ReportIncidentPage />} />
            </Routes>
          </MemoryRouter>
        </AppProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

async function advanceToStep2() {
  const theftRadio = await screen.findByRole('radio', { name: /theft/i });
  fireEvent.click(theftRadio);
  const nextBtn = screen.getByRole('button', { name: /next|continue/i });
  fireEvent.click(nextBtn);
  await screen.findByRole('button', { name: /estimate my current neighborhood/i });
}

describe('ReportIncidentPage zone detection consent & note removal', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.spyOn(api, 'getZones').mockResolvedValue({
      min_display_threshold: 5,
      window_days: 30,
      zones: [
        {
          id: 'z_cas_maarif',
          zone_code: 'CAS-MAA',
          city_key: 'casablanca',
          name_key: 'zones.z_cas_maarif',
          center: [33.588, -7.632],
          polygon: [],
          report_count: 5,
          latest_report_at: null,
          dominant_time_bucket: null,
          category_counts: { theft: 2, harassment: 1, suspicious_activity: 1, other: 1 },
        },
      ],
    });
    vi.spyOn(api, 'getReports').mockResolvedValue([]);
    vi.spyOn(api, 'getNeighborhoodsGeoJson').mockResolvedValue({
      type: 'FeatureCollection',
      features: [],
    });
    vi.spyOn(api, 'getStreetsGeoJson').mockResolvedValue({
      type: 'FeatureCollection',
      features: [],
    });
  });

  afterEach(() => {
    if (originalGeolocation) {
      Object.defineProperty(navigator, 'geolocation', originalGeolocation);
    }
  });

  it('does not call geolocation when consent is OFF, shows consent prompt, and calls geolocation after Allow', async () => {
    seedSession(false);
    const getCurrentPosition = vi.fn((success: PositionCallback) => {
      success({
        coords: {
          latitude: 33.588,
          longitude: -7.632,
          accuracy: 25,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
          toJSON: () => ({}),
        },
        timestamp: Date.now(),
        toJSON: () => ({}),
      } as GeolocationPosition);
    });
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    renderReportPage();
    await advanceToStep2();

    // No free-text note textarea anywhere
    expect(document.querySelector('textarea')).toBeNull();

    const detectBtn = screen.getByRole('button', { name: /estimate my current neighborhood/i });
    fireEvent.click(detectBtn);

    expect(getCurrentPosition).not.toHaveBeenCalled();

    // Consent prompt appears with Allow and Cancel
    const cancelBtn = await screen.findByRole('button', { name: /cancel/i });
    fireEvent.click(cancelBtn);
    expect(getCurrentPosition).not.toHaveBeenCalled();

    // Open again and click Allow
    fireEvent.click(detectBtn);
    const allowBtn = await screen.findByRole('button', { name: /allow/i });
    fireEvent.click(allowBtn);

    await waitFor(() => {
      expect(getCurrentPosition).toHaveBeenCalledTimes(1);
    });
  });

  it('calls geolocation directly when consent is ON', async () => {
    seedSession(true);
    const getCurrentPosition = vi.fn((_s: PositionCallback, error?: PositionErrorCallback) => {
      error?.({
        code: 1,
        message: 'Denied',
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      } as GeolocationPositionError);
    });
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    renderReportPage();
    await advanceToStep2();

    const detectBtn = screen.getByRole('button', { name: /estimate my current neighborhood/i });
    fireEvent.click(detectBtn);

    await waitFor(() => {
      expect(getCurrentPosition).toHaveBeenCalledTimes(1);
    });
  });
});
