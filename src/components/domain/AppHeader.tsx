import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { HelpCircle, Moon, Settings, Sun } from 'lucide-react';
import { useOptionalTour } from '../../context/TourContext';
import { useTheme } from '../../context/ThemeContext';
import { useI18n } from '../../i18n';
import { cn } from '../../lib/cn';

export const AppHeader: React.FC = () => {
  const { t } = useI18n();
  const { resolvedTheme, setTheme } = useTheme();
  const tour = useOptionalTour();
  const navigate = useNavigate();
  const location = useLocation();
  const isSettings = location.pathname === '/settings';
  const isOnboarding = location.pathname === '/onboarding';
  const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark';

  return (
    <header className="safe-pt sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-md">
      <div className="flex min-h-[58px] items-center justify-between gap-2 px-4 py-1.5">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex min-h-[44px] items-center gap-2.5 rounded-[var(--radius-md)] px-1 text-start cursor-pointer"
        >
          <span
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] shadow-xs"
            style={{ background: 'linear-gradient(135deg, #231A7A 0%, #5B4CF5 100%)' }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 2.5L4.5 5.8V11.6C4.5 16.5 7.7 20.9 12 22.2C16.3 20.9 19.5 16.5 19.5 11.6V5.8L12 2.5Z"
                stroke="#FFFFFF"
                strokeWidth="1.8"
                strokeLinejoin="round"
                fill="rgba(255,255,255,0.14)"
              />
              <path
                d="M9.5 12.1L11.3 13.9L15 10.1"
                stroke="#FFFFFF"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="font-display text-[1.1875rem] font-bold text-[var(--text-primary)]">
            {t('app.name')}
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTheme(nextTheme)}
            aria-label={`${t('settings.themeSection')}: ${t(`themes.${nextTheme}`)}`}
            title={t(`themes.${nextTheme}`)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Moon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>

          {tour && !isOnboarding && (
            <button
              type="button"
              onClick={tour.startTour}
              aria-label={t('tour.headerHelpAria')}
              title={t('tour.takeTourBtn')}
              data-testid="tour-header-trigger"
              className={cn(
                'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer',
                tour.isOpen
                  ? 'border-[var(--brand-accent)] bg-[var(--brand-accent-soft)] text-[var(--brand-accent-ink)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
              )}
            >
              <HelpCircle className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            data-tour="user-settings"
            onClick={() => navigate(isSettings ? '/' : '/settings')}
            aria-label={t('nav.settings')}
            aria-current={isSettings ? 'page' : undefined}
            className={cn(
              'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer',
              isSettings
                ? 'border-[var(--brand-accent)] bg-[var(--brand-accent-soft)] text-[var(--brand-accent-ink)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
            )}
          >
            <Settings className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
};
