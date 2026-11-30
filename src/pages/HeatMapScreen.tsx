import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { FeatureCollection, LineString, Polygon } from 'geojson';
import { Compass, Info, List, LocateFixed, Map as MapIcon, MapPin, Navigation, Shield, WifiOff, X } from 'lucide-react';
import { MIN_REPORTS } from '../constants/safety';
import { useI18n } from '../i18n';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import type {
  AreaAggregate,
  AreaType,
  NeighborhoodProperties,
  RecencyWindow,
  RouteHintPreset,
  StationRecord,
  StreetProperties,
  TimeBucketFilter,
  Zone,
} from '../types';
import { Badge } from '../components/ui/Badge';
import { BottomSheet } from '../components/ui/BottomSheet';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import { cn } from '../lib/cn';
import { EmptyState, ErrorState } from '../components/domain/EmptyState';
import { EmergencyNumbers } from '../components/domain/EmergencyNumbers';
import { AreaLayer } from '../components/domain/heatmap/AreaLayer';
import { AreaListView } from '../components/domain/heatmap/AreaListView';
import { AreaSheet, type SelectedAreaInfo } from '../components/domain/heatmap/AreaSheet';
import { HeatLegend } from '../components/domain/heatmap/HeatLegend';
import { MapFilters } from '../components/domain/heatmap/MapFilters';
import { NearestStationsSheet } from '../components/domain/stations/NearestStationsSheet';
import { StationFlagForm } from '../components/domain/stations/StationFlagForm';
import { StationSheet } from '../components/domain/stations/StationSheet';

const PREVIEW_CITIES = [
  { id: 'Casablanca', fr: 'Casablanca', ar: 'الدار البيضاء' },
  { id: 'Rabat', fr: 'Rabat', ar: 'الرباط' },
  { id: 'Marrakech', fr: 'Marrakech', ar: 'مراكش' },
] as const;

type PreviewCityId = (typeof PREVIEW_CITIES)[number]['id'];

export const HeatMapScreen: React.FC = () => {
  const { language, t, formatNumber, formatRelativeTime } = useI18n();
  const { zones, minDisplayThreshold } = useApp();
  const navigate = useNavigate();

  const [selectedCity, setSelectedCity] = useState<PreviewCityId>('Casablanca');
  const [areaType, setAreaType] = useState<AreaType>('street');
  const [timeBucket, setTimeBucket] = useState<TimeBucketFilter>('all');
  const [windowRange, setWindowRange] = useState<RecencyWindow>('30d');
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');

  const [neighborhoods, setNeighborhoods] = useState<FeatureCollection<
    Polygon,
    NeighborhoodProperties
  > | null>(null);
  const [streets, setStreets] = useState<FeatureCollection<
    LineString,
    StreetProperties
  > | null>(null);
  const [stats, setStats] = useState<AreaAggregate[]>([]);
  const [neighborhoodStats, setNeighborhoodStats] = useState<AreaAggregate[]>([]);
  const [presets, setPresets] = useState<RouteHintPreset[]>([]);
  const [stations, setStations] = useState<StationRecord[]>([]);
  const [showStations, setShowStations] = useState(false);
  const [stationsFromCache, setStationsFromCache] = useState(false);
  const [selectedStation, setSelectedStation] = useState<StationRecord | null>(null);
  const [stationSheetOpen, setStationSheetOpen] = useState(false);
  const [nearestSheetOpen, setNearestSheetOpen] = useState(false);
  const [flagSheetOpen, setFlagSheetOpen] = useState(false);
  const [flagTargetStation, setFlagTargetStation] = useState<StationRecord | null>(null);
  const [geoLoading, setGeoLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [selectedArea, setSelectedArea] = useState<SelectedAreaInfo | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Merged Route Planner overlay state
  const [routeSheetOpen, setRouteSheetOpen] = useState(false);
  const [originId, setOriginId] = useState<string>('');
  const [destinationId, setDestinationId] = useState<string>('');
  const [routeError, setRouteError] = useState<string | null>(null);
  const [plannedRoute, setPlannedRoute] = useState<{
    zones: Zone[];
    estimatedMinutes: number;
    advisoryKey?: string;
  } | null>(null);

  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [tileFailed, setTileFailed] = useState(false);
  const [basemapCachedOffline, setBasemapCachedOffline] = useState(false);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const loadGeometries = useCallback(async () => {
    setGeoLoading(true);
    setLoadError(false);
    try {
      const [nGeo, sGeo, routePresets] = await Promise.all([
        api.getNeighborhoodsGeoJson(),
        api.getStreetsGeoJson(),
        api.getRoutePresets(),
      ]);
      setNeighborhoods(nGeo);
      setStreets(sGeo);
      setPresets(routePresets);
    } catch {
      setLoadError(true);
    } finally {
      setGeoLoading(false);
    }
  }, []);

  const loadStationsLayer = useCallback(async () => {
    try {
      const res = await api.getStations({ city: 'Casablanca' });
      setStations(res.stations);
      setStationsFromCache(res.fromCache);
    } catch {
      setStations([]);
      setStationsFromCache(false);
    }
  }, []);

  const handleToggleStations = () => {
    const next = !showStations;
    setShowStations(next);
    if (next && stations.length === 0) {
      void loadStationsLayer();
    }
  };

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    setLoadError(false);
    try {
      const [entries, nEntries] = await Promise.all([
        api.getAreaStats({
          type: areaType,
          timeBucket,
          window: windowRange,
        }),
        api.getAreaStats({
          type: 'neighborhood',
          timeBucket,
          window: windowRange,
        }),
      ]);
      setStats(entries);
      setNeighborhoodStats(nEntries);
    } catch {
      setLoadError(true);
    } finally {
      setStatsLoading(false);
    }
  }, [areaType, timeBucket, windowRange]);

  useEffect(() => {
    void loadGeometries();
  }, [loadGeometries]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const statsById = useMemo(() => {
    const map = new Map<string, AreaAggregate>();
    for (const s of stats) {
      map.set(s.area_id, s);
    }
    return map;
  }, [stats]);

  const neighborhoodStatsById = useMemo(() => {
    const map = new Map<string, AreaAggregate>();
    for (const s of neighborhoodStats) {
      map.set(s.area_id, s);
    }
    return map;
  }, [neighborhoodStats]);

  const anyAboveThreshold = useMemo(
    () =>
      stats.some(
        (s) =>
          !s.below_threshold &&
          s.report_count !== null &&
          s.report_count >= MIN_REPORTS
      ),
    [stats]
  );

  const casablancaZones = useMemo(
    () => zones.filter((z) => z.city_key === 'zones.cities.casablanca'),
    [zones]
  );

  const highlightedNeighborhoodIds = useMemo(() => {
    if (!plannedRoute) return undefined;
    return new Set(plannedRoute.zones.map((z) => z.id));
  }, [plannedRoute]);

  const listItems = useMemo<SelectedAreaInfo[]>(() => {
    if (!neighborhoods || !streets) return [];
    const nNames = new Map<string, string>();
    for (const f of neighborhoods.features) {
      nNames.set(
        f.properties.id,
        language === 'ar' ? f.properties.name_ar : f.properties.name_fr
      );
    }

    if (areaType === 'neighborhood') {
      return neighborhoods.features.map((f) => ({
        areaType: 'neighborhood',
        areaId: f.properties.id,
        name: language === 'ar' ? f.properties.name_ar : f.properties.name_fr,
        parentNeighborhoodName: null,
        stats: statsById.get(f.properties.id) ?? null,
      }));
    }

    return streets.features.map((f) => ({
      areaType: 'street',
      areaId: f.properties.id,
      name: language === 'ar' ? f.properties.name_ar : f.properties.name_fr,
      parentNeighborhoodId: f.properties.neighborhood_id,
      parentNeighborhoodName: nNames.get(f.properties.neighborhood_id) ?? null,
      stats: statsById.get(f.properties.id) ?? null,
    }));
  }, [areaType, neighborhoods, streets, statsById, language]);

  const handleSelectArea = (area: SelectedAreaInfo) => {
    setSelectedArea(area);
    setSheetOpen(true);
  };

  const handleReportHere = (area: SelectedAreaInfo) => {
    setSheetOpen(false);
    const params = new URLSearchParams();
    params.set('areaType', area.areaType);
    params.set('areaId', area.areaId);
    if (area.areaType === 'neighborhood') {
      params.set('zoneId', area.areaId);
    } else if (area.parentNeighborhoodId) {
      params.set('zoneId', area.parentNeighborhoodId);
    }
    navigate(`/report?${params.toString()}`);
  };

  const applyRouteSelection = (orig: string, dest: string, preset?: RouteHintPreset) => {
    if (!orig || !dest) {
      setRouteError(t('routes.selectBothError'));
      return;
    }
    if (orig === dest) {
      setRouteError(t('routes.sameZoneError'));
      return;
    }
    setRouteError(null);

    if (preset) {
      const traversed = preset.traversed_zone_ids
        .map((id) => zones.find((z) => z.id === id))
        .filter((z): z is Zone => Boolean(z));
      setPlannedRoute({
        zones: traversed,
        estimatedMinutes: preset.estimated_walk_minutes,
        advisoryKey: preset.advisory_key,
      });
      setRouteSheetOpen(true);
      return;
    }

    const originZone = zones.find((z) => z.id === orig);
    const destZone = zones.find((z) => z.id === dest);
    if (!originZone || !destZone) return;

    const match = presets.find(
      (p) =>
        (p.origin_zone_id === orig && p.destination_zone_id === dest) ||
        (p.origin_zone_id === dest && p.destination_zone_id === orig)
    );

    if (match) {
      const traversed = match.traversed_zone_ids
        .map((id) => zones.find((z) => z.id === id))
        .filter((z): z is Zone => Boolean(z));
      setPlannedRoute({
        zones: traversed,
        estimatedMinutes: match.estimated_walk_minutes,
        advisoryKey: match.advisory_key,
      });
      setRouteSheetOpen(true);
      return;
    }

    const extras = casablancaZones.filter((z) => z.id !== orig && z.id !== dest);
    const traversed = extras.length > 0 ? [originZone, extras[0], destZone] : [originZone, destZone];
    setPlannedRoute({
      zones: traversed,
      estimatedMinutes: traversed.length * 9,
    });
    setRouteSheetOpen(true);
  };

  const handleClearRoute = () => {
    setPlannedRoute(null);
    setOriginId('');
    setDestinationId('');
    setRouteError(null);
  };

  const isLoading = geoLoading || statsLoading;
  const activeCityObj =
    PREVIEW_CITIES.find((c) => c.id === selectedCity) ?? PREVIEW_CITIES[0];
  const activeCityLabel = language === 'ar' ? activeCityObj.ar : activeCityObj.fr;
  const isCasablanca = selectedCity === 'Casablanca';

  return (
    <div className="flex flex-col">
      {/* Single Compact 2-Row Frosted Header (~98 px) */}
      <div className="sticky top-[58px] z-20 flex flex-col gap-1 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] px-3.5 py-1.5 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="truncate text-[1.125rem] font-extrabold leading-tight text-[var(--text-primary)]">
              {t('routes.title')}
            </h1>
            <select
              aria-label={t('heatmap.citySelectorLabel')}
              data-testid="city-selector"
              value={selectedCity}
              onChange={(e) => {
                const next = e.target.value as PreviewCityId;
                setSelectedCity(next);
                setSelectedArea(null);
                setSheetOpen(false);
              }}
              className="h-[34px] shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-[0.75rem] font-bold text-[var(--primary)] cursor-pointer"
            >
              {PREVIEW_CITIES.map((city) => (
                <option key={city.id} value={city.id}>
                  {language === 'ar' ? city.ar : city.fr}
                </option>
              ))}
            </select>
          </div>

          <div
            role="group"
            aria-label={t('heatmap.viewModes.label')}
            className="inline-flex shrink-0 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'map'}
              aria-label={t('heatmap.viewModes.map')}
              onClick={() => setViewMode('map')}
              className={cn(
                'inline-flex min-h-[36px] min-w-[40px] items-center justify-center gap-1 rounded-[var(--radius-sm)] px-2 text-[0.8125rem] font-bold transition-colors cursor-pointer',
                viewMode === 'map'
                  ? 'bg-[var(--bg-surface)] text-[var(--primary)] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              )}
            >
              <MapIcon className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">{t('heatmap.viewModes.map')}</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'list'}
              aria-label={t('heatmap.viewModes.list')}
              onClick={() => setViewMode('list')}
              className={cn(
                'inline-flex min-h-[36px] min-w-[40px] items-center justify-center gap-1 rounded-[var(--radius-sm)] px-2 text-[0.8125rem] font-bold transition-colors cursor-pointer',
                viewMode === 'list'
                  ? 'bg-[var(--bg-surface)] text-[var(--primary)] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              )}
            >
              <List className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">{t('heatmap.viewModes.list')}</span>
            </button>
          </div>
        </div>

        {!isLoading && !loadError && isCasablanca && (
          <MapFilters
            areaType={areaType}
            onAreaTypeChange={(next) => {
              setSelectedArea(null);
              setSheetOpen(false);
              setAreaType(next);
            }}
            timeBucket={timeBucket}
            onTimeBucketChange={(next) => {
              setSelectedArea(null);
              setSheetOpen(false);
              setTimeBucket(next);
            }}
            windowRange={windowRange}
            onWindowRangeChange={(next) => {
              setSelectedArea(null);
              setSheetOpen(false);
              setWindowRange(next);
            }}
          />
        )}
      </div>

      {/* Main Map / List Canvas */}
      {!isCasablanca ? (
        <div className="flex flex-col gap-3 px-4 py-5" data-testid="casablanca-only-empty">
          <EmptyState
            icon={<MapPin className="h-6 w-6" aria-hidden="true" />}
            title={t('heatmap.casablancaOnlyTitle')}
            description={t('heatmap.casablancaOnlyDesc', { city: activeCityLabel })}
            actionLabel={t('heatmap.backToCasablancaBtn')}
            onAction={() => setSelectedCity('Casablanca')}
          />
        </div>
      ) : isLoading && !neighborhoods ? (
        <div className="flex flex-col gap-3 px-4" aria-busy="true" aria-label={t('common.loading')}>
          <div className="grid grid-cols-2 gap-2">
            <Skeleton className="h-11" />
            <Skeleton className="h-11" />
          </div>
          <Skeleton className="h-[370px] w-full rounded-[var(--radius-lg)]" />
        </div>
      ) : loadError ? (
        <div className="px-4 py-4">
          <ErrorState
            onRetry={() => {
              void loadGeometries();
              void loadStats();
            }}
          />
        </div>
      ) : (
        <>
          {(tileFailed || (isOffline && !basemapCachedOffline)) && (
            <div className="px-4 pb-2.5">
              <Card className="border-[var(--warning-border)] bg-[var(--warning-soft)] p-3 text-[var(--warning-ink)]">
                <div className="flex items-start gap-2 text-[0.8125rem] font-semibold">
                  <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t('heatmap.offlineBanner')}</span>
                </div>
              </Card>
            </div>
          )}

          {statsLoading ? (
            <div className="px-4">
              <Skeleton className="h-[370px] w-full rounded-[var(--radius-lg)]" />
            </div>
          ) : !anyAboveThreshold ? (
            <div className="px-4">
              <EmptyState
                icon={<MapPin className="h-6 w-6" aria-hidden="true" />}
                title={t('heatmap.emptyTitle')}
                description={t('heatmap.emptyDesc', { min: MIN_REPORTS })}
                actionLabel={windowRange !== '90d' ? t('heatmap.widenWindowBtn') : undefined}
                onAction={windowRange !== '90d' ? () => setWindowRange('90d') : undefined}
              />
            </div>
          ) : viewMode === 'map' && neighborhoods && streets ? (
            <AreaLayer
              areaType={areaType}
              neighborhoods={neighborhoods}
              streets={streets}
              statsById={statsById}
              selectedAreaId={selectedArea?.areaId ?? null}
              highlightedNeighborhoodIds={highlightedNeighborhoodIds}
              stations={stations}
              showStations={showStations}
              onSelectStation={(st) => {
                setSelectedStation(st);
                setStationSheetOpen(true);
              }}
              onSelectArea={handleSelectArea}
              offline={isOffline}
              onTileFailure={() => setTileFailed(true)}
              onBasemapCachedOfflineChange={setBasemapCachedOffline}
              topStartOverlay={
                <>
                  <button
                    type="button"
                    aria-pressed={showStations}
                    onClick={handleToggleStations}
                    className={
                      showStations
                        ? 'inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--primary)] bg-[var(--primary-soft)] px-2.5 text-[0.75rem] font-bold text-[var(--primary-soft-ink)] shadow-sm cursor-pointer'
                        : 'inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-[0.75rem] font-semibold text-[var(--text-primary)] shadow-sm cursor-pointer'
                    }
                  >
                    <Shield className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                    <span>{t('stations.layerToggle')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNearestSheetOpen(true)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-[0.75rem] font-bold text-[var(--text-primary)] shadow-sm hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    <LocateFixed className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                    <span>{t('stations.nearestBtn')}</span>
                  </button>
                </>
              }
            />
          ) : (
            <div className="flex flex-col gap-2.5 px-4 pt-2.5">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setNearestSheetOpen(true)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[0.75rem] font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <LocateFixed className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                  <span>{t('stations.nearestBtn')}</span>
                </button>
              </div>
              <AreaListView areas={listItems} onSelectArea={handleSelectArea} />
            </div>
          )}

          {/* Collapsible Route Planner Bar + Frequent Routes + Legend */}
          <div className="flex flex-col gap-3 px-4 pt-3">
            <Card className="flex flex-col gap-2.5 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setRouteSheetOpen(true)}
                  className="inline-flex min-h-[44px] flex-1 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--primary)] px-3.5 py-2 text-start text-[0.9375rem] font-bold text-[var(--primary-ink)] shadow-xs cursor-pointer"
                >
                  <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t('routes.planOverlayBtn')}</span>
                </button>
                {plannedRoute && (
                  <button
                    type="button"
                    onClick={handleClearRoute}
                    aria-label={t('routes.clearRouteBtn')}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {presets.length > 0 && (
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {presets.map((preset) => {
                    const orig = zones.find((z) => z.id === preset.origin_zone_id);
                    const dest = zones.find((z) => z.id === preset.destination_zone_id);
                    if (!orig || !dest) return null;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setOriginId(orig.id);
                          setDestinationId(dest.id);
                          applyRouteSelection(orig.id, dest.id, preset);
                        }}
                        className="inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 px-3 py-1 text-[0.8125rem] font-semibold text-[var(--text-primary)] hover:bg-[var(--primary-soft)] cursor-pointer"
                      >
                        <Navigation className="h-3 w-3 text-[var(--primary)]" aria-hidden="true" />
                        <span>
                          {t(orig.name_key)} → {t(dest.name_key)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <p className="rounded-[var(--radius-sm)] border border-[var(--warning-border)] bg-[var(--warning-soft)] px-2.5 py-1.5 text-[0.75rem] font-semibold leading-snug text-[var(--warning-ink)]">
                {t('routes.stagingNotPublicNote')}
              </p>
            </Card>

            {showStations && stationsFromCache && (
              <Card className="border-[var(--warning-border)] bg-[var(--warning-soft)] p-3.5 text-[var(--warning-ink)]">
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-start gap-2 text-[0.8125rem] font-semibold">
                    <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t('stations.showingSavedData')}</span>
                  </div>
                  <EmergencyNumbers compact />
                </div>
              </Card>
            )}

            <HeatLegend />

            {showStations && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setFlagTargetStation(null);
                    setFlagSheetOpen(true);
                  }}
                  className="text-[0.8125rem] font-semibold text-[var(--primary)] underline cursor-pointer"
                >
                  {t('stations.reportMissingBtn')}
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Tapped Area Detail Sheet */}
      <AreaSheet
        area={selectedArea}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onReportHere={handleReportHere}
      />

      {/* Station Details, Nearest Stations, and Station Flag Sheets */}
      <StationSheet
        station={selectedStation}
        open={stationSheetOpen}
        onOpenChange={setStationSheetOpen}
        onReportProblem={(st) => {
          setFlagTargetStation(st);
          setStationSheetOpen(false);
          setFlagSheetOpen(true);
        }}
      />

      <NearestStationsSheet
        open={nearestSheetOpen}
        onOpenChange={setNearestSheetOpen}
        onSelectStation={(st) => {
          setSelectedStation(st);
          setStationSheetOpen(true);
        }}
      />

      <StationFlagForm
        station={flagTargetStation}
        open={flagSheetOpen}
        onOpenChange={setFlagSheetOpen}
      />

      {/* Merged Route Planner 3-Snap-Point Vaul Overlay Sheet (peek, half, full) */}
      <BottomSheet
        open={routeSheetOpen}
        onOpenChange={setRouteSheetOpen}
        snapPoints={['160px', 0.5, 0.9]}
        initialSnapPoint={0.5}
        title={t('routes.sheetTitle')}
        description={t('routes.sheetDesc')}
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--warning-border)] bg-[var(--warning-soft)] px-2.5 py-1.5 text-[var(--warning-ink)]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <div className="text-[0.75rem] leading-tight">
              <span className="font-bold">{t('routes.disclaimerTitle')}: </span>
              <span>{t('routes.disclaimerBody')}</span>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyRouteSelection(originId, destinationId);
            }}
            className="flex flex-col gap-2"
            noValidate
          >
            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex min-w-0 flex-col gap-1">
                <label
                  htmlFor="overlay-origin"
                  className="truncate text-[0.8125rem] font-semibold text-[var(--text-primary)]"
                >
                  {t('routes.originLabel')}
                </label>
                <select
                  id="overlay-origin"
                  value={originId}
                  onChange={(e) => {
                    setOriginId(e.target.value);
                    setRouteError(null);
                  }}
                  className="min-h-[44px] w-full rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-2 text-[0.875rem] text-[var(--text-primary)]"
                >
                  <option value="">{t('routes.selectPlaceholder')}</option>
                  {(casablancaZones.length > 0 ? casablancaZones : zones).map((z) => (
                    <option key={z.id} value={z.id}>
                      {t(z.name_key)} — {t(z.city_key)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex min-w-0 flex-col gap-1">
                <label
                  htmlFor="overlay-destination"
                  className="truncate text-[0.8125rem] font-semibold text-[var(--text-primary)]"
                >
                  {t('routes.destinationLabel')}
                </label>
                <select
                  id="overlay-destination"
                  value={destinationId}
                  onChange={(e) => {
                    setDestinationId(e.target.value);
                    setRouteError(null);
                  }}
                  className="min-h-[44px] w-full rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-2 text-[0.875rem] text-[var(--text-primary)]"
                >
                  <option value="">{t('routes.selectPlaceholder')}</option>
                  {(casablancaZones.length > 0 ? casablancaZones : zones).map((z) => (
                    <option key={z.id} value={z.id}>
                      {t(z.name_key)} — {t(z.city_key)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {routeError && (
              <p role="alert" className="text-[0.875rem] font-medium text-[var(--alert-soft-ink)]">
                {routeError}
              </p>
            )}

            <div className="flex gap-2">
              <Button type="submit" variant="primary" size="md" fullWidth>
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>{t('routes.planBtn')}</span>
              </Button>
              {plannedRoute && (
                <Button type="button" variant="outline" size="md" onClick={handleClearRoute}>
                  {t('routes.clearRouteBtn')}
                </Button>
              )}
            </div>
          </form>

          {plannedRoute && (
            <div className="flex flex-col gap-2.5 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[0.9375rem] font-bold text-[var(--text-primary)]">
                  {t('routes.traversedZonesTitle')}
                </h3>
                <Badge tone="primary">
                  {t('routes.estimatedWalk', { minutes: plannedRoute.estimatedMinutes })}
                </Badge>
              </div>

              {plannedRoute.advisoryKey && (
                <p className="rounded-[var(--radius-md)] bg-[var(--primary-soft)]/70 p-3 text-[0.875rem] text-[var(--primary-soft-ink)]">
                  {t(plannedRoute.advisoryKey)}
                </p>
              )}

              <p className="text-[0.8125rem] text-[var(--text-muted)]">
                {t('routes.highlightedAreasHint')}
              </p>

              <div className="flex flex-col gap-2">
                {plannedRoute.zones.map((z, idx) => {
                  const areaStat = neighborhoodStatsById.get(z.id);
                  const below =
                    !areaStat ||
                    areaStat.below_threshold ||
                    areaStat.report_count === null ||
                    areaStat.report_count < minDisplayThreshold;
                  return (
                    <Card key={z.id} className="flex flex-col gap-1.5 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="tabular-nums inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[0.8125rem] font-bold text-[var(--primary-soft-ink)]">
                            {formatNumber(idx + 1)}
                          </span>
                          <span className="font-bold text-[var(--text-primary)]">
                            {t(z.name_key)}
                          </span>
                        </div>
                        <Badge tone={below ? 'neutral' : 'warning'}>
                          {below
                            ? t('heatmap.belowThresholdTitle')
                            : t('common.unverifiedLabel')}
                        </Badge>
                      </div>
                      {!below && areaStat ? (
                        <p className="text-[0.875rem] text-[var(--text-secondary)]">
                          {t('heatmap.reportCountLabel', { count: areaStat.report_count! })}
                          {areaStat.last_report_at
                            ? ` · ${formatRelativeTime(areaStat.last_report_at)}`
                            : ''}
                        </p>
                      ) : (
                        <p className="text-[0.8125rem] text-[var(--text-muted)]">
                          {t('routes.belowThresholdNote')}
                        </p>
                      )}
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </BottomSheet>
    </div>
  );
};
