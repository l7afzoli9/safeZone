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
  {
    dot: string;
    activePill: string;
    holdFill: string;
    cardAccent: string;
    statusLink: string;
  }
> = {
  green: {
    dot: 'bg-[var(--status-clear)]',
    activePill:
      'bg-[var(--status-clear-soft)] text-[var(--status-clear-ink)] border-[var(--status-clear-border)]',
    holdFill: 'bg-[var(--status-clear-soft)]',
    cardAccent: 'border-[var(--border-subtle)] border-s-2 border-s-[var(--status-clear)]',
    statusLink: 'text-[var(--status-clear-ink)]',
  },
  yellow: {
    dot: 'bg-[var(--status-vigilant)]',
    activePill:
      'bg-[var(--status-vigilant-soft)] text-[var(--status-vigilant-ink)] border-[var(--status-vigilant-border)]',
    holdFill: 'bg-[var(--status-vigilant-soft)]',
    cardAccent: 'border-[var(--status-vigilant-border)] border-s-2 border-s-[var(--status-vigilant)]',
    statusLink: 'text-[var(--status-vigilant-ink)]',
  },
  red: {
    dot: 'bg-[var(--alert)] motion-safe:animate-pulse',
    activePill:
      'bg-[var(--alert)] text-[var(--alert-ink)] border-[var(--alert)]',
    holdFill: 'bg-[var(--alert-soft)]',
    cardAccent: 'border-[var(--alert-border)] border-s-2 border-s-[var(--alert)]',
    statusLink: 'text-[var(--alert-soft-ink)]',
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
    <Card className={cn('p-4 transition-colors', activeStyle.cardAccent)}>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={cn('h-2.5 w-2.5 shrink-0 rounded-full', activeStyle.dot)}
              aria-hidden="true"
            />
            <span className="text-[0.9375rem] font-bold text-[var(--text-primary)]">
              {t('safetyStatus.cardTitle')}
            </span>
          </div>

          {safetyLevel === 'green' ? (
            <span className="text-[0.8125rem] font-semibold text-[var(--status-clear-ink)]">
              {t('safetyStatus.levels.green')}
            </span>
          ) : (
            <Link
              to={`/safety?level=${safetyLevel}`}
              className={cn(
                'inline-flex min-h-[32px] items-center text-[0.8125rem] font-bold underline underline-offset-4',
                activeStyle.statusLink
              )}
            >
              {t(`safetyStatus.levels.${safetyLevel}`)}
            </Link>
          )}
        </div>

        <div
          role="group"
          aria-label={t('safetyStatus.selectAria')}
          className="grid grid-cols-3 gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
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
                  'relative overflow-hidden inline-flex min-h-[44px] select-none items-center justify-center gap-1.5 rounded-[var(--radius-xs)] border px-2 text-[0.8125rem] font-bold transition-colors cursor-pointer touch-manipulation',
                  active
                    ? optStyle.activePill
                    : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                )}
              >
                {holding && (
                  <span
                    aria-hidden="true"
                    className={cn('absolute inset-0 animate-pulse opacity-80', optStyle.holdFill)}
                  />
                )}
                <span
                  className={cn(
                    'relative h-2 w-2 shrink-0 rounded-full',
                    active && opt === 'red' ? 'bg-white' : optStyle.dot
                  )}
                  aria-hidden="true"
                />
                <span className="relative">{t(`safetyStatus.options.${opt}`)}</span>
              </button>
            );
          })}
        </div>

        <p className="text-[0.75rem] leading-snug text-[var(--text-muted)]">
          {t('safetyStatus.holdToActivateHint')}
        </p>
      </div>
    </Card>
  );
};
