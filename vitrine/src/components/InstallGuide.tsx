import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Compass, MoreVertical, PlusSquare, Share, Smartphone } from 'lucide-react';
import type { TranslationContent } from '../i18n/translations';

interface InstallGuideProps {
  t: TranslationContent['install'];
}

export const InstallGuide: React.FC<InstallGuideProps> = ({ t }) => {
  const [platform, setPlatform] = useState<'ios' | 'android'>('ios');
  const steps = platform === 'ios' ? t.iosSteps : t.androidSteps;
  const icons =
    platform === 'ios'
      ? [Compass, Share, PlusSquare]
      : [Smartphone, MoreVertical, PlusSquare];

  return (
    <section id="install" className="bg-[var(--bg-canvas)] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-bold tracking-[-0.025em] text-[var(--text-primary)] sm:text-4xl">
              {t.title}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
              {t.lead}
            </p>
          </div>

          {/* Toggleable Platform Tabs with layoutId underline */}
          <div
            role="tablist"
            aria-label={t.title}
            className="inline-flex w-fit items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
          >
            {(['ios', 'android'] as const).map((key) => {
              const active = platform === key;
              const label = key === 'ios' ? t.iosTab : t.androidTab;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPlatform(key)}
                  className={`relative min-h-[40px] cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition-colors duration-150 active:scale-[0.97] sm:text-sm ${
                    active ? 'text-white' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="installPlatformPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[var(--brand-primary)]"
                    />
                  )}
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3-Step Horizontal Card Strip */}
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {steps.map((step, idx) => {
            const Icon = icons[idx] ?? Smartphone;
            return (
              <div
                key={`${platform}-${step.title}`}
                className="flex flex-col gap-3 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
                style={{ boxShadow: 'var(--card-shadow)' }}
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] bg-[var(--brand-soft)] text-[var(--brand-soft-ink)]">
                  <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <h3 className="font-display text-lg font-bold tracking-[-0.01em] text-[var(--text-primary)]">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {step.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
