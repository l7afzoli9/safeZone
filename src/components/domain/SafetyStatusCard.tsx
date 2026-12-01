import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../i18n';
import { cn } from '../../lib/cn';
import type { SafetyLevel } from '../../types';
import { Card } from '../ui/Card';

const HOLD_DURATION_MS = 800;

const LEVEL_STYLES: Record<
  SafetyLevel,
  { dot: string; activePill: string; holdFill: string; cardTone: string }
> = {
  green: {
    dot: 'bg-emerald-500',
    activePill: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/50',
    holdFill: 'bg-emerald-500/20',
    cardTone: 'border-emerald-500/60 bg-emerald-500/15',
  },
  yellow: {
    dot: 'bg-amber-400',
    activePill: 'bg-amber-500/20 text-amber-800 dark:text-amber-200 border-amber-500/60',
    holdFill: 'bg-amber-500/25',
    cardTone: 'border-amber-500/70 bg-amber-500/15',
  },
  red: {
    dot: 'bg-red-500 motion-safe:animate-pulse',
    activePill: 'bg-red-500/20 text-red-700 dark:text-red-300 border-red-500/60',
    holdFill: 'bg-red-500/25',
    cardTone: 'border-red-500/70 bg-red-500/15',
  },
};

export const SafetyStatusCard: React.FC = () => {
  const { t } = useI18n();
  const { safetyLevel, setSafetyLevel } = useApp();
  const navigate = useNavigate();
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

  const activateTarget = useCallback(
    (opt: SafetyLevel) => {
      setSafetyLevel(opt);
      if (opt !== 'green') {
        navigate(`/safety?level=${opt}`);
      }
    },
    [navigate, setSafetyLevel]
  );

  const beginHold = useCallback(
    (opt: SafetyLevel) => {
      if (opt === safetyLevel) return;
      if (opt === 'green') {
        activateTarget('green');
        return;
      }
      if (holdTimeoutRef.current !== null && holdingTarget === opt) {
        return;
      }
      cancelHold();
      setHoldingTarget(opt);
      holdTimeoutRef.current = window.setTimeout(() => {
        setHoldingTarget(null);
        holdTimeoutRef.current = null;
        activateTarget(opt);
      }, HOLD_DURATION_MS);
    },
    [activateTarget, cancelHold, holdingTarget, safetyLevel]
  );

  const activeStyle = LEVEL_STYLES[safetyLevel];

  return (
    <Card className={cn('p-3 transition-colors', activeStyle.cardTone)}>
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', activeStyle.dot)} aria-hidden="true" />
            <span className="text-[0.875rem] font-bold text-[var(--text-primary)]">
              {t('safetyStatus.cardTitle')}
            </span>
          </div>
          {safetyLevel === 'green' ? (
            <span className="text-[0.75rem] text-[var(--text-secondary)]">
              {t('safetyStatus.levels.green')}
            </span>
          ) : (
            <Link
              to={`/safety?level=${safetyLevel}`}
              className="text-[0.75rem] font-bold text-[var(--primary)] underline"
            >
              {t(`safetyStatus.levels.${safetyLevel}`)}
            </Link>
          )}
        </div>

        <div
          role="group"
          aria-label={t('safetyStatus.selectAria')}
          className="grid grid-cols-3 gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-1"
        >
          {(['green', 'yellow', 'red'] as SafetyLevel[]).map((opt) => {
            const active = opt === safetyLevel;
            const holding = holdingTarget === opt;
            const optStyle = LEVEL_STYLES[opt];
            return (
              <button
                key={opt}
                type="button"
                aria-pressed={active}
                onPointerDown={() => beginHold(opt)}
                onPointerUp={cancelHold}
                onPointerLeave={cancelHold}
                onPointerCancel={cancelHold}
                onContextMenu={(e) => e.preventDefault()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!e.repeat) {
                      beginHold(opt);
                    }
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    cancelHold();
                  }
                }}
                onBlur={cancelHold}
                className={cn(
                  'relative overflow-hidden inline-flex min-h-[36px] select-none items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border px-2 text-[0.75rem] font-bold transition-colors cursor-pointer touch-manipulation',
                  active
                    ? optStyle.activePill
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                {holding && (
                  <span
                    aria-hidden="true"
                    className={cn('absolute inset-0 animate-pulse', optStyle.holdFill)}
                  />
                )}
                <span className={cn('relative h-2 w-2 shrink-0 rounded-full', optStyle.dot)} aria-hidden="true" />
                <span className="relative">{t(`safetyStatus.options.${opt}`)}</span>
              </button>
            );
          })}
        </div>

        <p className="text-center text-[0.6875rem] text-[var(--text-muted)]">
          {t('safetyStatus.holdToActivateHint')}
        </p>
      </div>
    </Card>
  );
};
