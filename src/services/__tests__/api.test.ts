import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MIN_REPORTS } from '../../constants/safety';
import { api, RateLimitError } from '../api';
import { storage } from '../storage';

describe('api service layer: threshold gating, rate limiting & Law 09-08 export/delete', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    localStorage.setItem(
      'amin_session',
      JSON.stringify({
        pseudonym: 'amin_test',
        onboarding_completed: true,
        location_consent: false,
        consent_updated_at: null,
        language: 'en',
        theme: 'light',
        notifications: { zone_updates: false },
        rate_limit: {
          recent_report_timestamps: [],
          max_reports_per_hour: 2,
        },
      })
    );
  });

  it('suppresses area counts whenever report_count < MIN_REPORTS or distinct_reporters < MIN_REPORTS', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        min_reports: MIN_REPORTS,
        areas: [
          {
            area_type: 'neighborhood',
            area_id: 'z_cas_low',
            time_bucket: 'morning',
            window: '30d',
            report_count: 3,
            distinct_reporters: 3,
            last_report_at: '2026-12-01T10:00:00Z',
            by_type: { theft: 2, harassment: 1, suspicious: 0, other: 0 },
          },
          {
            area_type: 'neighborhood',
            area_id: 'z_cas_single_reporter_repeat',
            time_bucket: 'morning',
            window: '30d',
            report_count: 3,
            distinct_reporters: 1,
            last_report_at: '2026-12-01T10:00:00Z',
            by_type: { theft: 3, harassment: 0, suspicious: 0, other: 0 },
          },
          {
            area_type: 'neighborhood',
            area_id: 'z_cas_single_reporter_repeat',
            time_bucket: 'evening',
            window: '30d',
            report_count: 3,
            distinct_reporters: 1,
            last_report_at: '2026-12-01T19:00:00Z',
            by_type: { theft: 3, harassment: 0, suspicious: 0, other: 0 },
          },
          {
            area_type: 'neighborhood',
            area_id: 'z_cas_valid',
            time_bucket: 'evening',
            window: '30d',
            report_count: 6,
            distinct_reporters: 5,
            last_report_at: '2026-12-01T19:00:00Z',
            by_type: { theft: 3, harassment: 1, suspicious: 1, other: 1 },
          },
        ],
      }),
    } as Response);

    const stats = await api.getAreaStats({
      type: 'neighborhood',
      timeBucket: 'all',
      window: '30d',
    });

    const low = stats.find((s) => s.area_id === 'z_cas_low');
    expect(low?.below_threshold).toBe(true);
    expect(low?.report_count).toBeNull();
    expect(low?.by_type).toBeNull();
    expect(low?.by_time).toBeNull();

    const singleRepeat = stats.find((s) => s.area_id === 'z_cas_single_reporter_repeat');
    expect(singleRepeat?.below_threshold).toBe(true);
    expect(singleRepeat?.report_count).toBeNull();

    const valid = stats.find((s) => s.area_id === 'z_cas_valid');
    expect(valid?.below_threshold).toBe(false);
    expect(valid?.report_count).toBe(6);
  });

  it('enforces hourly rate limits on submitReport', async () => {
    await api.submitReport({
      zone_id: 'z_cas_maarif',
      incident_type: 'theft',
      time_bucket: 'morning',
    });
    await api.submitReport({
      zone_id: 'z_cas_maarif',
      incident_type: 'other',
      time_bucket: 'evening',
    });

    await expect(
      api.submitReport({
        zone_id: 'z_cas_maarif',
        incident_type: 'harassment',
        time_bucket: 'night',
      })
    ).rejects.toBeInstanceOf(RateLimitError);
  });

  it('exports complete Law 09-08 local data and deletes all user state cleanly', async () => {
    storage.setSafetyContacts([{ id: 'c1', name: 'Nadia', phone: '+212612345678' }]);
    storage.setPoiLayers({ hospital: true, mosque: true, church: false });
    storage.addRecentPathZoneIds(['z_cas_maarif']);
    storage.addRecentPlace({ zoneId: 'z_cas_maarif' });
    await api.voteReport('rep_901', 'confirm');
    await api.submitReport({
      zone_id: 'z_cas_maarif',
      incident_type: 'theft',
      time_bucket: 'evening',
    });
    await api.submitStationFlag({
      station_id: null,
      flag_type: 'missing',
      city: 'Casablanca',
      note: 'New station',
      approx_lat: 33.58,
      approx_lng: -7.63,
    });

    const exported = await api.exportMyData();
    expect(exported.safety_contacts).toHaveLength(1);
    expect(exported.submitted_reports).toHaveLength(1);
    expect(exported.report_votes).toEqual({ rep_901: 'confirm' });
    expect(exported.recent_paths).toEqual(['z_cas_maarif']);
    expect(exported.recent_places_5d).toHaveLength(1);
    expect(exported.station_flags).toHaveLength(1);
    expect(exported.poi_layers).toEqual({ hospital: true, mosque: true, church: false });

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        pseudonym: 'amin_7f4a',
        onboarding_completed: false,
        location_consent: false,
        consent_updated_at: null,
        language: 'fr',
        theme: 'system',
        notifications: { zone_updates: false },
        rate_limit: { recent_report_timestamps: [], max_reports_per_hour: 3 },
      }),
    } as Response);

    const clean = await api.deleteMyData();
    expect(clean.location_consent).toBe(false);
    expect(storage.getSafetyContacts()).toEqual([]);
    expect(storage.getUserReports()).toEqual([]);
  });
});
