import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/cn';

const cardVariants = cva(
  'rounded-[var(--radius-lg)] border transition-colors duration-200',
  {
    variants: {
      variant: {
        default: 'border-[var(--border-subtle)] bg-[var(--bg-surface)] p-[16px] shadow-[var(--shadow-card)]',
        tinted: 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-[16px]',
        elevated: 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-[16px] shadow-[var(--shadow-elevated)]',
        hero: 'rounded-[var(--radius-hero)] border-transparent p-5 text-white shadow-[var(--shadow-elevated)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {
  elevated?: boolean;
}

export const Card: React.FC<CardProps> = ({
  className,
  variant,
  elevated,
  style,
  children,
  ...props
}) => {
  const resolvedVariant = variant ?? (elevated ? 'elevated' : 'default');
  return (
    <div
      style={
        resolvedVariant === 'hero'
          ? { background: 'var(--hero-gradient)', ...style }
          : style
      }
      className={cn(cardVariants({ variant: resolvedVariant }), className)}
      {...props}
    >
      {children}
    </div>
  );
};
