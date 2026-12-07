import React from 'react';
import { Database, LockKeyhole, MapPinOff, UserX } from 'lucide-react';
import type { TranslationContent } from '../i18n/translations';

interface PrivacySectionProps {
  t: TranslationContent['privacy'];
}

const ICONS = [UserX, MapPinOff, LockKeyhole, Database];

export const PrivacySection: React.FC<PrivacySectionProps> = ({ t }) => {
  return (
    <section id="privacy" className="bg-[var(--bg-subtle)] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-bold tracking-[-0.025em] text-[var(--text-primary)] sm:text-4xl">
            {t.title}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
            {t.lead}
          </p>
        </div>

        {/* Clean 2x2 Hairline Grid */}
        <div className="mt-10 grid grid-cols-1 overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] md:grid-cols-2">
          {t.items.map((item, idx) => {
            const Icon = ICONS[idx] ?? LockKeyhole;
            const borderClasses = [
              'border-b border-[var(--border-subtle)] md:border-e',
              'border-b border-[var(--border-subtle)]',
              'border-b border-[var(--border-subtle)] md:border-b-0 md:border-e',
              '',
            ][idx];

            return (
              <div key={item.title} className={`flex flex-col gap-3 p-6 sm:p-8 ${borderClasses}`}>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] bg-[var(--brand-soft)] text-[var(--brand-soft-ink)]">
                  <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <h3 className="font-display text-lg font-bold tracking-[-0.01em] text-[var(--text-primary)]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
