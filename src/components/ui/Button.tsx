import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-[var(--radius-sm)] font-semibold transition-colors duration-150 ease-out active:translate-y-px disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--primary)] text-[var(--primary-ink)] hover:bg-[var(--primary-hover)]',
        accent:
          'bg-[var(--accent)] text-[#FCFBF7] hover:brightness-95 dark:text-[#0F1316]',
        secondary:
          'border border-[var(--teal-200)] bg-[var(--primary-soft)] text-[var(--primary-soft-ink)] hover:brightness-95 dark:border-[var(--border-subtle)]',
        outline:
          'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]',
        ghost:
          'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
        alert:
          'bg-[var(--alert)] text-[var(--alert-ink)] hover:bg-[var(--alert-hover)]',
      },
      size: {
        md: 'min-h-[48px] px-4 py-2.5 text-[0.9375rem]',
        lg: 'min-h-[52px] px-5 py-3 text-base',
        sm: 'min-h-[44px] px-3.5 py-2 text-[0.875rem]',
      },
      fullWidth: {
        true: 'w-full',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, fullWidth, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(buttonVariants({ variant, size, fullWidth }), className)}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
