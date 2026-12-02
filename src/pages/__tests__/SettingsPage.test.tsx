import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../context/AppContext';
import { ThemeProvider } from '../../context/ThemeContext';
import { I18nProvider } from '../../i18n';
import { api } from '../../services/api';
import { storage } from '../../services/storage';
import { SettingsPage } from '../SettingsPage';

function renderSettings() {
  return render(
    <ThemeProvider>
      <I18nProvider>
        <AppProvider>
          <MemoryRouter>
            <SettingsPage />
          </MemoryRouter>
        </AppProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

describe('SettingsPage controls, JSON export & delete-all flow', () => {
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
      zones: [],
    });
  });

  it('switches languages and themes and persists choices', async () => {
    renderSettings();

    const arBtn = await screen.findByRole('button', { name: /العربية/i });
    fireEvent.click(arBtn);
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');

    const enBtn = screen.getByRole('button', { name: /English/i });
    fireEvent.click(enBtn);
    expect(document.documentElement).toHaveAttribute('lang', 'en');
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');

    fireEvent.click(screen.getByRole('button', { name: /Dark/i }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(storage.getTheme()).toBe('dark');
  });

  it('exports JSON data and deletes all user data after confirmation', async () => {
    storage.setSafetyContacts([{ id: 'c1', name: 'Amina', phone: '+212612345678' }]);
    const createObjUrl = vi.fn(() => 'blob:amin-export');
    const revokeObjUrl = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjUrl });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjUrl });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const deleteSpy = vi.spyOn(api, 'deleteMyData').mockImplementation(async () => {
      storage.clearAllUserData();
      return {
        pseudonym: 'amin_7f4a',
        onboarding_completed: true,
        location_consent: false,
        consent_updated_at: null,
        language: 'en',
        theme: 'system',
        notifications: { zone_updates: false },
        rate_limit: { recent_report_timestamps: [], max_reports_per_hour: 3 },
      };
    });

    renderSettings();

    const exportBtn = await screen.findByRole('button', { name: /export my data/i });
    fireEvent.click(exportBtn);

    await waitFor(() => {
      expect(createObjUrl).toHaveBeenCalledTimes(1);
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(revokeObjUrl).toHaveBeenCalledWith('blob:amin-export');
    });

    fireEvent.click(screen.getByRole('button', { name: /delete my data/i }));
    const confirmBtn = await screen.findByRole('button', { name: /delete everything/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledTimes(1);
      expect(storage.getSafetyContacts()).toEqual([]);
    });
  });
});
