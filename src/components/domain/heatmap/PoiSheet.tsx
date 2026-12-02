import React from 'react';
import { Church, Cross, MapPin, MoonStar, Navigation } from 'lucide-react';
import { useI18n } from '../../../i18n';
import type { PoiCategory, PoiRecord } from '../../../types';
import { Badge } from '../../ui/Badge';
import { BottomSheet } from '../../ui/BottomSheet';

interface PoiSheetProps {
  poi: PoiRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const CATEGORY_META: Record<
  PoiCategory,
  { icon: React.ComponentType<{ className?: string }>; labelKey: string; badgeClass: string }
> = {
  hospital: {
    icon: Cross,
    labelKey: 'pois.hospitalSingular',
    badgeClass: 'bg-blue-600/15 text-blue-700 dark:text-blue-300',
  },
  mosque: {
    icon: MoonStar,
    labelKey: 'pois.mosqueSingular',
    badgeClass: 'bg-violet-600/15 text-violet-700 dark:text-violet-300',
  },
  church: {
    icon: Church,
    labelKey: 'pois.churchSingular',
    badgeClass: 'bg-amber-700/15 text-amber-800 dark:text-amber-300',
  },
};

export const PoiSheet: React.FC<PoiSheetProps> = ({ poi, open, onOpenChange }) => {
  const { language, t } = useI18n();

  if (!poi) return null;

  const displayName = language === 'ar' && poi.name_ar ? poi.name_ar : poi.name;
  const meta = CATEGORY_META[poi.category];
  const Icon = meta.icon;
  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${poi.lat},${poi.lng}`;

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={displayName}
      description={poi.address}
    >
      <div className="flex flex-col gap-4 pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.75rem] font-semibold ${meta.badgeClass}`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t(meta.labelKey)}</span>
          </span>
          {poi.subtype === 'public' && (
            <Badge tone="neutral">{t('pois.publicSubtype')}</Badge>
          )}
        </div>

        {poi.address && (
          <div className="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 px-3.5 py-2.5 text-[0.875rem] text-[var(--text-primary)]">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />
            <span>{poi.address}</span>
          </div>
        )}

        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--primary)] px-4 py-2.5 text-[0.9375rem] font-bold text-[var(--primary-ink)] no-underline hover:brightness-95"
        >
          <Navigation className="h-4 w-4" aria-hidden="true" />
          <span>{t('stations.navigateBtn')}</span>
        </a>
      </div>
    </BottomSheet>
  );
};

export default PoiSheet;
