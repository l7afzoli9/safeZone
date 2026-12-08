import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { storage } from '../storage';

const seedSession = (maxPerHour = 5) => {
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
        max_reports_per_hour: maxPerHour,
      },
    })
  );
};

describe('privacy invariants (Law 09-08 data minimisation)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('uses a unique per-install identity and migrates the legacy shared constant', () => {
    const installId = storage.getInstallId();
    expect(installId).toMatch(/^amin_[a-z0-9]{8,32}$/i);
    expect(installId).not.toBe('amin_7f4a');
    // Stable across calls (same install keeps the same identity).
    expect(storage.getInstallId()).toBe(installId);
    // Legacy sessions are migrated on read, custom values are preserved.
    expect(storage.ensurePseudonym('amin_7f4a')).toBe(installId);
    expect(storage.ensurePseudonym('amin_customvalue')).toBe('amin_customvalue');
  });

  it('never loads the shared seed pseudonym from the session seed', async () => {
    localStorage.setItem('amin_language', 'en');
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

    const loaded = await api.getSession();
    expect(loaded.pseudonym).not.toBe('amin_7f4a');
    expect(loaded.pseudonym).toMatch(/^amin_/);
    expect(storage.getSession()?.pseudonym).toBe(loaded.pseudonym);
  });

  it('drops exact coordinates for reports in a mapped city', async () => {
    seedSession();

    const created = await api.submitReport({
      zone_id: 'z_cas_maarif',
      area_type: 'neighborhood',
      area_id: 'z_cas_maarif',
      exact_lat: 33.580123,
      exact_lng: -7.609999,
      exact_location_label: 'Maârif',
      incident_type: 'theft',
      time_bucket: 'night',
    });

    expect(created.exact_lat).toBeNull();
    expect(created.exact_lng).toBeNull();

    const [stored] = storage.getUserReports();
    expect(stored.exact_lat).toBeNull();
    expect(stored.exact_lng).toBeNull();
    expect(stored.zone_id).toBe('z_cas_maarif');
  });

  it('rounds out-of-city coordinates to about 1 km and bounds the label', async () => {
    seedSession();

    const created = await api.submitReport({
      zone_id: 'z_world_custom',
      area_type: 'neighborhood',
      area_id: 'z_world_custom',
      exact_lat: 33.587654,
      exact_lng: -7.609876,
      exact_location_label: 'A'.repeat(300),
      incident_type: 'suspicious_activity',
      time_bucket: 'evening',
    });

    expect(created.exact_lat).toBe(33.59);
    expect(created.exact_lng).toBe(-7.61);
    expect(created.exact_location_label).toHaveLength(120);
  });
  it('does not crash on below-threshold backend rows with null aggregates', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        min_reports: 5,
        areas: [{
          area_type: 'neighborhood',
          area_id: 'z_cas_low',
          time_bucket: 'morning',
          window: '30d',
          below_threshold: true,
          report_count: null,
          distinct_reporters: null,
          last_report_at: null,
          by_type: null,
        }],
      }),
    } as Response);

    const stats = await api.getAreaStats({ type: 'neighborhood', timeBucket: 'all', window: '30d' });
    expect(stats).toHaveLength(1);
    expect(stats[0].below_threshold).toBe(true);
    expect(stats[0].report_count).toBeNull();
  });

});
