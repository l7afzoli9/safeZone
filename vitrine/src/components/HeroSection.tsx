import React from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Globe, ShieldCheck, WifiOff } from 'lucide-react';
import type { TranslationContent } from '../i18n/translations';
import { PhoneDemo, type SafetyTier } from './PhoneDemo';

interface HeroSectionProps {
  t: TranslationContent['hero'];
  phoneT: TranslationContent['phone'];
  activeTier: SafetyTier;
  onTierChange: (tier: SafetyTier) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  t,
  phoneT,
  activeTier,
  onTierChange,
}) => {
  const trustIcons = [ShieldCheck, WifiOff, Globe];

  return (
    <section id="top" className="relative overflow-hidden bg-[var(--bg-canvas)] py-12 sm:py-16 lg:py-20">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left Column: Editorial Copy */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-start lg:col-span-7"
        >
          <span className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--brand-soft)] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--brand-soft-ink)]">
            {t.eyebrow}
          </span>

          <h1 className="font-display mt-5 max-w-[14ch] text-4xl font-bold leading-[1.04] tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl lg:text-[3.75rem]">
            {t.headline}
          </h1>

          <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            {t.lead}
          </p>

          {/* Dual Pill CTAs (>= 48px height) */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#install"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--brand-primary)] px-6 py-3 text-sm font-semibold text-white transition-all duration-150 ease-out hover:bg-[var(--brand-hover)] active:scale-[0.97]"
            >
              <span>{t.ctaPrimary}</span>
              <ArrowUpRight className="h-4 w-4 rtl-mirror" strokeWidth={2} aria-hidden="true" />
            </a>

            <a
              href="#safety"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-6 py-3 text-sm font-semibold text-[var(--text-primary)] transition-all duration-150 ease-out hover:border-[var(--brand-accent)] active:scale-[0.97]"
            >
              <span>{t.ctaSecondary}</span>
            </a>
          </div>

          {/* Trust Strip */}
          <ul className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm font-medium text-[var(--text-secondary)]">
            {t.trust.map((item, idx) => {
              const Icon = trustIcons[idx] ?? ShieldCheck;
              return (
                <li key={item} className="inline-flex items-center gap-2">
                  <Icon
                    className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              );
            })}
          </ul>
        </motion.div>

        {/* Right Column: Interactive Floating Phone Frame */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5"
        >
          <PhoneDemo t={phoneT} activeTier={activeTier} onTierChange={onTierChange} />
        </motion.div>
      </div>
    </section>
  );
};
