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
            style={{ background: 'linear-gradient(135deg, #1E1478 0%, #4C1D95 55%, #7C3AED 100%)' }}
          >
            <svg width="22" height="22" viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <path
                d="M32 10L50 15.5V31.5C50 43.2 42.2 51.8 32 56C25.2 53.2 19.6 48.1 16.5 41.5L20.8 39.2C23.2 44.3 27.2 48.1 32 50.3C39.2 47 44.5 40.1 44.5 31.5V19.6L32 15.8L19.5 19.6V31.5C19.5 33.4 19.8 35.2 20.3 36.9L15.4 39.5C14.5 37 14 34.3 14 31.5V15.5L32 10Z"
                fill="#FFFFFF"
              />
              <path
                d="M32 21L43.5 39.2L39.1 41.8L32 30.2L21.5 46.8L17.4 43.8L32 21Z"
                fill="#FFFFFF"
              />
              <path
                d="M32 34.5L37.5 43.5L32 40.4L26.5 43.5L32 34.5Z"
                fill="#FFFFFF"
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
