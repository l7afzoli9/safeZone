import React, { useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as m from 'motion/react-m';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../i18n';
import { cn } from '../../lib/cn';
import { SAFETY_HOLD_DURATION_MS, SAFETY_LEVEL_STYLES, useSafetyHold } from '../../lib/safetyMode';
import type { SafetyLevel } from '../../types';
import { Card } from '../ui/Card';

export const SafetyStatusCard: React.FC = () => {
  const { t } = useI18n();
  const { safetyLevel, setSafetyLevel } = useApp();
  const navigate = useNavigate();

  const activateTarget = useCallback(
    (opt: SafetyLevel) => {
      setSafetyLevel(opt);
      if (opt !== 'green') {
        navigate(`/safety?level=${opt}`, { state: { fromHold: true } });
      }
    },
    [navigate, setSafetyLevel]
  );

  const { holdingTarget, getHoldHandlers } = useSafetyHold(safetyLevel, activateTarget);
  const activeStyle = SAFETY_LEVEL_STYLES[safetyLevel];

  return (
    <Card className={cn('p-3.5 transition-colors', activeStyle.cardTone)}>
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', activeStyle.dot)} aria-hidden="true" />
            <span className="font-display text-[0.9375rem] font-bold text-[var(--text-primary)]">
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
              state={{ fromHold: true }}
              className={cn(
                'text-[0.8125rem] font-bold underline underline-offset-2',
                safetyLevel === 'red' ? 'text-[var(--alert-soft-ink)]' : 'text-[var(--status-vigilant-ink)]'
              )}
            >
              {t(`safetyStatus.levels.${safetyLevel}`)}
            </Link>
          )}
        </div>

        <div
          role="group"
          aria-label={t('safetyStatus.selectAria')}
          className="grid grid-cols-3 gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1"
        >
          {(['green', 'yellow', 'red'] as SafetyLevel[]).map((opt) => {
            const active = opt === safetyLevel;
            const holding = holdingTarget === opt;
            const optStyle = SAFETY_LEVEL_STYLES[opt];
            return (
              <button
                key={opt}
                type="button"
                aria-pressed={active}
                {...getHoldHandlers(opt)}
                className={cn(
                  'relative overflow-hidden inline-flex min-h-[44px] select-none items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border px-2 text-[0.8125rem] font-bold transition-colors cursor-pointer touch-manipulation active:scale-[0.97]',
                  active
                    ? optStyle.activePill
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                {holding && (
                  <m.span
                    aria-hidden="true"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: SAFETY_HOLD_DURATION_MS / 1000, ease: 'linear' }}
                    style={{ transformOrigin: '0% 50%' }}
                    className={cn('absolute inset-0 rtl:origin-[100%_50%]', optStyle.holdFill)}
                  />
                )}
                <span className={cn('relative z-10 h-2 w-2 shrink-0 rounded-full', optStyle.dot)} aria-hidden="true" />
                <span className="relative z-10">{t(`safetyStatus.options.${opt}`)}</span>
              </button>
            );
          })}
        </div>

        <p className="text-center text-[0.75rem] text-[var(--text-muted)]">
          {t('safetyStatus.holdToActivateHint')}
        </p>
      </div>
    </Card>
  );
};
