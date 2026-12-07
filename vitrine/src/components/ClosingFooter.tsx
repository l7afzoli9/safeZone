import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { Lang, TranslationContent } from '../i18n/translations';
import { AminLogo } from './AminLogo';

interface ClosingFooterProps {
  closingT: TranslationContent['closing'];
  footerT: TranslationContent['footer'];
  navT: TranslationContent['nav'];
  lang: Lang;
  onLangChange: (lang: Lang) => void;
}

export const ClosingFooter: React.FC<ClosingFooterProps> = ({
  closingT,
  footerT,
  navT,
  lang,
  onLangChange,
}) => {
  return (
    <div className="bg-[var(--bg-canvas)]">
      {/* Closing CTA Banner */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8">
        <div
          className="relative overflow-hidden rounded-[28px] p-8 text-white sm:p-12 lg:p-16"
          style={{ background: 'var(--hero-gradient)' }}
        >
          <div aria-hidden="true" className="hero-halftone pointer-events-none absolute inset-0" />
          <AminLogo
            variant="prism"
            size={220}
            className="pointer-events-none absolute -bottom-10 end-4 opacity-25 rtl-mirror sm:end-10"
          />

          <div className="relative z-10 max-w-2xl">
            <h2 className="font-display text-3xl font-bold leading-[1.08] tracking-[-0.03em] text-white sm:text-5xl">
              {closingT.headline}
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#D0D5F2] sm:text-lg">
              {closingT.lead}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#top"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#191252] transition-transform duration-150 ease-out active:scale-[0.97]"
              >
                <span>{closingT.primaryCta}</span>
                <ArrowUpRight className="h-4 w-4 rtl-mirror" strokeWidth={2} aria-hidden="true" />
              </a>

              <a
                href="#install"
                className="inline-flex min-h-[48px] items-center rounded-full border border-white/25 px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-white/10 active:scale-[0.97]"
              >
                {closingT.secondaryCta}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 border-t border-[var(--border-subtle)] pt-8 md:flex-row md:items-center">
          <div className="flex items-center gap-2.5">
            <AminLogo size={32} />
            <span className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)]">
              AMIN
            </span>
          </div>

          <nav aria-label="Footer" className="flex flex-wrap items-center gap-5 text-sm font-medium text-[var(--text-secondary)]">
            <a href="#features" className="hover:text-[var(--text-primary)]">
              {navT.features}
            </a>
            <a href="#safety" className="hover:text-[var(--text-primary)]">
              {navT.safety}
            </a>
            <a href="#privacy" className="hover:text-[var(--text-primary)]">
              {navT.privacy}
            </a>
            <a href="#faq" className="hover:text-[var(--text-primary)]">
              {navT.faq}
            </a>
          </nav>

          <div className="inline-flex w-fit items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
            {(['fr', 'en', 'ar'] as Lang[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onLangChange(id)}
                className={`min-h-[34px] min-w-[36px] cursor-pointer rounded-full px-2.5 text-xs font-bold transition-colors ${
                  lang === id
                    ? 'bg-[var(--brand-primary)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {id.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-col justify-between gap-2 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center">
          <p>{footerT.privacyNote}</p>
          <p>{footerT.attribution}</p>
        </div>
      </footer>
    </div>
  );
};
