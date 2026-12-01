import React from 'react';
import { cn } from '../../lib/cn';

type BadgeTone = 'neutral' | 'primary' | 'accent' | 'warning' | 'alert' | 'success';

const toneStyles: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
  primary: 'bg-[var(--primary-soft)] text-[var(--primary-soft-ink)] border-[var(--teal-100)] dark:border-[var(--border-subtle)]',
  accent: 'bg-[var(--accent-soft)] text-[var(--accent-soft-ink)] border-[var(--accent-border)]',
  warning: 'bg-[var(--warning-soft)] text-[var(--warning-ink)] border-[var(--warning-border)]',
  alert: 'bg-[var(--alert-soft)] text-[var(--alert-soft-ink)] border-[var(--alert-border)]',
  success: 'bg-[var(--success-soft)] text-[var(--success-ink)] border-[var(--success-border)]',
};

export const Badge: React.FC<{
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}> = ({ tone = 'neutral', className, children }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] border px-2 py-0.5 text-[0.75rem] font-semibold leading-tight',
      toneStyles[tone],
      className
    )}
  >
    {children}
  </span>
);
