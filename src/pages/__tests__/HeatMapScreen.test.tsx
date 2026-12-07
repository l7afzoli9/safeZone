import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { FeatureCollection, LineString, Polygon } from 'geojson';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  AreaAggregate,
  NeighborhoodProperties,
  StreetProperties,
  Zone,
} from '../../types';
import { AppProvider } from '../../context/AppContext';
import { ThemeProvider } from '../../context/ThemeContext';
import { I18nProvider } from '../../i18n';
import { api } from '../../services/api';
import { HeatMapScreen } from '../HeatMapScreen';

vi.mock('../../components/domain/heatmap/AreaLayer', () => ({
  AreaLayer: ({
    children,
    topStartOverlay,
  }: {
    children?: React.ReactNode;
    topStartOverlay?: React.ReactNode;
  }) => (
    <div data-testid="mock-area-layer">
      <div>{topStartOverlay}</div>
      {children}
    </div>
  ),
}));

const makeZone = (
  id: string,
  nameKey: string,
  center: [number, number]
): Zone => ({
  id,
  zone_code: id.toUpperCase(),
  city_key: 'zones.cities.casablanca',
  name_key: nameKey,
  center,
  polygon: [center],
  report_count: 6,
  latest_report_at: null,
  dominant_time_bucket: 'evening',
  category_counts: {
    theft: 3,
    harassment: 2,
    suspicious_activity: 1,
    other: 0,
  },
});

const SAMPLE_ZONES: Zone[] = [
  makeZone('anfa', 'zones.names.anfa', [33.595, -7.665]),
  makeZone('maarif', 'zones.names.maarif', [33.582, -7.634]),
  makeZone('mers_sultan', 'zones.names.mersSultan', [33.575, -7.61]),
  makeZone('sidi_bernoussi', 'zones.names.sidiBernoussi', [33.615, -7.495]),
];

const EMPTY_NEIGHBORHOODS: FeatureCollection<Polygon, NeighborhoodProperties> = {
  type: 'FeatureCollection',
  features: [],
};

const EMPTY_STREETS: FeatureCollection<LineString, StreetProperties> = {
  type: 'FeatureCollection',
  features: [],
};

const SAMPLE_STATS: AreaAggregate[] = [
  {
    area_type: 'neighborhood',
    area_id: 'anfa',
    window: '30d',
    time_bucket: 'all',
    below_threshold: false,
    report_count: 6,
    distinct_reporters: 6,
    last_report_at: null,
    by_type: { theft: 3, harassment: 2, suspicious: 1, other: 0 },
    by_time: { morning: 1, afternoon: 1, evening: 3, night: 1 },
  },
];

function renderHeatMap() {
  return render(
    <ThemeProvider>
      <I18nProvider>
        <AppProvider>
          <MemoryRouter>
            <HeatMapScreen />
          </MemoryRouter>
        </AppProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

describe('HeatMapScreen route corridor & filter stability', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('amin_language', 'en');
    vi.restoreAllMocks();
    vi.spyOn(api, 'getSession').mockResolvedValue({
      pseudonym: 'amin_7f4a',
      onboarding_completed: true,
      location_consent: false,
      consent_updated_at: null,
      language: 'en',
      theme: 'system',
      notifications: { zone_updates: false },
      rate_limit: { recent_report_timestamps: [], max_reports_per_hour: 3 },
    });
    vi.spyOn(api, 'getZones').mockResolvedValue({
      min_display_threshold: 5,
      window_days: 14,
      zones: SAMPLE_ZONES,
    });
    vi.spyOn(api, 'getNeighborhoodsGeoJson').mockResolvedValue(EMPTY_NEIGHBORHOODS);
    vi.spyOn(api, 'getStreetsGeoJson').mockResolvedValue(EMPTY_STREETS);
    vi.spyOn(api, 'getRoutePresets').mockResolvedValue([]);
    vi.spyOn(api, 'getAreaStats').mockResolvedValue(SAMPLE_STATS);
  });

  it('builds a geometric corridor route and exposes an explicit Google Maps link without popup window.open', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    renderHeatMap();

    const planBtn = await screen.findByRole('button', { name: /plan a route/i });
    fireEvent.click(planBtn);

    const originSelect = await screen.findByLabelText(/starting area/i);
    const destSelect = screen.getByLabelText(/destination area/i);

    fireEvent.change(originSelect, { target: { value: 'anfa' } });
    fireEvent.change(destSelect, { target: { value: 'mers_sultan' } });
    fireEvent.click(screen.getByRole('button', { name: /show in map/i }));

    expect(openSpy).not.toHaveBeenCalled();

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Traversed areas')).toBeInTheDocument();
    expect(within(dialog).getByText('Maârif')).toBeInTheDocument();
    expect(within(dialog).queryByText('Sidi Bernoussi')).not.toBeInTheDocument();

    const gmapsLink = within(dialog).getByRole('link', { name: /open in google maps/i });
    expect(gmapsLink).toHaveAttribute('target', '_blank');
    expect(gmapsLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(gmapsLink).toHaveAttribute(
      'href',
      'https://www.google.com/maps/dir/?api=1&origin=33.595,-7.665&destination=33.575,-7.61&travelmode=walking'
    );
  });

  it('keeps the map canvas mounted while switching time filters', async () => {
    let resolveReload!: (value: AreaAggregate[]) => void;
    const statsSpy = vi
      .spyOn(api, 'getAreaStats')
      .mockResolvedValueOnce(SAMPLE_STATS)
      .mockResolvedValueOnce(SAMPLE_STATS)
      .mockImplementation(
        () =>
          new Promise<AreaAggregate[]>((resolve) => {
            resolveReload = resolve;
          })
      );

    renderHeatMap();
    await screen.findByTestId('mock-area-layer');

    const filterToggle = screen.getByRole('button', {
      name: /filter by duration and time of day/i,
    });
    fireEvent.click(filterToggle);

    const morningBtn = await screen.findByRole('button', { name: /morning/i });
    fireEvent.click(morningBtn);

    await waitFor(() => expect(statsSpy.mock.calls.length).toBeGreaterThanOrEqual(3));
    expect(screen.getByTestId('mock-area-layer')).toBeInTheDocument();

    resolveReload([]);
    await waitFor(() => expect(screen.getByTestId('mock-area-layer')).toBeInTheDocument());
  });
});
