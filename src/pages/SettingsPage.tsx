import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as m from 'motion/react-m';
import {
  Download,
  Globe,
  HelpCircle,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { useTheme } from '../context/ThemeContext';
import { useApp } from '../context/AppContext';
import { useOptionalTour } from '../context/TourContext';
import { api } from '../services/api';
import { storage } from '../services/storage';
import type { Language, ThemePreference } from '../types';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { toast } from '../components/ui/Toast';
import { ConsentToggle } from '../components/domain/ConsentToggle';
import { EmergencyContactsManager } from '../components/domain/EmergencyContactsManager';
import { PrivacyPolicySheet } from '../components/domain/PrivacyPolicySheet';
import { cn } from '../lib/cn';
import { shareJsonFile } from '../lib/native';

const LANGUAGES: Language[] = ['fr', 'en', 'ar'];
const THEMES: Array<{
  value: ThemePreference;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { value: 'system', icon: Monitor },
  { value: 'light', icon: Sun },
  { value: 'dark', icon: Moon },
];

export const SettingsPage: React.FC = () => {
  const { language, setLanguage, t } = useI18n();
  const { theme, setTheme } = useTheme();
  const { session, updateSession, deleteAllData } = useApp();
  const tour = useOptionalTour();
  const navigate = useNavigate();

  const [policyOpen, setPolicyOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleLanguageChange = (next: Language) => {
    setLanguage(next);
    void updateSession({ language: next }).catch(() => {});
  };

  const handleThemeChange = (next: ThemePreference) => {
    setTheme(next);
    void updateSession({ theme: next }).catch(() => {});
  };

  const handleExport = async () => {
    try {
      const payload = await api.exportMyData();
      const json = JSON.stringify(payload, null, 2);
      const filename = `amin-export-${new Date().toISOString().slice(0, 10)}.json`;
      // Native builds have no reliable <a download> path: share the file instead.
      const shared = await shareJsonFile(filename, json, t('settings.exportSuccessToast'));
      if (!shared) {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }
      toast.success(t('settings.exportSuccessToast'));
    } catch {
      toast.error(t('common.errorDesc'));
    }
  };

  const handleDeleteAll = async () => {
    setBusy(true);
    try {
      await deleteAllData();
      setDeleteConfirmOpen(false);
      toast.success(t('settings.deletedToast'));
    } catch {
      toast.error(t('common.errorDesc'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 px-4 py-4">
      <h1 className="font-display text-[1.375rem] font-bold text-[var(--text-primary)]">
        {t('settings.title')}
      </h1>

      {/* Group 1: Preferences (Language + Theme) */}
      <Card className="flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-2">
          <h2 className="flex items-center gap-2 font-display text-[0.9375rem] font-bold text-[var(--text-primary)]">
            <Globe className="h-4 w-4 text-[var(--brand-accent)]" aria-hidden="true" />
            <span>{t('settings.languageSection')}</span>
          </h2>
          <div className="grid grid-cols-3 gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
            {LANGUAGES.map((code) => {
              const active = language === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleLanguageChange(code)}
                  aria-pressed={active}
                  className={cn(
                    'relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[var(--radius-sm)] px-2 py-1.5 text-[0.8125rem] font-semibold transition-colors cursor-pointer',
                    active
                      ? 'text-[var(--primary-ink)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {active && (
                    <m.span
                      layoutId="amin-settings-lang-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-[var(--radius-sm)] bg-[var(--primary)] shadow-xs"
                    />
                  )}
                  <span className="relative z-10 truncate font-bold">{t(`languages.${code}`)}</span>
                  <span className="font-mono-tabular relative z-10 text-[0.75rem] opacity-85">
                    {t(`languages.short.${code}`)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3.5">
          <h2 className="font-display text-[0.9375rem] font-bold text-[var(--text-primary)]">
            {t('settings.themeSection')}
          </h2>
          <div className="grid grid-cols-3 gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
            {THEMES.map(({ value, icon: Icon }) => {
              const active = theme === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => handleThemeChange(value)}
                  aria-pressed={active}
                  className={cn(
                    'relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-[var(--radius-sm)] px-2 py-1.5 text-[0.8125rem] font-semibold transition-colors cursor-pointer',
                    active
                      ? 'text-[var(--primary-ink)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {active && (
                    <m.span
                      layoutId="amin-settings-theme-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-[var(--radius-sm)] bg-[var(--primary)] shadow-xs"
                    />
                  )}
                  <Icon className="relative z-10 h-4 w-4" aria-hidden="true" />
                  <span className="relative z-10 font-bold">{t(`themes.${value}`)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Group 2: Safety & Contacts */}
      <section className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 font-display text-[1rem] font-bold text-[var(--text-primary)]">
          <Users className="h-4 w-4 text-[var(--brand-accent)]" aria-hidden="true" />
          <span>{t('settings.contactsSection')}</span>
        </h2>
        <EmergencyContactsManager />
        {session && (
          <ConsentToggle
            checked={session.notifications.zone_updates}
            onCheckedChange={(checked) =>
              void updateSession({
                notifications: { ...session.notifications, zone_updates: checked },
              })
            }
            label={t('settings.notifZones')}
            description={t('settings.notifZonesDesc')}
          />
        )}
      </section>

      {/* Group 3: Privacy & Help */}
      {session && (
        <section className="flex flex-col gap-2.5">
          <h2 className="flex items-center gap-2 font-display text-[1rem] font-bold text-[var(--text-primary)]">
            <ShieldCheck className="h-4 w-4 text-[var(--brand-accent)]" aria-hidden="true" />
            <span>{t('settings.privacySection')}</span>
          </h2>
          <ConsentToggle
            checked={session.location_consent}
            onCheckedChange={(checked) =>
              void updateSession({
                location_consent: checked,
                consent_updated_at: new Date().toISOString(),
              })
            }
            label={t('settings.locationConsentLabel')}
            description={t('settings.locationConsentDesc')}
          />

          <div className="grid grid-cols-1 gap-2">
            <Button variant="outline" size="md" fullWidth onClick={() => setPolicyOpen(true)}>
              {t('settings.viewPolicyBtn')}
            </Button>
            <Button
              variant="secondary"
              size="md"
              fullWidth
              data-testid="settings-take-tour-btn"
              onClick={() => {
                if (tour) {
                  tour.startTour();
                } else {
                  storage.setTourCompleted(false);
                  navigate('/');
                }
              }}
            >
              <HelpCircle className="h-4 w-4 text-[var(--brand-accent)]" aria-hidden="true" />
              <span>{t('tour.takeTourBtn')}</span>
            </Button>
            <Button variant="ghost" size="md" fullWidth onClick={() => navigate('/onboarding')}>
              {t('settings.replayOnboardingBtn')}
            </Button>
          </div>
        </section>
      )}

      {/* Group 4: Data & Danger Zone */}
      <section className="flex flex-col gap-2.5">
        <h2 className="font-display text-[1rem] font-bold text-[var(--text-primary)]">
          {t('settings.dataSection')}
        </h2>
        <Card className="flex flex-col gap-3 p-4">
          <div>
            <Button variant="secondary" size="lg" fullWidth onClick={() => void handleExport()}>
              <Download className="h-4 w-4 text-[var(--brand-accent)]" aria-hidden="true" />
              <span>{t('settings.exportBtn')}</span>
            </Button>
            <p className="mt-1.5 text-[0.875rem] text-[var(--text-secondary)]">
              {t('settings.exportDesc')}
            </p>
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-3">
            <Button
              variant="alert"
              size="lg"
              fullWidth
              onClick={() => setDeleteConfirmOpen(true)}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>{t('settings.deleteBtn')}</span>
            </Button>
            <p className="mt-1.5 text-[0.875rem] text-[var(--text-secondary)]">
              {t('settings.deleteDesc')}
            </p>
          </div>
        </Card>
      </section>

      <p className="font-mono-tabular pb-2 text-center text-[0.8125rem] text-[var(--text-muted)]">
        {t('settings.appVersion')}
      </p>

      <PrivacyPolicySheet open={policyOpen} onOpenChange={setPolicyOpen} />

      <ConfirmModal
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title={t('settings.deleteConfirmTitle')}
        description={t('settings.deleteConfirmDesc')}
        confirmLabel={t('settings.deleteConfirmBtn')}
        cancelLabel={t('common.cancel')}
        confirmVariant="alert"
        loading={busy}
        onConfirm={handleDeleteAll}
      />
    </div>
  );
};
