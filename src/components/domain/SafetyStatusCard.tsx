import React, { useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../i18n';
import { cn } from '../../lib/cn';
import { SAFETY_LEVEL_STYLES, useSafetyHold } from '../../lib/safetyMode';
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
              state={{ fromHold: true }}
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
            const optStyle = SAFETY_LEVEL_STYLES[opt];
            return (
              <button
                key={opt}
                type="button"
                aria-pressed={active}
                {...getHoldHandlers(opt)}
                className={cn(
                  'relative overflow-hidden inline-flex min-h-[44px] select-none items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border px-2 text-[0.75rem] font-bold transition-colors cursor-pointer touch-manipulation',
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
