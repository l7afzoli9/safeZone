import React from 'react';
import { PhoneCall } from 'lucide-react';
import type { TranslationContent } from '../i18n/translations';

interface DisclaimerStripProps {
  t: TranslationContent['disclaimer'];
}

export const DisclaimerStrip: React.FC<DisclaimerStripProps> = ({ t }) => {
  return (
    <div className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-2.5 px-4 py-3.5 text-center sm:px-6 lg:px-8">
        <PhoneCall
          className="h-4 w-4 shrink-0 text-[var(--brand-accent)]"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <p className="text-xs font-medium leading-relaxed text-[var(--text-secondary)] sm:text-sm">
          {t.text}
        </p>
      </div>
    </div>
  );
};
