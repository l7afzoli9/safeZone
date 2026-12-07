import React from 'react';
import { Church, Cross, MoonStar, Navigation } from 'lucide-react';
import { useI18n } from '../../../i18n';
import type { PoiCategory, PoiRecord } from '../../../types';
import { Badge } from '../../ui/Badge';
import { BottomSheet } from '../../ui/BottomSheet';
import type { PoiLayerToggles } from './PoiMarkersLayer';

interface PoiDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  poiLayers: PoiLayerToggles;
  onToggleCategory: (cat: PoiCategory) => void;
  poisSample: boolean;
  anyPoiEnabled: boolean;
  visiblePois: PoiRecord[];
  onSelectPoi: (poi: PoiRecord) => void;
}

export const PoiDrawer: React.FC<PoiDrawerProps> = ({
  open,
  onOpenChange,
  poiLayers,
  onToggleCategory,
  poisSample,
  anyPoiEnabled,
  visiblePois,
  onSelectPoi,
}) => {
  const { language, t } = useI18n();

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t('pois.layerTitle')}
    >
      <div className="flex flex-col gap-4 pb-2">
        {poisSample && (
          <div className="flex items-center">
            <Badge tone="neutral">{t('pois.sampleBadge')}</Badge>
          </div>
        )}

        <div className="flex flex-col gap-2">
          {(
            [
              { key: 'hospital' as const, label: t('pois.hospitals'), icon: Cross, dotClass: 'bg-blue-600' },
              { key: 'mosque' as const, label: t('pois.mosques'), icon: MoonStar, dotClass: 'bg-violet-600' },
              { key: 'church' as const, label: t('pois.churches'), icon: Church, dotClass: 'bg-amber-700' },
            ] as const
          ).map(({ key, label, icon: Icon, dotClass }) => {
            const checked = poiLayers[key];
            return (
              <button
                key={key}
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onToggleCategory(key)}
                className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-start transition-colors hover:bg-[var(--bg-subtle)]/50 cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-white ${dotClass}`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="text-[0.9375rem] font-semibold text-[var(--text-primary)]">
                    {label}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                    checked ? 'bg-[var(--primary)] justify-end' : 'bg-[var(--border-strong)]/40 justify-start'
                  }`}
                >
                  <span className="h-5 w-5 rounded-full bg-white shadow-xs" />
                </span>
              </button>
            );
          })}
        </div>

        {anyPoiEnabled && (
          <div className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3">
            <h3 className="text-[0.875rem] font-bold text-[var(--text-secondary)]">
              {t('pois.listTitle', { count: visiblePois.length })}
            </h3>
            {visiblePois.length === 0 ? (
              <p className="text-[0.875rem] text-[var(--text-muted)]">{t('pois.emptyList')}</p>
            ) : (
              <ul className="flex max-h-[240px] flex-col gap-1.5 overflow-y-auto overscroll-contain">
                {visiblePois.map((poi) => {
                  const displayName = language === 'ar' && poi.name_ar ? poi.name_ar : poi.name;
                  return (
                    <li key={poi.id}>
                      <button
                        type="button"
                        onClick={() => onSelectPoi(poi)}
                        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 px-3 py-2 text-start hover:bg-[var(--bg-subtle)] cursor-pointer"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[0.875rem] font-semibold text-[var(--text-primary)]">
                            {displayName}
                          </span>
                          {poi.address && (
                            <span className="block truncate text-[0.75rem] text-[var(--text-muted)]">
                              {poi.address}
                            </span>
                          )}
                        </span>
                        <Navigation className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </BottomSheet>
  );
};

export default PoiDrawer;
