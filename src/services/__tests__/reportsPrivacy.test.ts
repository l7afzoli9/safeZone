import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api';
import { storage } from '../storage';

describe('Report privacy & note removal', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      'amin_session',
      JSON.stringify({
        pseudonym: 'TestUser',
        onboarding_completed: true,
        location_consent: false,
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
    vi.restoreAllMocks();
  });

  it('submits reports with no note or note_key field', async () => {
    const created = await api.submitReport({
      zone_id: 'z_cas_maarif',
      incident_type: 'theft',
      time_bucket: 'evening',
    });

    expect('note' in created).toBe(false);
    expect('note_key' in created).toBe(false);

    const stored = storage.getUserReports();
    expect(stored).toHaveLength(1);
    expect('note' in stored[0]).toBe(false);
    expect('note_key' in stored[0]).toBe(false);
  });

  it('strips legacy note and note_key fields when reading or exporting localStorage reports', async () => {
    localStorage.setItem(
      'amin_user_reports',
      JSON.stringify([
        {
          id: 'rep_legacy_1',
          zone_id: 'z_cas_anfa',
          incident_type: 'harassment',
          time_bucket: 'night',
          note: 'Legacy free-text note that must be dropped',
          note_key: 'mockReports.rep_901',
          is_anonymous: true,
          created_at: '2026-11-24T15:20:00Z',
          expires_at: '2026-12-08T15:20:00Z',
          status: 'active',
          confirm_count: 1,
          dispute_count: 0,
        },
      ])
    );

    const reports = storage.getUserReports();
    expect(reports).toHaveLength(1);
    expect('note' in reports[0]).toBe(false);
    expect('note_key' in reports[0]).toBe(false);

    const exported = await api.exportMyData();
    expect(exported.submitted_reports).toHaveLength(1);
    expect('note' in exported.submitted_reports[0]).toBe(false);
    expect('note_key' in exported.submitted_reports[0]).toBe(false);
  });
});
