import React, { useEffect, useState } from 'react';
import { LocateFixed, MapPin, PhoneCall, ShieldAlert } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../i18n';
import { api } from '../../services/api';
import { getConsentedCurrentPosition } from '../../services/geo';
import type { NearestStationItem } from '../../types';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { cn } from '../../lib/cn';
import {
  formatStationDistance,
  getStationDisplayName,
  haversineMeters,
} from './stations/stationUtils';

interface EmergencyCallButtonProps {
  service: 'police' | 'gendarmerie';
  compact?: boolean;
  className?: string;
}

export const EmergencyCallButton: React.FC<EmergencyCallButtonProps> = ({
  service,
  compact = false,
  className,
}) => {
  const { t, formatNumber } = useI18n();
  const isPolice = service === 'police';
  const rawNumber = isPolice ? '19' : '177';
  const displayNumber = formatNumber(isPolice ? 19 : 177, { useGrouping: false });
  const label = t(isPolice ? 'emergency.policeLabel' : 'emergency.gendarmerieLabel');

  return (
    <a
      href={`tel:${rawNumber}`}
      className={cn(
        'group flex min-h-[48px] items-center justify-between gap-2.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] active:scale-[0.985]',
        compact && 'min-h-[46px] px-3 py-1.5',
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--alert)]">
          <PhoneCall className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="text-[0.875rem] font-bold leading-snug">
          {label}
        </span>
      </div>
      <span
        dir="ltr"
        className="font-mono-tabular shrink-0 rounded-full bg-[var(--alert)] px-3 py-0.5 text-[0.875rem] font-bold text-[var(--alert-ink)]"
      >
        {displayNumber}
      </span>
    </a>
  );
};

export const EmergencyCard: React.FC<{
  className?: string;
  onFindNearestStation?: () => void;
}> = ({ className, onFindNearestStation }) => {
  const { language, t } = useI18n();
  const { session } = useApp();
  const [nearestPolice, setNearestPolice] = useState<NearestStationItem | null>(null);

  useEffect(() => {
    if (!session?.location_consent) {
      setNearestPolice(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      const coords = await getConsentedCurrentPosition(true, {
        enableHighAccuracy: false,
        timeout: 6000,
        maximumAge: 60000,
      });
      if (!coords || cancelled) return;
      try {
        const res = await api.getStations();
        if (cancelled) return;
        const policeStations = res.stations.filter((s) => s.type === 'dgsn');
        const pool = policeStations.length > 0 ? policeStations : res.stations;
        let best: NearestStationItem | null = null;
        for (const station of pool) {
          const distanceMeters = haversineMeters(
            coords.latitude,
            coords.longitude,
            station.latitude,
            station.longitude
          );
          if (!best || distanceMeters < best.distanceMeters) {
            best = { station, distanceMeters };
          }
        }
        setNearestPolice(best);
      } catch {
        // Ignore offline/station lookup error quietly on Home card
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.location_consent]);

  return (
    <Card className={cn('p-3.5', className)}>
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--brand-accent)]">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[1rem] font-bold text-[var(--text-primary)]">
            {t('emergency.cardTitle')}
          </h2>
          <p className="mt-0.5 text-[0.8125rem] leading-snug text-[var(--text-secondary)]">
            {t('emergency.cardSubtitle')}
          </p>
        </div>
      </div>

      {/* Stacked full-width pill rows guarantee zero truncation on "Gendarmerie Royale" across FR/EN/AR */}
      <div className="mt-3 grid grid-cols-1 gap-2">
        <EmergencyCallButton service="police" compact />
        <EmergencyCallButton service="gendarmerie" compact />
      </div>

      {nearestPolice && (
        <div
          data-testid="nearest-police-distance"
          className="mt-2.5 flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-[0.8125rem] font-semibold text-[var(--text-primary)]"
        >
          <MapPin className="h-4 w-4 shrink-0 text-[var(--brand-accent)]" aria-hidden="true" />
          <span className="min-w-0 flex-1 leading-snug">
            {t('emergency.nearestDistance', {
              distance: formatStationDistance(nearestPolice.distanceMeters, language, t),
              name: getStationDisplayName(nearestPolice.station, language),
            })}
          </span>
        </div>
      )}

      {onFindNearestStation && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="mt-2.5 w-full"
          onClick={onFindNearestStation}
        >
          <LocateFixed className="h-4 w-4 text-[var(--brand-accent)]" aria-hidden="true" />
          <span>{t('stations.findNearestShortcut')}</span>
        </Button>
      )}
    </Card>
  );
};

export const EmergencyBanner: React.FC<{ className?: string }> = ({ className }) => {
  const { t, formatNumber } = useI18n();

  return (
    <div
      role="note"
      className={cn(
        'flex flex-col gap-2.5 rounded-[var(--radius-lg)] border border-[var(--alert-border)] bg-[var(--alert-soft)] p-3.5 text-[var(--alert-soft-ink)]',
        className
      )}
    >
      <div className="flex items-start gap-2">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p className="text-[0.875rem] font-semibold leading-snug">
          {t('emergency.bannerReminder')}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <a
          href="tel:19"
          aria-label={t('emergency.policeAria')}
          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-[var(--alert)] px-4 py-2 text-[0.875rem] font-bold text-[var(--alert-ink)] transition-colors hover:bg-[var(--alert-hover)]"
        >
          <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-mono-tabular">{formatNumber(19, { useGrouping: false })}</span>
        </a>
        <a
          href="tel:177"
          aria-label={t('emergency.gendarmerieAria')}
          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-[var(--alert)] px-4 py-2 text-[0.875rem] font-bold text-[var(--alert-ink)] transition-colors hover:bg-[var(--alert-hover)]"
        >
          <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="font-mono-tabular">{formatNumber(177, { useGrouping: false })}</span>
        </a>
      </div>
    </div>
  );
};
