import React from 'react';
import { Building2, Clock, Flag, MapPin, Navigation, PhoneCall, Shield } from 'lucide-react';
import { useI18n } from '../../../i18n';
import type { StationRecord } from '../../../types';
import { Badge } from '../../ui/Badge';
import { BottomSheet } from '../../ui/BottomSheet';
import { Button } from '../../ui/Button';
import { EmergencyNumbers } from '../EmergencyNumbers';
import { getStationDisplayName } from './stationUtils';

interface StationSheetProps {
  station: StationRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReportProblem: (station: StationRecord) => void;
}

export const StationSheet: React.FC<StationSheetProps> = ({
  station,
  open,
  onOpenChange,
  onReportProblem,
}) => {
  const { language, t } = useI18n();

  if (!station) return null;

  const displayName = getStationDisplayName(station, language);
  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${station.latitude},${station.longitude}`;

  const typeLabel =
    station.type === 'dgsn'
      ? t('stations.types.dgsn')
      : station.type === 'gendarmerie'
        ? t('stations.types.gendarmerie')
        : t('stations.types.unknown');

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={displayName}
      description={station.city}
    >
      <div className="flex flex-col gap-4 pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={station.type === 'dgsn' ? 'primary' : 'neutral'}>
            {station.type === 'dgsn' ? (
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{typeLabel}</span>
          </Badge>
          {station.city && (
            <Badge tone="neutral">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{station.city}</span>
            </Badge>
          )}
        </div>

        {station.opening_hours && (
          <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 px-3.5 py-2.5 text-[0.875rem] text-[var(--text-primary)]">
            <Clock className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />
            <span>
              {t('stations.openingHoursLabel')}: <strong dir="ltr">{station.opening_hours}</strong>
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {station.phone && (
            <a
              href={`tel:${station.phone.replace(/\s+/g, '')}`}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-[0.9375rem] font-bold text-[var(--text-primary)] no-underline hover:bg-[var(--bg-subtle)]"
            >
              <PhoneCall className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
              <span dir="ltr">{station.phone}</span>
            </a>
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

        <Button
          variant="secondary"
          className="w-full"
          onClick={() => onReportProblem(station)}
        >
          <Flag className="h-4 w-4" aria-hidden="true" />
          <span>{t('stations.reportProblemBtn')}</span>
        </Button>

        <div className="border-t border-[var(--border-subtle)] pt-3">
          <p className="mb-2 text-[0.8125rem] font-semibold text-[var(--text-secondary)]">
            {t('emergency.bannerReminder')}
          </p>
          <EmergencyNumbers compact />
        </div>

        <p className="text-[0.75rem] leading-relaxed text-[var(--text-muted)]">
          {t('stations.disclaimer')} · {t('stations.osmAttribution')}
        </p>
      </div>
    </BottomSheet>
  );
};
