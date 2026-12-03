import React, { useEffect, useState } from 'react';
import { Check, ChevronRight, Globe } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../i18n';
import { cn } from '../../lib/cn';
import { normalizeLocale } from '../../services/storage';
import type { Language } from '../../types';
import { Button } from '../ui/Button';

interface LanguageChoice {
  code: Language;
  nativeName: string;
  nativeCaption: string;
  shortCode: string;
  dir: 'ltr' | 'rtl';
}

const LANGUAGE_CHOICES: readonly LanguageChoice[] = [
  {
    code: 'fr',
    nativeName: 'Français',
    nativeCaption: 'Continuer en français',
    shortCode: 'FR',
    dir: 'ltr',
  },
  {
    code: 'en',
    nativeName: 'English',
    nativeCaption: 'Continue in English',
    shortCode: 'EN',
    dir: 'ltr',
  },
  {
    code: 'ar',
    nativeName: 'العربية',
    nativeCaption: 'المتابعة بالعربية',
    shortCode: 'ع',
    dir: 'rtl',
  },
];

function detectPreferredInitialLanguage(fallback: Language): Language {
  if (typeof navigator === 'undefined') return fallback;
  const candidates =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language];
  for (const candidate of candidates) {
    const normalized = normalizeLocale(candidate);
    if (normalized) return normalized;
  }
  return fallback;
}

/**
 * First-launch language selection gate shown once before onboarding/dashboard
 * when no explicit language choice has been stored yet.
 */
export const FirstLaunchLanguageGate: React.FC = () => {
  const { language, dir, previewLanguage, confirmLanguage, t } = useI18n();
  const { updateSession } = useApp();
  const [selected, setSelected] = useState<Language>(() =>
    detectPreferredInitialLanguage(language)
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (selected !== language) {
      previewLanguage(selected);
    }
  }, [selected, language, previewLanguage]);

  const handleSelect = (code: Language) => {
    setSelected(code);
    previewLanguage(code);
  };

  const handleContinue = () => {
    if (submitting) return;
    setSubmitting(true);
    confirmLanguage(selected);
    void updateSession({ language: selected }).catch(() => {});
  };

  return (
    <div
      className="app-shell"
      dir={dir}
      data-testid="first-launch-language-gate"
      style={{ background: 'var(--onboarding-gradient)' }}
    >
      <main className="relative flex flex-1 flex-col justify-between gap-6 overflow-hidden px-5 py-8">
        {/* Subtle metallic orbital SVG accent */}
        <svg
          aria-hidden="true"
          viewBox="0 0 220 220"
          className="pointer-events-none absolute -end-16 -top-14 h-56 w-56 opacity-45"
          fill="none"
        >
          <circle cx="110" cy="110" r="90" stroke="var(--brand-accent)" strokeWidth="1" strokeDasharray="4 6" />
          <circle cx="110" cy="110" r="62" stroke="var(--primary)" strokeWidth="1.2" opacity="0.5" />
          <path
            d="M110 38L162 60V100C162 136 139 165 110 175C81 165 58 136 58 100V60L110 38Z"
            stroke="var(--brand-accent)"
            strokeWidth="1.4"
            fill="var(--brand-accent-soft)"
          />
        </svg>

        <div className="relative z-10 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2.5">
              <span
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] shadow-xs"
                style={{ background: 'linear-gradient(135deg, #1E1478 0%, #4C1D95 55%, #7C3AED 100%)' }}
              >
                <svg width="24" height="24" viewBox="0 0 64 64" fill="none" aria-hidden="true">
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
              <span className="font-display text-[1.25rem] font-bold text-[var(--text-primary)]">
                {t('app.name')}
              </span>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-[0.75rem] font-semibold text-[var(--text-secondary)] shadow-xs">
              <Globe className="h-3.5 w-3.5 text-[var(--brand-accent)]" aria-hidden="true" />
              <span>FR · EN · ع</span>
            </span>
          </div>

          <div className="mt-3 flex flex-col gap-2">
            <h1 className="font-display text-[1.5rem] font-bold leading-tight text-[var(--text-primary)]">
              {t('languagePrompt.title')}
            </h1>
            <p className="text-base leading-relaxed text-[var(--text-secondary)]">
              {t('languagePrompt.subtitle')}
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label={t('languages.switcherLabel')}
            className="mt-1 flex flex-col gap-3"
          >
            {LANGUAGE_CHOICES.map((opt) => {
              const active = selected === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  dir={opt.dir}
                  data-testid={`lang-option-${opt.code}`}
                  onClick={() => handleSelect(opt.code)}
                  className={cn(
                    'flex min-h-[68px] w-full items-center justify-between gap-3 rounded-[var(--radius-lg)] border px-4 py-3.5 text-start transition-all duration-150 cursor-pointer active:scale-[0.985]',
                    active
                      ? 'border-[var(--brand-accent)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] ring-2 ring-[var(--brand-accent)]/20'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)]'
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={cn(
                        'font-mono-tabular inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-[0.875rem] font-bold transition-colors',
                        active
                          ? 'bg-[var(--primary)] text-[var(--primary-ink)]'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                      )}
                    >
                      {opt.shortCode}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[1.0625rem] font-bold text-[var(--text-primary)]">
                        {opt.nativeName}
                      </div>
                      <div className="text-[0.875rem] text-[var(--text-secondary)]">
                        {opt.nativeCaption}
                      </div>
                    </div>
                  </div>

                  <span
                    aria-hidden="true"
                    className={cn(
                      'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors',
                      active
                        ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-ink)]'
                        : 'border-[var(--border-strong)] bg-transparent'
                    )}
                  >
                    {active && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <Button
          type="button"
          variant="primary"
          size="lg"
          fullWidth
          disabled={submitting}
          onClick={handleContinue}
          data-testid="lang-continue-btn"
          className="relative z-10"
        >
          <span>{t('languagePrompt.continueBtn')}</span>
          <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        </Button>
      </main>
    </div>
  );
};
