import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  LocateFixed,
  MapPin,
  Navigation,
  PhoneCall,
  Shield,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { useI18n } from '../../../i18n';
import { api } from '../../../services/api';
import { getConsentedCurrentPosition } from '../../../services/geo';
import type {
  CityStationCount,
  NearestStationItem,
  StationRecord,
} from '../../../types';
import { Badge } from '../../ui/Badge';
import { BottomSheet } from '../../ui/BottomSheet';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Skeleton } from '../../ui/Skeleton';
import { EmergencyNumbers } from '../EmergencyNumbers';
import { EmptyState, ErrorState } from '../EmptyState';
import { LocationConsentPrompt } from '../LocationConsentPrompt';
import {
  formatStationDistance,
  getStationDisplayName,
  haversineMeters,
} from './stationUtils';

interface NearestStationsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectStation?: (station: StationRecord) => void;
}

export const NearestStationsSheet: React.FC<NearestStationsSheetProps> = ({
  open,
  onOpenChange,
  onSelectStation,
}) => {
  const { session, zones, updateSession } = useApp();
  const { language, t } = useI18n();

  const [cities, setCities] = useState<CityStationCount[]>([]);
  const [selectedCity, setSelectedCity] = useState<string>('Casablanca');
  const [selectedNeighborhoodId, setSelectedNeighborhoodId] = useState<string>('');
  const [items, setItems] = useState<NearestStationItem[]>([]);
  const [fromCache, setFromCache] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [locationDenied, setLocationDenied] = useState(false);
  const [consentPromptOpen, setConsentPromptOpen] = useState(false);
  const [mode, setMode] = useState<'idle' | 'gps' | 'manual'>('idle');

  useEffect(() => {
    if (!open) {
      setConsentPromptOpen(false);
      return;
    }
    api
      .getCities()
      .then((list) => {
        setCities(list);
        if (list.length > 0 && !selectedCity) {
          setSelectedCity(list[0].city);
        }
      })
      .catch(() => {
        // Offline city list still supports Casablanca default
      });
  }, [open, selectedCity]);

  const computeNearestFromPoint = useCallback(
    async (lat: number, lon: number, cityHint?: string) => {
      setLoading(true);
      setError(false);
      try {
        const res = await api.getStations(cityHint ? { city: cityHint } : undefined);
        setFromCache(res.fromCache);
        const ranked: NearestStationItem[] = res.stations
          .map((station) => ({
            station,
            distanceMeters: haversineMeters(lat, lon, station.latitude, station.longitude),
          }))
          .sort((a, b) => a.distanceMeters - b.distanceMeters)
          .slice(0, 3);
        setItems(ranked);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const runOneTimeLocationLookup = async (hasLocationConsent: boolean) => {
    setLocationDenied(false);
    setMode('gps');
    setLoading(true);
    setError(false);

    const coords = await getConsentedCurrentPosition(hasLocationConsent, {
      enableHighAccuracy: false,
      timeout: 6000,
      maximumAge: 0,
    });

    if (!coords) {
      setLoading(false);
      setLocationDenied(true);
      setMode('manual');
      return;
    }

    // Compute top-3 strictly on device and discard coordinates immediately
    await computeNearestFromPoint(coords.latitude, coords.longitude);
  };

  const handleRequestOneTimeLocation = () => {
    if (!session?.location_consent) {
      setLocationDenied(false);
      setConsentPromptOpen(true);
      return;
    }
    setConsentPromptOpen(false);
    void runOneTimeLocationLookup(true);
  };

  const handleAllowLocationConsent = async () => {
    await updateSession({
      location_consent: true,
      consent_updated_at: new Date().toISOString(),
    });
    setConsentPromptOpen(false);
    await runOneTimeLocationLookup(true);
  };

  const handleSelectManualCity = async (city: string, neighborhoodId?: string) => {
    setSelectedCity(city);
    setMode('manual');
    const zone = neighborhoodId ? zones.find((z) => z.id === neighborhoodId) : undefined;
    if (zone) {
      await computeNearestFromPoint(zone.center[0], zone.center[1], city);
      return;
    }

    setLoading(true);
    setError(false);
    try {
      const res = await api.getStations({ city });
      setFromCache(res.fromCache);
      const top = res.stations.slice(0, 3);
      if (top.length > 0) {
        const refLat = top[0].latitude;
        const refLng = top[0].longitude;
        setItems(
          top.map((station) => ({
            station,
            distanceMeters: haversineMeters(refLat, refLng, station.latitude, station.longitude),
          }))
        );
      } else {
        setItems([]);
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    if (mode === 'gps') {
      handleRequestOneTimeLocation();
    } else {
      void handleSelectManualCity(selectedCity, selectedNeighborhoodId || undefined);
    }
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t('stations.nearestTitle')}
      description={t('stations.nearestSubtitle')}
    >
      <div className="flex flex-col gap-3.5 pb-2">
        {/* Explicit one-time consent box + manual city/neighborhood fallback */}
        <Card className="flex flex-col gap-2.5 bg-[var(--bg-subtle)]/50 p-3.5">
          <p className="text-[0.8125rem] leading-snug text-[var(--text-secondary)]">
            {t('stations.nearestConsentNote')}
          </p>
          <Button
            type="button"
            className="w-full"
            onClick={handleRequestOneTimeLocation}
            disabled={loading}
          >
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
            <span>{t('stations.useOneTimeLocationBtn')}</span>
          </Button>

          <LocationConsentPrompt
            open={consentPromptOpen}
            busy={loading}
            onAllow={() => void handleAllowLocationConsent()}
            onDismiss={() => setConsentPromptOpen(false)}
          />

          {locationDenied && (
            <p role="status" className="text-[0.8125rem] font-semibold text-[var(--warning-ink)]">
              {t('stations.locationDeniedFallback')}
            </p>
          )}

          <div className="flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-2.5">
            <label
              htmlFor="nearest-city-select"
              className="text-[0.8125rem] font-bold text-[var(--text-primary)]"
            >
              {t('stations.pickCityOrNeighborhoodLabel')}
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                id="nearest-city-select"
                value={selectedCity}
                onChange={(e) => {
                  const nextCity = e.target.value;
                  setSelectedNeighborhoodId('');
                  void handleSelectManualCity(nextCity);
                }}
                className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.875rem] text-[var(--text-primary)]"
              >
                {(cities.length > 0
                  ? cities
                  : [{ city: 'Casablanca', station_count: 10 }]
                ).map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city} ({c.station_count})
                  </option>
                ))}
              </select>

              {selectedCity.toLowerCase() === 'casablanca' &&
                zones.some((z) => z.city_key === 'zones.cities.casablanca') && (
                <select
                  aria-label={t('stations.pickNeighborhoodAria')}
                  value={selectedNeighborhoodId}
                  onChange={(e) => {
                    const zid = e.target.value;
                    setSelectedNeighborhoodId(zid);
                    void handleSelectManualCity(selectedCity, zid || undefined);
                  }}
                  className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.875rem] text-[var(--text-primary)]"
                >
                  <option value="">{t('stations.allNeighborhoodsOption')}</option>
                  {zones
                    .filter((z) => z.city_key === 'zones.cities.casablanca')
                    .map((z) => (
                      <option key={z.id} value={z.id}>
                        {t(z.name_key)}
                      </option>
                    ))}
                </select>
              )}
            </div>
          </div>
        </Card>

        {fromCache && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--warning-border)] bg-[var(--warning-soft)] px-3 py-2 text-[0.8125rem] font-semibold text-[var(--warning-ink)]"
          >
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('stations.showingSavedData')}</span>
          </div>
        )}

        {/* Loading, Error, Empty, or Nearest 3 Results */}
        {loading ? (
          <div className="flex flex-col gap-2.5" aria-busy="true" aria-label={t('common.loading')}>
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : error ? (
          <ErrorState onRetry={handleRetry} />
        ) : mode !== 'idle' && items.length === 0 ? (
          <EmptyState
            icon={<MapPin className="h-6 w-6" aria-hidden="true" />}
            title={t('stations.emptyTitle')}
            description={t('stations.emptyDesc')}
          />
        ) : (
          items.length > 0 && (
            <div className="flex flex-col gap-2.5">
              {items.map(({ station, distanceMeters }) => {
                const name = getStationDisplayName(station, language);
                const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${station.latitude},${station.longitude}`;
                const typeLabel =
                  station.type === 'dgsn'
                    ? t('stations.types.dgsn')
                    : station.type === 'gendarmerie'
                      ? t('stations.types.gendarmerie')
                      : t('stations.types.unknown');

                return (
                  <Card key={station.id} className="flex flex-col gap-2 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (onSelectStation) {
                            onOpenChange(false);
                            onSelectStation(station);
                          }
                        }}
                        className="min-w-0 flex-1 text-start cursor-pointer"
                      >
                        <div className="flex items-center gap-1.5">
                          <Badge tone={station.type === 'dgsn' ? 'primary' : 'neutral'}>
                            {station.type === 'dgsn' ? (
                              <Shield className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <Building2 className="h-3 w-3" aria-hidden="true" />
                            )}
                            <span>{typeLabel}</span>
                          </Badge>
                          <span className="tabular-nums text-[0.75rem] font-bold text-[var(--primary)]">
                            {formatStationDistance(distanceMeters, language, t)}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-[0.9375rem] font-bold text-[var(--text-primary)]">
                          {name}
                        </p>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {station.phone && (
                          <a
                            href={`tel:${station.phone.replace(/\s+/g, '')}`}
                            aria-label={station.phone}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--primary)]"
                          >
                            <PhoneCall className="h-4 w-4" aria-hidden="true" />
                          </a>
                        )}
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={t('stations.navigateBtn')}
                          className="inline-flex h-10 items-center gap-1 rounded-[var(--radius-md)] bg-[var(--primary)] px-3 text-[0.8125rem] font-bold text-[var(--primary-ink)] no-underline"
                        >
                          <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('stations.navigateBtn')}</span>
                        </a>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )
        )}

        {/* Always show 19 & 177 across every state */}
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
