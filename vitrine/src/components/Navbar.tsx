import React, { useState } from 'react';
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react';
import type { Lang, TranslationContent } from '../i18n/translations';
import { AminLogo } from './AminLogo';

interface NavbarProps {
  t: TranslationContent['nav'];
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  theme: 'light' | 'dark';
  onThemeToggle: () => void;
}

const LANGS: Array<{ id: Lang; label: string }> = [
  { id: 'fr', label: 'FR' },
  { id: 'en', label: 'EN' },
  { id: 'ar', label: 'AR' },
];

export const Navbar: React.FC<NavbarProps> = ({
  t,
  lang,
  onLangChange,
  theme,
  onThemeToggle,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: '#features', label: t.features },
    { href: '#safety', label: t.safety },
    { href: '#privacy', label: t.privacy },
    { href: '#faq', label: t.faq },
  ];

  return (
    <header className="frosted-nav sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: AMIN Logo + Wordmark */}
        <a
          href="#top"
          className="inline-flex min-h-[44px] items-center gap-2.5 rounded-[12px] px-1 text-start"
        >
          <AminLogo size={36} />
          <span className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)]">
            AMIN
          </span>
        </a>

        {/* Center Navigation Links (Desktop) */}
        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="inline-flex min-h-[44px] items-center rounded-full px-3.5 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Compact FR / EN / AR Switcher */}
          <div
            role="group"
            aria-label="Language"
            className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
          >
            {LANGS.map((item) => {
              const active = lang === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onLangChange(item.id)}
                  aria-pressed={active}
                  className={`min-h-[34px] min-w-[36px] cursor-pointer rounded-full px-2.5 text-xs font-bold transition-colors duration-150 active:scale-[0.97] ${
                    active
                      ? 'bg-[var(--brand-primary)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Light / Dark Toggle */}
          <button
            type="button"
            onClick={onThemeToggle}
            aria-label={theme === 'dark' ? t.themeLight : t.themeDark}
            title={theme === 'dark' ? t.themeLight : t.themeDark}
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] active:scale-[0.97]"
          >
            {theme === 'dark' ? (
              <Sun className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Moon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>

          {/* Primary Full-Pill CTA (Desktop / Tablet) */}
          <a
            href="#install"
            className="hidden min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--brand-primary)] px-4 text-sm font-semibold text-white transition-all duration-150 hover:bg-[var(--brand-hover)] active:scale-[0.97] sm:inline-flex"
          >
            <span>{t.openApp}</span>
            <ArrowUpRight className="h-4 w-4 rtl-mirror" strokeWidth={2} aria-hidden="true" />
          </a>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t.menuClose : t.menuOpen}
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-[12px] px-3 text-base font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                {link.label}
              </a>
            ))}
            <a
              href="#install"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full bg-[var(--brand-primary)] px-5 text-sm font-semibold text-white"
            >
              <span>{t.openApp}</span>
              <ArrowUpRight className="h-4 w-4 rtl-mirror" strokeWidth={2} aria-hidden="true" />
            </a>
          </div>
        </nav>
      )}
    </header>
  );
};
