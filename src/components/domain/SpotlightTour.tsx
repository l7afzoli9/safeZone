import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTour } from '../../context/TourContext';
import { useI18n } from '../../i18n';
import { cn } from '../../lib/cn';
import { Button } from '../ui/Button';

export interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
  radius: number;
}

export interface PopoverCoords {
  top: number;
  left: number;
  width: number;
  placement: 'top' | 'bottom';
  arrowLeft: number | null;
}

export interface TourLayoutResult {
  spotlight: SpotlightRect;
  popover: PopoverCoords;
}

const SPOTLIGHT_PADDING = 8;
const VIEWPORT_MARGIN = 12;
const POPOVER_GAP = 12;
const MAX_POPOVER_WIDTH = 360;

function parseBorderRadius(target: HTMLElement, width: number, height: number): number {
  const fallback = 16;
  try {
    const computed = window.getComputedStyle(target).borderRadius;
    if (!computed) return fallback;
    if (computed.includes('%')) {
      const pct = parseFloat(computed);
      if (Number.isFinite(pct) && pct >= 50) {
        return Math.round(Math.min(width, height) / 2);
      }
      return fallback;
    }
    const px = parseFloat(computed);
    if (!Number.isFinite(px) || px <= 0) return 12;
    return Math.min(Math.round(px + 4), Math.round(Math.min(width, height) / 2));
  } catch {
    return fallback;
  }
}

function isFixedOrSticky(el: HTMLElement): boolean {
  let current: HTMLElement | null = el;
  while (current && current !== document.body) {
    try {
      const pos = window.getComputedStyle(current).position;
      if (pos === 'fixed' || pos === 'sticky') return true;
    } catch {
      // Ignore style read errors
    }
    current = current.parentElement;
  }
  return false;
}

/**
 * Pure layout calculation for spotlight cutout + responsive non-overflowing popover.
 */
export function computeTourLayout(params: {
  targetRect: Pick<DOMRect, 'top' | 'left' | 'right' | 'bottom' | 'width' | 'height'>;
  viewport: { width: number; height: number };
  popoverSize: { width: number; height: number };
  preferredPlacement?: 'top' | 'bottom' | 'auto';
  borderRadius?: number;
}): TourLayoutResult {
  const { targetRect, viewport, popoverSize, preferredPlacement = 'auto', borderRadius = 16 } = params;

  const spotLeft = Math.max(4, targetRect.left - SPOTLIGHT_PADDING);
  const spotTop = Math.max(4, targetRect.top - SPOTLIGHT_PADDING);
  const spotRight = Math.min(viewport.width - 4, targetRect.right + SPOTLIGHT_PADDING);
  const spotBottom = Math.min(viewport.height - 4, targetRect.bottom + SPOTLIGHT_PADDING);
  const spotWidth = Math.max(0, spotRight - spotLeft);
  const spotHeight = Math.max(0, spotBottom - spotTop);
  const clampedRadius = Math.min(borderRadius, Math.round(Math.min(spotWidth, spotHeight) / 2));

  const popoverWidth = Math.max(220, Math.min(viewport.width - VIEWPORT_MARGIN * 2, MAX_POPOVER_WIDTH));
  const targetCenterX = spotLeft + spotWidth / 2;
  const idealLeft = targetCenterX - popoverWidth / 2;
  const popoverLeft = Math.max(
    VIEWPORT_MARGIN,
    Math.min(idealLeft, viewport.width - popoverWidth - VIEWPORT_MARGIN)
  );

  const spaceBelow = viewport.height - (spotBottom + POPOVER_GAP + VIEWPORT_MARGIN);
  const spaceAbove = spotTop - (POPOVER_GAP + VIEWPORT_MARGIN);

  let placement: 'top' | 'bottom' = 'bottom';
  if (preferredPlacement === 'top') {
    placement = spaceAbove >= popoverSize.height || spaceAbove >= spaceBelow ? 'top' : 'bottom';
  } else if (preferredPlacement === 'bottom') {
    placement = spaceBelow >= popoverSize.height || spaceBelow >= spaceAbove ? 'bottom' : 'top';
  } else {
    placement = spaceBelow >= popoverSize.height || spaceBelow >= spaceAbove ? 'bottom' : 'top';
  }

  const rawTop =
    placement === 'top'
      ? spotTop - POPOVER_GAP - popoverSize.height
      : spotBottom + POPOVER_GAP;

  const popoverTop = Math.max(
    VIEWPORT_MARGIN,
    Math.min(rawTop, viewport.height - popoverSize.height - VIEWPORT_MARGIN)
  );

  const overlapsSpotlight =
    popoverTop < spotBottom && popoverTop + popoverSize.height > spotTop;
  const arrowLeft = overlapsSpotlight
    ? null
    : Math.max(20, Math.min(targetCenterX - popoverLeft, popoverWidth - 20));

  return {
    spotlight: {
      top: spotTop,
      left: spotLeft,
      width: spotWidth,
      height: spotHeight,
      radius: clampedRadius,
    },
    popover: {
      top: popoverTop,
      left: popoverLeft,
      width: popoverWidth,
      placement,
      arrowLeft,
    },
  };
}

export const SpotlightTour: React.FC = () => {
  const { t, dir } = useI18n();
  const { isOpen, currentStepIndex, steps, closeTour, nextStep, prevStep, goToStep } = useTour();
  const location = useLocation();

  const maskId = useId();
  const titleId = useId();
  const descId = useId();

  const popoverRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const [layout, setLayout] = useState<TourLayoutResult | null>(null);

  const step = isOpen ? steps[currentStepIndex] ?? null : null;

  const measureAndPosition = useCallback(
    (target: HTMLElement) => {
      const rect = target.getBoundingClientRect();
      const viewport = {
        width: window.innerWidth || 390,
        height: window.innerHeight || 844,
      };
      const popRect = popoverRef.current?.getBoundingClientRect();
      const popoverSize = {
        width: popRect?.width && popRect.width > 0 ? popRect.width : Math.min(viewport.width - 24, MAX_POPOVER_WIDTH),
        height: popRect?.height && popRect.height > 0 ? popRect.height : 228,
      };
      const paddedW = rect.width + SPOTLIGHT_PADDING * 2;
      const paddedH = rect.height + SPOTLIGHT_PADDING * 2;
      const radius = parseBorderRadius(target, paddedW, paddedH);

      const next = computeTourLayout({
        targetRect: rect,
        viewport,
        popoverSize,
        preferredPlacement: step?.preferredPlacement ?? 'auto',
        borderRadius: radius,
      });
      setLayout(next);
    },
    [step?.preferredPlacement]
  );

  // Restore focus when tour closes; capture trigger focus when tour opens
  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      return;
    }
    const prev = previousFocusRef.current;
    previousFocusRef.current = null;
    if (prev && prev.isConnected) {
      prev.focus();
    }
  }, [isOpen]);

  const hasLayout = layout !== null;

  // Move focus inside popover when tour opens or step changes
  useEffect(() => {
    if (!isOpen || !hasLayout) return;
    const pop = popoverRef.current;
    if (pop && !pop.contains(document.activeElement)) {
      pop.focus({ preventScroll: true });
    }
  }, [isOpen, currentStepIndex, hasLayout]);

  // Track target geometry across route transitions, lazy chunks, and smooth scroll
  useLayoutEffect(() => {
    if (!isOpen || !step) {
      setLayout(null);
      return;
    }

    if (location.pathname !== step.route) {
      return;
    }

    let cancelled = false;
    let settleIntervalId: number | null = null;
    let fallbackTimeoutId: number | null = null;
    let mutationObserver: MutationObserver | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let cleanupListeners: (() => void) | undefined;
    let bound = false;

    const bindTarget = (target: HTMLElement) => {
      if (cancelled || bound) return;
      bound = true;

      if (mutationObserver) {
        mutationObserver.disconnect();
        mutationObserver = null;
      }
      if (fallbackTimeoutId !== null) {
        window.clearTimeout(fallbackTimeoutId);
        fallbackTimeoutId = null;
      }

      if (!isFixedOrSticky(target)) {
        const rect = target.getBoundingClientRect();
        const safeTop = 76;
        const safeBottom = window.innerHeight - 92;
        if (rect.top < safeTop || rect.bottom > safeBottom) {
          const reducedMotion =
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          target.scrollIntoView?.({
            behavior: reducedMotion ? 'auto' : 'smooth',
            block: 'center',
            inline: 'nearest',
          });
        }
      }

      measureAndPosition(target);

      const handleReposition = () => {
        if (!cancelled) {
          measureAndPosition(target);
        }
      };

      window.addEventListener('resize', handleReposition);
      window.addEventListener('scroll', handleReposition, true);
      cleanupListeners = () => {
        window.removeEventListener('resize', handleReposition);
        window.removeEventListener('scroll', handleReposition, true);
      };

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(handleReposition);
        resizeObserver.observe(target);
        if (popoverRef.current) {
          resizeObserver.observe(popoverRef.current);
        }
      }

      // Re-measure briefly while smooth scrolling settles
      let ticks = 0;
      settleIntervalId = window.setInterval(() => {
        ticks += 1;
        handleReposition();
        if (ticks >= 10 && settleIntervalId !== null) {
          window.clearInterval(settleIntervalId);
          settleIntervalId = null;
        }
      }, 45);
    };

    const tryFindTarget = () => {
      const target = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
      if (target) {
        bindTarget(target);
        return true;
      }
      return false;
    };

    if (!tryFindTarget()) {
      if (typeof MutationObserver !== 'undefined') {
        mutationObserver = new MutationObserver(() => {
          tryFindTarget();
        });
        mutationObserver.observe(document.body, { childList: true, subtree: true });
      }
      fallbackTimeoutId = window.setTimeout(() => {
        if (cancelled || bound) return;
        if (!tryFindTarget()) {
          if (currentStepIndex < steps.length - 1) {
            nextStep();
          } else {
            closeTour(true);
          }
        }
      }, 3500);
    }

    return () => {
      cancelled = true;
      if (mutationObserver) mutationObserver.disconnect();
      if (fallbackTimeoutId !== null) window.clearTimeout(fallbackTimeoutId);
      if (settleIntervalId !== null) window.clearInterval(settleIntervalId);
      if (resizeObserver) resizeObserver.disconnect();
      cleanupListeners?.();
    };
  }, [
    isOpen,
    step,
    location.pathname,
    currentStepIndex,
    steps.length,
    measureAndPosition,
    nextStep,
    closeTour,
  ]);

  // Keyboard navigation: Escape, ArrowRight, ArrowLeft, and Tab focus trap
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeTour(true);
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (currentStepIndex < steps.length - 1) {
          nextStep();
        }
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (currentStepIndex > 0) {
          prevStep();
        }
        return;
      }

      if (e.key === 'Tab' && popoverRef.current) {
        const focusables = Array.from(
          popoverRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || document.activeElement === popoverRef.current) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentStepIndex, steps.length, closeTour, nextStep, prevStep]);

  // Modal guard: the overlay itself is click-through so the highlighted target
  // stays usable; this capture-phase listener blocks everything else.
  useEffect(() => {
    if (!isOpen || !layout) return;
    const inside = (x: number, y: number, r: { left: number; top: number; width: number; height: number }) =>
      x >= r.left && x <= r.left + r.width && y >= r.top && y <= r.top + r.height;
    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && popoverRef.current?.contains(target)) return;
      if (inside(event.clientX, event.clientY, layout.spotlight)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [isOpen, layout]);

  if (!isOpen || !step || !layout || typeof document === 'undefined') {
    return null;
  }

  const isFirst = currentStepIndex === 0;
  const isLast = currentStepIndex === steps.length - 1;
  const { spotlight, popover } = layout;

  return createPortal(
    <div
      className="fixed inset-0 z-[9990] pointer-events-none"
      data-testid="spotlight-tour-overlay"
      aria-hidden={false}
    >
      {/* Dimmed backdrop with rounded SVG cutout mask */}
      <svg
        className="fixed inset-0 h-full w-full pointer-events-none"
        aria-hidden="true"
        onClick={(e) => e.stopPropagation()}
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            <rect
              x={spotlight.left}
              y={spotlight.top}
              width={spotlight.width}
              height={spotlight.height}
              rx={spotlight.radius}
              ry={spotlight.radius}
              fill="black"
              className="transition-all duration-200 ease-out"
            />
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(11, 8, 32, 0.76)"
          mask={`url(#${maskId})`}
        />
      </svg>

      {/* Subtle glowing electric-violet spotlight ring around highlighted target */}
      <div
        aria-hidden="true"
        data-testid="spotlight-ring"
        style={{
          top: spotlight.top,
          left: spotlight.left,
          width: spotlight.width,
          height: spotlight.height,
          borderRadius: spotlight.radius,
        }}
        className="pointer-events-none fixed z-[9991] border-2 border-[#7C6BFF] shadow-[0_0_0_4px_rgba(124,107,255,0.3)] transition-all duration-200 ease-out"
      />

      {/* Popover tooltip card */}
      <div
        ref={popoverRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${t('tour.dialogLabel')}: ${t(step.titleKey)}`}
        aria-describedby={descId}
        dir={dir}
        tabIndex={-1}
        data-testid="spotlight-popover"
        style={{
          top: popover.top,
          left: popover.left,
          width: popover.width,
        }}
        className="pointer-events-auto fixed z-[9995] max-h-[calc(100dvh-24px)] overflow-y-auto overscroll-contain rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-[var(--text-primary)] shadow-[var(--shadow-elevated)] outline-none transition-[top,left] duration-200 ease-out"
      >
        {popover.arrowLeft !== null && (
          <span
            aria-hidden="true"
            style={{ left: popover.arrowLeft - 6 }}
            className={cn(
              'pointer-events-none absolute h-3 w-3 rotate-45 border-[var(--border-subtle)] bg-[var(--bg-elevated)]',
              popover.placement === 'bottom'
                ? '-top-[7px] border-s border-t'
                : '-bottom-[7px] border-b border-e'
            )}
          />
        )}

        <div className="flex items-center justify-between gap-2">
          <span
            data-testid="tour-step-indicator"
            className="font-mono-tabular inline-flex items-center rounded-full bg-[var(--brand-accent-soft)] px-2.5 py-0.5 text-[0.75rem] font-bold text-[var(--brand-accent-ink)]"
          >
            {t('tour.stepIndicator', {
              current: currentStepIndex + 1,
              total: steps.length,
            })}
          </span>

          <button
            type="button"
            onClick={() => closeTour(true)}
            aria-label={t('common.close')}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <h2
          id={titleId}
          className="font-display mt-2.5 text-[1.0625rem] font-bold leading-snug text-[var(--text-primary)]"
        >
          {t(step.titleKey)}
        </h2>

        <p
          id={descId}
          className="mt-1.5 text-[0.9375rem] leading-relaxed text-[var(--text-secondary)]"
        >
          {t(step.descriptionKey)}
        </p>

        {/* Step dots */}
        <div className="mt-3.5 flex items-center gap-1.5" aria-hidden="true">
          {steps.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              tabIndex={-1}
              onClick={() => goToStep(idx)}
              className={cn(
                'h-1.5 rounded-full transition-all duration-150 cursor-pointer',
                idx === currentStepIndex
                  ? 'w-5 bg-[var(--primary)]'
                  : idx < currentStepIndex
                    ? 'w-2 bg-[var(--primary)]/45'
                    : 'w-2 bg-[var(--border-subtle)]'
              )}
            />
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
          <button
            type="button"
            onClick={() => closeTour(true)}
            data-testid="tour-skip-btn"
            className="inline-flex min-h-[44px] items-center rounded-[var(--radius-sm)] px-2 text-[0.875rem] font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {t('tour.skipBtn')}
          </button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isFirst}
              onClick={prevStep}
              data-testid="tour-back-btn"
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              <span>{t('tour.backBtn')}</span>
            </Button>

            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={nextStep}
              data-testid="tour-next-btn"
            >
              <span>{isLast ? t('tour.finishBtn') : t('tour.nextBtn')}</span>
              {isLast ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
