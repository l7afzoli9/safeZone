import React, { useState } from 'react';
import { ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import { useI18n } from '../../../i18n';
import { cn } from '../../../lib/cn';
import type { AreaType, RecencyWindow, TimeBucketFilter } from '../../../types';

interface MapFiltersProps {
  areaType: AreaType;
  onAreaTypeChange: (next: AreaType) => void;
  timeBucket: TimeBucketFilter;
  onTimeBucketChange: (next: TimeBucketFilter) => void;
  windowRange: RecencyWindow;
  onWindowRangeChange: (next: RecencyWindow) => void;
}

const TIME_OPTIONS: TimeBucketFilter[] = ['all', 'morning', 'afternoon', 'evening', 'night'];
const WINDOW_OPTIONS: RecencyWindow[] = ['7d', '30d', '90d'];

export const MapFilters: React.FC<MapFiltersProps> = ({
  areaType,
  onAreaTypeChange,
  timeBucket,
  onTimeBucketChange,
  windowRange,
  onWindowRangeChange,
}) => {
  const { t } = useI18n();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const summaryLabel = t('heatmap.filtersBtn', {
    window: t(`heatmap.shortWindows.${windowRange}`),
    time: t(`heatmap.timeFilters.${timeBucket}`),
  });

  const hasNonDefaultFilter = windowRange !== '30d' || timeBucket !== 'all';

  return (
    <div className="flex flex-col gap-1.5">
      {/* Compact Row 2: Streets / Neighborhoods segmented control + Expandable Filter pill */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="group"
          aria-label={t('heatmap.title')}
          className="grid flex-1 grid-cols-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5"
        >
          {(['street', 'neighborhood'] as AreaType[]).map((type) => {
            const active = areaType === type;
            return (
              <button
                key={type}
                type="button"
                aria-pressed={active}
                onClick={() => onAreaTypeChange(type)}
                className={cn(
                  'min-h-[36px] rounded-[var(--radius-sm)] px-2 text-[0.8125rem] font-bold transition-colors cursor-pointer',
                  active
                    ? 'bg-[var(--primary)] text-[var(--primary-ink)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                {t(`heatmap.areaTypes.${type}`)}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen((prev) => !prev)}
          className={cn(
            'inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-[var(--radius-md)] border px-2.5 text-[0.8125rem] font-bold transition-colors cursor-pointer',
            filtersOpen || hasNonDefaultFilter
              ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary-soft-ink)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
          )}
        >
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="tabular-nums whitespace-nowrap">{summaryLabel}</span>
          <span className="sr-only"> — {t('heatmap.filtersBtnAria')}</span>
          {filtersOpen ? (
            <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Expandable Inline Tray: Time of day + Recency window */}
      {filtersOpen && (
        <div className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 shadow-sm">
          <div
            role="group"
            aria-label={t('heatmap.timeFilters.label')}
            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
          >
            {TIME_OPTIONS.map((opt) => {
              const active = timeBucket === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onTimeBucketChange(opt)}
                  className={cn(
                    'min-h-[36px] shrink-0 rounded-full border px-3 py-1 text-[0.8125rem] font-semibold transition-colors cursor-pointer',
                    active
                      ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary-soft-ink)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  )}
                >
                  {t(`heatmap.timeFilters.${opt}`)}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label={t('heatmap.windows.label')}
            className="grid grid-cols-3 gap-1.5"
          >
            {WINDOW_OPTIONS.map((win) => {
              const active = windowRange === win;
              return (
                <button
                  key={win}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onWindowRangeChange(win)}
                  className={cn(
                    'min-h-[36px] rounded-[var(--radius-sm)] border px-2 py-1 text-[0.8125rem] font-bold transition-colors cursor-pointer',
                    active
                      ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-ink)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  )}
                >
                  {t(`heatmap.windows.${win}`)}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
