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

function renderReportPage(initialEntry = '/report') {
  return render(
    <ThemeProvider>
      <I18nProvider>
        <AppProvider>
          <MemoryRouter initialEntries={[initialEntry]}>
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
          zone_code: 'MA-CAS-008',
          city_key: 'zones.cities.casablanca',
          name_key: 'zones.names.maarif',
          center: [33.588, -7.632],
          polygon: [],
          report_count: 5,
          latest_report_at: null,
          dominant_time_bucket: null,
          category_counts: { theft: 2, harassment: 1, suspicious_activity: 1, other: 1 },
        },
        {
          id: 'z_cas_anfa',
          zone_code: 'MA-CAS-002',
          city_key: 'zones.cities.casablanca',
          name_key: 'zones.names.anfa',
          center: [33.5812, -7.6848],
          polygon: [],
          report_count: 6,
          latest_report_at: null,
          dominant_time_bucket: null,
          category_counts: { theft: 3, harassment: 2, suspicious_activity: 1, other: 0 },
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
      features: [],
    });
    vi.spyOn(api, 'getStreetsGeoJson').mockResolvedValue({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {
            id: 'st_cas_boulevard_abdelmoumen',
            name_fr: 'Boulevard Abdelmoumen',
            name_ar: 'شارع عبد المومن',
            neighborhood_id: 'z_cas_maarif',
          },
          geometry: {
            type: 'LineString',
            coordinates: [
              [-7.625, 33.578],
              [-7.626, 33.57],
            ],
          },
        },
      ],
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

  it('updates area_type and area_id when user selects a different neighborhood after street query param', async () => {
    seedSession(true);
    const submitSpy = vi.spyOn(api, 'submitReport').mockResolvedValue({
      id: 'rep_test_1',
      zone_id: 'z_cas_anfa',
      area_type: 'neighborhood',
      area_id: 'z_cas_anfa',
      incident_type: 'theft',
      time_bucket: 'evening',
      is_anonymous: true,
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 86_400_000).toISOString(),
      status: 'active',
      confirm_count: 1,
      dispute_count: 0,
      user_vote: null,
    });

    renderReportPage('/report?areaType=street&areaId=st_cas_boulevard_abdelmoumen&zoneId=z_cas_maarif');
    await advanceToStep2();

    const searchInput = screen.getByPlaceholderText(/search a street/i);
    fireEvent.change(searchInput, { target: { value: 'Anfa' } });

    const anfaSuggestion = await screen.findByRole('button', { name: /anfa/i });
    fireEvent.click(anfaSuggestion);

    fireEvent.click(screen.getByRole('button', { name: /next/i }));

    const eveningBtn = await screen.findByRole('radio', { name: /evening/i });
    fireEvent.click(eveningBtn);
    fireEvent.click(screen.getByRole('button', { name: /submit report/i }));

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          zone_id: 'z_cas_anfa',
          area_type: 'neighborhood',
          area_id: 'z_cas_anfa',
          incident_type: 'theft',
          time_bucket: 'evening',
        })
      );
    });
  });
});
