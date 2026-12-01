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
        'group flex min-h-[54px] items-center justify-between gap-2.5 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] active:translate-y-px',
        compact && 'min-h-[46px] px-3 py-2',
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <PhoneCall
          className="h-4 w-4 shrink-0 text-[var(--alert)]"
          strokeWidth={1.9}
          aria-hidden="true"
        />
        <span className="truncate text-[0.9375rem] font-bold leading-tight">
          {label}
        </span>
      </div>
      <span
        dir="ltr"
        className="tabular-nums shrink-0 rounded-[var(--radius-xs)] bg-[var(--alert)] px-2.5 py-1 text-[0.9375rem] font-extrabold text-[var(--alert-ink)]"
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
    <Card
      className={cn(
        'border-[var(--border-subtle)] border-s-2 border-s-[var(--alert)] bg-[var(--bg-surface)]',
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        <ShieldAlert
          className="mt-0.5 h-5 w-5 shrink-0 text-[var(--alert)]"
          strokeWidth={1.85}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-[1.0625rem] font-bold text-[var(--text-primary)]">
            {t('emergency.cardTitle')}
          </h2>
          <p className="mt-0.5 text-[0.875rem] leading-snug text-[var(--text-secondary)]">
            {t('emergency.cardSubtitle')}
          </p>
        </div>
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-2.5">
        <EmergencyCallButton service="police" />
        <EmergencyCallButton service="gendarmerie" />
      </div>

      {nearestPolice && (
        <div
          data-testid="nearest-police-distance"
          className="mt-3 flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums text-[0.8125rem] font-semibold leading-snug text-[var(--text-primary)]"
        >
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]" strokeWidth={1.75} aria-hidden="true" />
          <span>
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
          variant="outline"
          size="md"
          className="mt-3 w-full"
          onClick={onFindNearestStation}
        >
          <LocateFixed className="h-4 w-4 text-[var(--primary)]" strokeWidth={1.75} aria-hidden="true" />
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
        'flex flex-col gap-2.5 rounded-[var(--radius-md)] border border-[var(--alert-border)] bg-[var(--alert-soft)] p-3.5 text-[var(--alert-soft-ink)]',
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
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-xs)] bg-[var(--alert)] px-3 py-1.5 text-[0.875rem] font-bold text-[var(--alert-ink)]"
        >
          <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="tabular-nums">{formatNumber(19, { useGrouping: false })}</span>
        </a>
        <a
          href="tel:177"
          aria-label={t('emergency.gendarmerieAria')}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-xs)] bg-[var(--alert)] px-3 py-1.5 text-[0.875rem] font-bold text-[var(--alert-ink)]"
        >
          <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="tabular-nums">{formatNumber(177, { useGrouping: false })}</span>
        </a>
      </div>
    </div>
  );
};
