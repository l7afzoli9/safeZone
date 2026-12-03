import { useCallback, useEffect, useRef, useState } from 'react';
import type { SafetyLevel } from '../types';
import { triggerNativeHaptic } from './native';

export const SAFETY_HOLD_DURATION_MS = 800;

export const SAFETY_LEVEL_STYLES: Record<
  SafetyLevel,
  { dot: string; activePill: string; holdFill: string; cardTone: string }
> = {
  green: {
    dot: 'bg-[var(--status-clear)]',
    activePill:
      'bg-[var(--status-clear-soft)] text-[var(--status-clear-ink)] border-[var(--status-clear-border)]',
    holdFill: 'bg-[var(--status-clear-soft)]',
    cardTone: 'border-[var(--status-clear-border)] bg-[var(--status-clear-soft)]/60',
  },
  yellow: {
    dot: 'bg-[var(--status-vigilant)]',
    activePill:
      'bg-[var(--status-vigilant-soft)] text-[var(--status-vigilant-ink)] border-[var(--status-vigilant-border)]',
    holdFill: 'bg-[var(--status-vigilant-soft)]',
    cardTone: 'border-[var(--status-vigilant-border)] bg-[var(--status-vigilant-soft)]/65',
  },
  red: {
    dot: 'bg-[var(--alert)] motion-safe:animate-pulse',
    activePill:
      'bg-[var(--alert-soft)] text-[var(--alert-soft-ink)] border-[var(--alert-border)]',
    holdFill: 'bg-[var(--alert-soft)]',
    cardTone: 'border-[var(--alert-border)] bg-[var(--alert-soft)]/70',
  },
};

/**
 * Shared 800ms press-and-hold interaction hook for Yellow/Red emergency transitions.
 * Supports pointer and keyboard (Enter/Space) activation while ignoring key-repeat resets.
 */
export function useSafetyHold(
  activeLevel: SafetyLevel,
  onActivate: (level: SafetyLevel) => void
) {
  const [holdingTarget, setHoldingTarget] = useState<SafetyLevel | null>(null);
  const holdTimeoutRef = useRef<number | null>(null);

  const cancelHold = useCallback(() => {
    if (holdTimeoutRef.current !== null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    setHoldingTarget(null);
  }, []);

  useEffect(() => () => cancelHold(), [cancelHold]);

  const beginHold = useCallback(
    (opt: SafetyLevel) => {
      if (opt === activeLevel) return;
      if (opt === 'green') {
        cancelHold();
        onActivate('green');
        return;
      }
      if (holdTimeoutRef.current !== null && holdingTarget === opt) {
        return;
      }
      cancelHold();
      setHoldingTarget(opt);
      void triggerNativeHaptic('hold-start');
      holdTimeoutRef.current = window.setTimeout(() => {
        setHoldingTarget(null);
        holdTimeoutRef.current = null;
        void triggerNativeHaptic(opt === 'red' ? 'red' : 'yellow');
        onActivate(opt);
      }, SAFETY_HOLD_DURATION_MS);
    },
    [activeLevel, cancelHold, holdingTarget, onActivate]
  );

  const getHoldHandlers = useCallback(
    (opt: SafetyLevel) => ({
      onPointerDown: () => beginHold(opt),
      onPointerUp: cancelHold,
      onPointerLeave: cancelHold,
      onPointerCancel: cancelHold,
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!e.repeat) {
            beginHold(opt);
          }
        }
      },
      onKeyUp: (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          cancelHold();
        }
      },
      onBlur: cancelHold,
    }),
    [beginHold, cancelHold]
  );

  return {
    holdingTarget,
    beginHold,
    cancelHold,
    getHoldHandlers,
  };
}
