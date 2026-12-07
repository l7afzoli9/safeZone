import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { FeatureCollection, LineString, Polygon } from 'geojson';
import {
  AlertTriangle,
  Compass,
  ExternalLink,
  Info,
  Layers,
  List,
  LocateFixed,
  Map as MapIcon,
  Navigation,
  Search,
  Shield,
  WifiOff,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { getConsentedCurrentPosition } from '../services/geo';
import { searchWorldPlaces, type WorldPlaceResult } from '../services/geocoding';
import { storage } from '../services/storage';
import { toast } from '../components/ui/Toast';
import { cn } from '../lib/cn';
import type {
  AreaAggregate,
  AreaType,
  IncidentReport,
  NeighborhoodProperties,
  PoiCategory,
  PoiRecord,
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
import { ErrorState } from '../components/domain/EmptyState';
import { EmergencyNumbers } from '../components/domain/EmergencyNumbers';
import { AreaLayer } from '../components/domain/heatmap/AreaLayer';
import { AreaListView } from '../components/domain/heatmap/AreaListView';
import { AreaSheet, type SelectedAreaInfo } from '../components/domain/heatmap/AreaSheet';
import { HeatLegend } from '../components/domain/heatmap/HeatLegend';
import { MapFilters } from '../components/domain/heatmap/MapFilters';
import type { PoiLayerToggles } from '../components/domain/heatmap/PoiMarkersLayer';
import { NearestStationsSheet } from '../components/domain/stations/NearestStationsSheet';
import { StationFlagForm } from '../components/domain/stations/StationFlagForm';
import { StationSheet } from '../components/domain/stations/StationSheet';

const LazyPoiMarkersLayer = React.lazy(
  () => import('../components/domain/heatmap/PoiMarkersLayer')
);
const LazyPoiDrawer = React.lazy(
  () => import('../components/domain/heatmap/PoiDrawer')
);
const LazyPoiSheet = React.lazy(
  () => import('../components/domain/heatmap/PoiSheet')
);

const PREVIEW_CITIES = [
  { id: 'Casablanca', fr: 'Casablanca', ar: 'الدار البيضاء', en: 'Casablanca', lat: 33.586, lng: -7.632, zoom: 13 },
  { id: 'Rabat', fr: 'Rabat', ar: 'الرباط', en: 'Rabat', lat: 34.0209, lng: -6.8416, zoom: 12 },
  { id: 'Marrakech', fr: 'Marrakech', ar: 'مراكش', en: 'Marrakech', lat: 31.6295, lng: -7.9811, zoom: 12 },
  { id: 'World', fr: 'Monde', ar: 'العالم', en: 'World', lat: 24.0, lng: 0.0, zoom: 2 },
] as const;

type PreviewCityId = (typeof PREVIEW_CITIES)[number]['id'];

function buildCustomCorridor(
  originZone: Zone,
  destZone: Zone,
  candidates: Zone[]
): { zones: Zone[]; estimatedMinutes: number } {
  const [aLat, aLng] = originZone.center;
  const [bLat, bLng] = destZone.center;
  const cosLat = Math.cos(((aLat + bLat) / 2) * (Math.PI / 180));
  const abX = (bLng - aLng) * cosLat * 111.32;
  const abY = (bLat - aLat) * 110.57;
  const abLenSq = abX * abX + abY * abY;
  const abLenKm = Math.sqrt(abLenSq);

  const intermediates =
    abLenKm > 0.6
      ? candidates
          .filter((z) => z.id !== originZone.id && z.id !== destZone.id)
          .map((z) => {
            const pX = (z.center[1] - aLng) * cosLat * 111.32;
            const pY = (z.center[0] - aLat) * 110.57;
            const tProj = (pX * abX + pY * abY) / abLenSq;
            const perpDistKm = Math.hypot(pX - tProj * abX, pY - tProj * abY);
            return { zone: z, tProj, perpDistKm };
          })
          .filter(
            (item) =>
              item.tProj > 0.12 &&
              item.tProj < 0.88 &&
              item.perpDistKm <= Math.max(1.2, abLenKm * 0.45)
          )
          .sort((a, b) => a.perpDistKm - b.perpDistKm)
          .slice(0, 2)
          .sort((a, b) => a.tProj - b.tProj)
          .map((item) => item.zone)
      : [];

  const traversed = [originZone, ...intermediates, destZone];
  let totalKm = 0;
  for (let i = 1; i < traversed.length; i += 1) {
    const prev = traversed[i - 1];
    const curr = traversed[i];
    const dX = (curr.center[1] - prev.center[1]) * cosLat * 111.32;
    const dY = (curr.center[0] - prev.center[0]) * 110.57;
    totalKm += Math.hypot(dX, dY);
  }
  return {
    zones: traversed,
    estimatedMinutes: Math.max(5, Math.round(totalKm * 14)),
  };
}

export const HeatMapScreen: React.FC = () => {
  const { language, t, formatNumber, formatRelativeTime } = useI18n();
  const { session, zones, minDisplayThreshold } = useApp();
  const navigate = useNavigate();

  const [selectedCity, setSelectedCity] = useState<PreviewCityId>('Casablanca');
  const [flyToTarget, setFlyToTarget] = useState<{
    lat: number;
    lng: number;
    zoom?: number;
    seq: number;
  } | null>(null);
  const [worldQuery, setWorldQuery] = useState('');
  const [worldResults, setWorldResults] = useState<WorldPlaceResult[]>([]);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [areaType] = useState<AreaType>('neighborhood');
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [showNeighborhoods, setShowNeighborhoods] = useState(true);
  const [timeBucket, setTimeBucket] = useState<TimeBucketFilter>('all');
  const [windowRange, setWindowRange] = useState<RecencyWindow>('30d');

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
  const [reports, setReports] = useState<IncidentReport[]>([]);
  const [showIncidents, setShowIncidents] = useState(false);
  const [stationsFromCache, setStationsFromCache] = useState(false);
  const [selectedStation, setSelectedStation] = useState<StationRecord | null>(null);
  const [stationSheetOpen, setStationSheetOpen] = useState(false);

  // Nearby places (Casablanca static POI overlay)
  const [poiLayers, setPoiLayers] = useState<PoiLayerToggles>(() => storage.getPoiLayers());
  const [pois, setPois] = useState<PoiRecord[]>([]);
  const [poisSample, setPoisSample] = useState(false);
  const [poiDrawerOpen, setPoiDrawerOpen] = useState(false);
  const [selectedPoi, setSelectedPoi] = useState<PoiRecord | null>(null);
  const [poiSheetOpen, setPoiSheetOpen] = useState(false);

  const anyPoiEnabled = poiLayers.hospital || poiLayers.mosque || poiLayers.church;

  useEffect(() => {
    storage.setPoiLayers(poiLayers);
  }, [poiLayers]);

  useEffect(() => {
    if (selectedCity !== 'Casablanca' || (!anyPoiEnabled && !poiDrawerOpen)) return;
    let active = true;
    import('../services/poisLoader')
      .then(({ loadPois }) => loadPois())
      .then((res) => {
        if (!active) return;
        setPois(res.pois);
        setPoisSample(res.isSample);
      });
    return () => {
      active = false;
    };
  }, [selectedCity, anyPoiEnabled, poiDrawerOpen]);

  const togglePoiCategory = useCallback((cat: PoiCategory) => {
    setPoiLayers((prev) => ({ ...prev, [cat]: !prev[cat] }));
  }, []);

  const visiblePois = useMemo(
    () => pois.filter((p) => poiLayers[p.category]),
    [pois, poiLayers]
  );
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

  const handleToggleIncidents = () => {
    const next = !showIncidents;
    setShowIncidents(next);
    if (next) {
      void api.getReports().then(setReports).catch(() => {});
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
    void api.getReports().then(setReports).catch(() => {});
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

  const casablancaZones = useMemo(
    () => zones.filter((z) => z.city_key === 'zones.cities.casablanca'),
    [zones]
  );

  const highlightedNeighborhoodIds = useMemo(() => {
    if (!plannedRoute) return undefined;
    return new Set(plannedRoute.zones.map((z) => z.id));
  }, [plannedRoute]);

  const listItems = useMemo<SelectedAreaInfo[]>(() => {
    if (!neighborhoods) return [];
    return neighborhoods.features.map((f) => ({
      areaType: 'neighborhood',
      areaId: f.properties.id,
      name: language === 'ar' ? f.properties.name_ar : f.properties.name_fr,
      stats: statsById.get(f.properties.id) ?? null,
    }));
  }, [neighborhoods, language, statsById]);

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
      storage.addRecentPathZoneIds(traversed.map((z) => z.id));
      for (const z of traversed) {
        storage.addRecentPlace({ zoneId: z.id, lat: z.center[0], lng: z.center[1] });
      }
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
      storage.addRecentPathZoneIds(traversed.map((z) => z.id));
      for (const z of traversed) {
        storage.addRecentPlace({ zoneId: z.id, lat: z.center[0], lng: z.center[1] });
      }
      setPlannedRoute({
        zones: traversed,
        estimatedMinutes: match.estimated_walk_minutes,
        advisoryKey: match.advisory_key,
      });
      setRouteSheetOpen(true);
      return;
    }

    const custom = buildCustomCorridor(originZone, destZone, casablancaZones);
    storage.addRecentPathZoneIds(custom.zones.map((z) => z.id));
    for (const z of custom.zones) {
      storage.addRecentPlace({ zoneId: z.id, lat: z.center[0], lng: z.center[1] });
    }
    setPlannedRoute({
      zones: custom.zones,
      estimatedMinutes: custom.estimatedMinutes,
    });
    setRouteSheetOpen(true);
  };

  const handleClearRoute = () => {
    setPlannedRoute(null);
    setOriginId('');
    setDestinationId('');
    setRouteError(null);
  };

  useEffect(() => {
    const q = worldQuery.trim();
    if (q.length < 2) {
      setWorldResults([]);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void searchWorldPlaces(q, language, controller.signal).then((rows) => {
        if (!controller.signal.aborted) {
          setWorldResults(rows);
        }
      });
    }, 320);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [worldQuery, language]);

  useEffect(() => {
    if (!session?.location_consent) {
      setUserCoords(null);
      return;
    }
    let cancelled = false;
    void getConsentedCurrentPosition(true, {
      enableHighAccuracy: false,
      timeout: 6000,
      maximumAge: 60000,
    }).then((coords) => {
      if (cancelled || !coords) return;
      setUserCoords({ lat: coords.latitude, lng: coords.longitude });
    });
    return () => {
      cancelled = true;
    };
  }, [session?.location_consent]);

  const handleRecenterUser = useCallback(async () => {
    if (!session?.location_consent) {
      toast.info(t('report.zoneDetectUnavailable'));
      return;
    }
    const coords = await getConsentedCurrentPosition(true, {
      enableHighAccuracy: true,
      timeout: 6000,
      maximumAge: 15000,
    });
    if (!coords) {
      if (userCoords) {
        setFlyToTarget((prev) => ({
          lat: userCoords.lat,
          lng: userCoords.lng,
          zoom: 15,
          seq: (prev?.seq ?? 0) + 1,
        }));
      } else {
        toast.info(t('report.zoneDetectUnavailable'));
      }
      return;
    }
    const next = { lat: coords.latitude, lng: coords.longitude };
    setUserCoords(next);
    setFlyToTarget((prev) => ({
      lat: next.lat,
      lng: next.lng,
      zoom: 15,
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, [session?.location_consent, t, userCoords]);

  const isLoading = geoLoading || statsLoading;
  const isCasablanca = selectedCity === 'Casablanca';

  return (
    <div className="flex flex-col">
      {/* Single Compact 2-Row Frosted Header (~98 px) */}
      <div
        data-tour="routes-controls"
        className="sticky top-[calc(env(safe-area-inset-top,0px)+58px)] z-20 flex flex-col gap-1 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] px-3.5 py-1.5 backdrop-blur-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
          <div className="flex items-center gap-1.5">
            <h1 className="font-display whitespace-nowrap text-[1.0625rem] font-bold leading-tight text-[var(--text-primary)]">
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
                const cityObj = PREVIEW_CITIES.find((c) => c.id === next);
                if (cityObj) {
                  setFlyToTarget((prev) => ({
                    lat: cityObj.lat,
                    lng: cityObj.lng,
                    zoom: cityObj.zoom,
                    seq: (prev?.seq ?? 0) + 1,
                  }));
                }
              }}
              className="inline-flex min-h-[44px] shrink-0 items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-0 text-[0.8125rem] leading-none font-bold text-[var(--brand-accent-ink)] cursor-pointer"
            >
              {PREVIEW_CITIES.map((city) => (
                <option key={city.id} value={city.id}>
                  {language === 'ar' ? city.ar : language === 'en' ? city.en : city.fr}
                </option>
              ))}
            </select>
          </div>

          <div
            role="group"
            aria-label={t('heatmap.viewModes.label')}
            className="inline-flex shrink-0 items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'map'}
              onClick={() => setViewMode('map')}
              className={cn(
                'inline-flex min-h-[40px] items-center gap-1 rounded-full px-2.5 text-[0.75rem] font-bold transition-colors cursor-pointer',
                viewMode === 'map'
                  ? 'bg-[var(--primary)] text-[var(--primary-ink)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('heatmap.viewModes.map')}</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={cn(
                'inline-flex min-h-[40px] items-center gap-1 rounded-full px-2.5 text-[0.75rem] font-bold transition-colors cursor-pointer',
                viewMode === 'list'
                  ? 'bg-[var(--primary)] text-[var(--primary-ink)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('heatmap.viewModes.list')}</span>
            </button>
          </div>
        </div>

        {/* Global place search input */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            enterKeyHint="search"
            value={worldQuery}
            onChange={(e) => setWorldQuery(e.target.value)}
            placeholder={t('heatmap.worldSearchPlaceholder')}
            aria-label={t('heatmap.worldSearchPlaceholder')}
            className="min-h-[44px] w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] ps-9 pe-11 text-[0.875rem] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          {worldQuery && (
            <button
              type="button"
              onClick={() => {
                setWorldQuery('');
                setWorldResults([]);
              }}
              aria-label={t('common.close')}
              className="absolute end-0.5 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          {worldResults.length > 0 && (
            <div className="absolute inset-x-0 top-12 z-30 flex flex-col gap-0.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 shadow-[var(--shadow-elevated)]">
              {worldResults.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => {
                    setWorldQuery(place.label);
                    setWorldResults([]);
                    setViewMode('map');
                    setFlyToTarget((prev) => ({
                      lat: place.lat,
                      lng: place.lng,
                      zoom: 13,
                      seq: (prev?.seq ?? 0) + 1,
                    }));
                  }}
                  className="flex min-h-[44px] items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2.5 py-1 text-start text-[0.8125rem] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <span className="truncate font-bold text-[var(--text-primary)]">{place.label}</span>
                  <span className="truncate text-[0.6875rem] text-[var(--text-secondary)]">{place.sublabel}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {!isLoading && !loadError && (
          <MapFilters
            showNeighborhoods={showNeighborhoods}
            onToggleNeighborhoods={() => {
              setSelectedArea(null);
              setSheetOpen(false);
              setShowNeighborhoods((prev) => !prev);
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
      {!isCasablanca && (
        <div className="px-3.5 pt-2">
          <div className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-[0.75rem] text-[var(--text-secondary)]">
            <span>{t('heatmap.worldCityDesc')}</span>
            <button
              type="button"
              onClick={() => {
                setSelectedCity('Casablanca');
                setFlyToTarget((prev) => ({
                  lat: 33.586,
                  lng: -7.632,
                  zoom: 13,
                  seq: (prev?.seq ?? 0) + 1,
                }));
              }}
              className="shrink-0 font-bold text-[var(--primary)] underline cursor-pointer"
            >
              {t('heatmap.backToCasablancaBtn')}
            </button>
          </div>
        </div>
      )}

      {isLoading && !neighborhoods ? (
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

          {statsLoading && stats.length === 0 ? (
            <div className="px-4">
              <Skeleton className="h-[370px] w-full rounded-[var(--radius-lg)]" />
            </div>
          ) : viewMode === 'list' ? (
            <div className="flex flex-col gap-2.5 px-4 pt-3">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setNearestSheetOpen(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-[0.8125rem] font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <LocateFixed className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                  <span>{t('stations.nearestBtn')}</span>
                </button>
              </div>
              <AreaListView areas={listItems} onSelectArea={handleSelectArea} />
            </div>
          ) : neighborhoods && streets ? (
            <AreaLayer
              areaType={areaType}
              neighborhoods={neighborhoods}
              streets={streets}
              statsById={statsById}
              selectedAreaId={selectedArea?.areaId ?? null}
              highlightedNeighborhoodIds={highlightedNeighborhoodIds}
              stations={stations}
              showStations={showStations}
              showNeighborhoods={showNeighborhoods}
              reports={reports}
              showIncidents={showIncidents}
              zones={zones}
              onSelectStation={(st) => {
                setSelectedStation(st);
                setStationSheetOpen(true);
              }}
              onSelectArea={handleSelectArea}
              offline={isOffline}
              onTileFailure={() => setTileFailed(true)}
              onBasemapCachedOfflineChange={setBasemapCachedOffline}
              flyToTarget={flyToTarget}
              userCoords={userCoords}
              onRecenterUser={() => void handleRecenterUser()}
              topStartOverlay={
                <>
                  <button
                    type="button"
                    aria-pressed={anyPoiEnabled}
                    onClick={() => setPoiDrawerOpen(true)}
                    className={
                      anyPoiEnabled
                        ? 'inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-[var(--brand-accent)] bg-[var(--primary)] px-3.5 text-[0.75rem] font-bold text-[var(--primary-ink)] shadow-sm cursor-pointer'
                        : 'inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-glass)] px-3.5 text-[0.75rem] font-semibold text-[var(--text-primary)] shadow-sm backdrop-blur-md cursor-pointer'
                    }
                  >
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('pois.layerTitle')}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={showStations}
                    onClick={handleToggleStations}
                    className={
                      showStations
                        ? 'inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-[var(--brand-accent)] bg-[var(--primary)] px-3.5 text-[0.75rem] font-bold text-[var(--primary-ink)] shadow-sm cursor-pointer'
                        : 'inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-glass)] px-3.5 text-[0.75rem] font-semibold text-[var(--text-primary)] shadow-sm backdrop-blur-md cursor-pointer'
                    }
                  >
                    <Shield className="h-3.5 w-3.5 text-[var(--brand-accent)]" aria-hidden="true" />
                    <span>{t('stations.layerToggle')}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={showIncidents}
                    onClick={handleToggleIncidents}
                    className={
                      showIncidents
                        ? 'inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-[var(--brand-accent)] bg-[var(--primary)] px-3.5 text-[0.75rem] font-bold text-[var(--primary-ink)] shadow-sm cursor-pointer'
                        : 'inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-glass)] px-3.5 text-[0.75rem] font-semibold text-[var(--text-primary)] shadow-sm backdrop-blur-md cursor-pointer'
                    }
                  >
                    <AlertTriangle className="h-3.5 w-3.5 text-[var(--brand-accent)]" aria-hidden="true" />
                    <span>{t('heatmap.incidentsLayerToggle')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNearestSheetOpen(true)}
                    className="inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-glass)] px-3.5 text-[0.75rem] font-bold text-[var(--text-primary)] shadow-sm backdrop-blur-md hover:bg-[var(--bg-surface)] cursor-pointer"
                  >
                    <LocateFixed className="h-3.5 w-3.5 text-[var(--brand-accent)]" aria-hidden="true" />
                    <span>{t('stations.nearestBtn')}</span>
                  </button>
                </>
              }
            >
              {anyPoiEnabled && (
                <React.Suspense fallback={null}>
                  <LazyPoiMarkersLayer
                    pois={pois}
                    enabledLayers={poiLayers}
                    language={language}
                    onSelectPoi={(poi) => {
                      setSelectedPoi(poi);
                      setPoiSheetOpen(true);
                    }}
                  />
                </React.Suspense>
              )}
            </AreaLayer>
          ) : null}

          {/* Collapsible Route Planner Bar + Frequent Routes + Legend */}
          <div className="flex flex-col gap-3 px-4 pt-3">
            <Card data-tour="routes-planner" className="flex flex-col gap-2.5 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setRouteSheetOpen(true)}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-[var(--primary)] px-4 py-2 text-[0.9375rem] font-bold text-[var(--primary-ink)] shadow-xs transition-transform active:scale-[0.98] cursor-pointer"
                >
                  <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t('routes.planOverlayBtn')}</span>
                </button>
                {plannedRoute && (
                  <button
                    type="button"
                    onClick={handleClearRoute}
                    aria-label={t('routes.clearRouteBtn')}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {presets.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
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
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 px-3 py-1.5 text-[0.8125rem] font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--primary)]/40 hover:bg-[var(--primary-soft)] cursor-pointer"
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
                  className="inline-flex min-h-[44px] items-center px-3 text-[0.8125rem] font-semibold text-[var(--primary)] underline cursor-pointer"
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
      {poiSheetOpen && selectedPoi && (
        <React.Suspense fallback={null}>
          <LazyPoiSheet
            poi={selectedPoi}
            open={poiSheetOpen}
            onOpenChange={setPoiSheetOpen}
          />
        </React.Suspense>
      )}

      {poiDrawerOpen && (
        <React.Suspense fallback={null}>
          <LazyPoiDrawer
            open={poiDrawerOpen}
            onOpenChange={setPoiDrawerOpen}
            poiLayers={poiLayers}
            onToggleCategory={togglePoiCategory}
            poisSample={poisSample}
            anyPoiEnabled={anyPoiEnabled}
            visiblePois={visiblePois}
            onSelectPoi={(poi) => {
              setPoiDrawerOpen(false);
              setSelectedPoi(poi);
              setPoiSheetOpen(true);
            }}
          />
        </React.Suspense>
      )}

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
                <span>{t('routes.showInMapBtn')}</span>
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

              {plannedRoute.zones.length >= 2 && (
                <a
                  href={`https://www.google.com/maps/dir/?api=1&origin=${plannedRoute.zones[0].center[0]},${plannedRoute.zones[0].center[1]}&destination=${plannedRoute.zones[plannedRoute.zones.length - 1].center[0]},${plannedRoute.zones[plannedRoute.zones.length - 1].center[1]}&travelmode=walking`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-[0.875rem] font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t('routes.openInGoogleMapsBtn')}</span>
                </a>
              )}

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
                        {below && (
                          <Badge tone="neutral">
                            {t('heatmap.belowThresholdTitle')}
                          </Badge>
                        )}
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
