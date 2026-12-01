import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Moon, Settings, Shield, Sun } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { useI18n } from '../../i18n';
import { cn } from '../../lib/cn';
import type { Language } from '../../types';

const HEADER_LANGS: Language[] = ['fr', 'en', 'ar'];

export const AppHeader: React.FC = () => {
  const { language, setLanguage, t } = useI18n();
  const { resolvedTheme, setTheme } = useTheme();
  const { session, updateSession } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const isSettings = location.pathname === '/settings';

  const handleLanguageSelect = (next: Language) => {
    setLanguage(next);
    if (session) {
      void updateSession({ language: next }).catch(() => {});
    }
  };

  const handleToggleTheme = () => {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (session) {
      void updateSession({ theme: next }).catch(() => {});
    }
  };

  return (
    <header className="safe-pt sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="flex min-h-[60px] items-center justify-between gap-2 px-3.5 py-2 sm:px-6">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex min-h-[44px] min-w-0 items-center gap-2.5 rounded-[var(--radius-sm)] px-1 text-start cursor-pointer"
        >
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-xs)] border border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-ink)]">
            <Shield className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <span className="flex min-w-0 items-baseline gap-2.5">
            <span className="font-editorial truncate text-[1.375rem] font-bold leading-none text-[var(--text-primary)]">
              {t('app.name')}
            </span>
            <span className="hidden border-s border-[var(--border-subtle)] ps-2.5 text-[0.75rem] font-medium tracking-wide text-[var(--text-muted)] sm:inline">
              {t('app.editionLabel')}
            </span>
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          <div
            role="group"
            aria-label={t('languages.switcherLabel')}
            className="inline-flex items-center overflow-hidden rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
          >
            {HEADER_LANGS.map((code) => {
              const active = language === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleLanguageSelect(code)}
                  aria-label={t(`languages.${code}`)}
                  aria-pressed={active}
                  className={cn(
                    'inline-flex min-h-[44px] min-w-[36px] items-center justify-center px-2 text-[0.75rem] font-bold transition-colors cursor-pointer',
                    active
                      ? 'bg-[var(--primary)] text-[var(--primary-ink)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {t(`languages.short.${code}`)}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={t('app.themeSwitchAria')}
            aria-pressed={resolvedTheme === 'dark'}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate(isSettings ? '/' : '/settings')}
            aria-label={t('nav.settings')}
            aria-current={isSettings ? 'page' : undefined}
            className={cn(
              'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border transition-colors cursor-pointer',
              isSettings
                ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary-soft-ink)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
            )}
          >
            <Settings className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
};
