import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CircleMarker,
  GeoJSON,
  MapContainer,
  Tooltip,
  ZoomControl,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { LocateFixed } from 'lucide-react';
import type { Feature, FeatureCollection, LineString, Polygon } from 'geojson';
import { bbox as turfBbox, centerOfMass } from '@turf/turf';
import 'leaflet/dist/leaflet.css';
import { getAreaColors, MAP_ZOOM } from '../../../constants/safety';
import { useTheme } from '../../../context/ThemeContext';
import { useI18n } from '../../../i18n';
import type {
  AreaAggregate,
  AreaType,
  IncidentReport,
  NeighborhoodProperties,
  StationRecord,
  StreetProperties,
  Zone,
} from '../../../types';
import { cn } from '../../../lib/cn';
import type { SelectedAreaInfo } from './AreaSheet';
import { StationLayer } from '../stations/StationLayer';
import { PmtilesBasemapLayer, isBasemapCached } from './PmtilesBasemapLayer';
import { BASEMAP_PALETTES } from './openMapTilesStyle';
import { ThermalOverlay, type ThermalPoint } from './ThermalOverlay';
import { IncidentIconsLayer } from './IncidentIconsLayer';

interface AreaLayerProps {
  areaType: AreaType;
  neighborhoods: FeatureCollection<Polygon, NeighborhoodProperties>;
  streets: FeatureCollection<LineString, StreetProperties>;
  statsById: Map<string, AreaAggregate>;
  selectedAreaId: string | null;
  highlightedNeighborhoodIds?: Set<string>;
  stations?: StationRecord[];
  showStations?: boolean;
  showNeighborhoods?: boolean;
  reports?: IncidentReport[];
  showIncidents?: boolean;
  zones?: Zone[];
  onSelectStation?: (station: StationRecord) => void;
  onSelectArea: (area: SelectedAreaInfo) => void;
  offline: boolean;
  onTileFailure?: () => void;
  onBasemapCachedOfflineChange?: (cached: boolean) => void;
  flyToTarget?: { lat: number; lng: number; zoom?: number; seq: number } | null;
  userCoords?: { lat: number; lng: number } | null;
  onRecenterUser?: () => void;
  topStartOverlay?: React.ReactNode;
  children?: React.ReactNode;
}

const FitBoundsHelper: React.FC<{
  collection: FeatureCollection<Polygon | LineString>;
}> = ({ collection }) => {
  const map = useMap();
  const hasFitRef = useRef(false);

  useEffect(() => {
    if (hasFitRef.current || collection.features.length === 0) return;
    const [minLng, minLat, maxLng, maxLat] = turfBbox(collection);
    if (
      Number.isFinite(minLat) &&
      Number.isFinite(minLng) &&
      Number.isFinite(maxLat) &&
      Number.isFinite(maxLng)
    ) {
      hasFitRef.current = true;
      map.fitBounds(
        [
          [minLat, minLng],
          [maxLat, maxLng],
        ],
        { padding: [22, 22], maxZoom: MAP_ZOOM.default, animate: false }
      );
    }
  }, [collection, map]);

  return null;
};

const FlyToController: React.FC<{
  target?: { lat: number; lng: number; zoom?: number; seq: number } | null;
}> = ({ target }) => {
  const map = useMap();

  useEffect(() => {
    if (!target) return;
    map.flyTo([target.lat, target.lng], target.zoom ?? MAP_ZOOM.default, {
      duration: 0.6,
    });
  }, [map, target]);

  return null;
};

const ZoomWatcher: React.FC<{ onZoomChange: (zoom: number) => void }> = ({
  onZoomChange,
}) => {
  useMapEvents({
    zoomend: (e) => {
      onZoomChange(e.target.getZoom());
    },
  });
  return null;
};

export const AreaLayer: React.FC<AreaLayerProps> = ({
  areaType,
  neighborhoods,
  streets,
  statsById,
  selectedAreaId,
  highlightedNeighborhoodIds,
  stations = [],
  showStations = false,
  showNeighborhoods = true,
  reports = [],
  showIncidents = false,
  zones = [],
  onSelectStation,
  onSelectArea,
  offline,
  onTileFailure,
  onBasemapCachedOfflineChange,
  flyToTarget,
  userCoords,
  onRecenterUser,
  topStartOverlay,
  children,
}) => {
  const { language, dir, t, formatNumber } = useI18n();
  const { resolvedTheme } = useTheme();
  const [zoom, setZoom] = useState<number>(MAP_ZOOM.default);
  const [basemapFailed, setBasemapFailed] = useState(false);
  const [basemapCachedOffline, setBasemapCachedOffline] = useState<boolean>(!offline);
  const [worldTilesActive, setWorldTilesActive] = useState<boolean>(!offline);

  useEffect(() => {
    if (!offline) {
      setBasemapFailed(false);
      setBasemapCachedOffline(true);
      onBasemapCachedOfflineChange?.(false);
      return;
    }

    let cancelled = false;
    void isBasemapCached().then((cached) => {
      if (cancelled) return;
      setBasemapCachedOffline(cached);
      onBasemapCachedOfflineChange?.(cached);
      if (cached) setBasemapFailed(false);
    });

    return () => {
      cancelled = true;
    };
  }, [offline, onBasemapCachedOfflineChange]);

  const handleBasemapFailure = useCallback(() => {
    setBasemapFailed(true);
    onTileFailure?.();
  }, [onTileFailure]);

  const handleCacheReady = useCallback(() => {
    if (offline) {
      setBasemapCachedOffline(true);
      onBasemapCachedOfflineChange?.(true);
    }
  }, [offline, onBasemapCachedOfflineChange]);

  const useFallback = basemapFailed || (offline && !basemapCachedOffline);

  const neighborhoodNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const f of neighborhoods.features) {
      map.set(
        f.properties.id,
        language === 'ar' ? f.properties.name_ar : f.properties.name_fr
      );
    }
    return map;
  }, [neighborhoods, language]);

  const activeCollection = useMemo<FeatureCollection<Polygon | LineString>>(() => {
    return areaType === 'neighborhood' ? neighborhoods : streets;
  }, [areaType, neighborhoods, streets]);

  const thermalPoints = useMemo<ThermalPoint[]>(() => {
    const pts: ThermalPoint[] = [];
    let maxCount = 0;
    for (const f of activeCollection.features) {
      const id = (f.properties as { id?: string } | undefined)?.id;
      const st = id ? statsById.get(id) : undefined;
      if (st && !st.below_threshold && st.report_count !== null) {
        if (st.report_count > maxCount) maxCount = st.report_count;
      }
    }
    const denom = Math.max(25, maxCount);
    for (const f of activeCollection.features) {
      const id = (f.properties as { id?: string } | undefined)?.id;
      const st = id ? statsById.get(id) : undefined;
      if (!st || st.below_threshold || st.report_count === null) continue;
      const c = centerOfMass(f);
      const [lng, lat] = c.geometry.coordinates;
      pts.push({
        lat,
        lng,
        weight: Math.min(1, Math.max(0.22, st.report_count / denom)),
      });
    }
    return pts;
  }, [activeCollection, statsById]);

  const getLocalizedName = (props: NeighborhoodProperties | StreetProperties): string => {
    return language === 'ar' ? props.name_ar : props.name_fr;
  };

  const buildSelectedInfo = (
    feature: Feature<Polygon | LineString, NeighborhoodProperties | StreetProperties>
  ): SelectedAreaInfo => {
    const props = feature.properties;
    const isStreet = 'neighborhood_id' in props;
    const stats = statsById.get(props.id) ?? null;
    return {
      areaType: isStreet ? 'street' : 'neighborhood',
      areaId: props.id,
      name: getLocalizedName(props),
      parentNeighborhoodId: isStreet ? props.neighborhood_id : undefined,
      parentNeighborhoodName: isStreet
        ? neighborhoodNameById.get(props.neighborhood_id) ?? null
        : null,
      stats,
    };
  };

  // Zoom-scaled street weight: calm & readable without building-level ambiguity
  const streetWeight = useMemo(() => {
    if (zoom <= 12) return 4;
    if (zoom === 13) return 5;
    if (zoom === 14) return 6;
    return 7;
  }, [zoom]);

  const highlightSig = useMemo(
    () => (highlightedNeighborhoodIds ? Array.from(highlightedNeighborhoodIds).sort().join(',') : ''),
    [highlightedNeighborhoodIds]
  );

  const highlightedCollection = useMemo<FeatureCollection<Polygon, NeighborhoodProperties>>(
    () => ({
      type: 'FeatureCollection',
      features: neighborhoods.features.filter((f) =>
        highlightedNeighborhoodIds?.has(f.properties.id) ?? false
      ),
    }),
    [neighborhoods, highlightedNeighborhoodIds]
  );

  const renderKey = useMemo(() => {
    const statsSig = Array.from(statsById.entries())
      .map(([id, s]) => `${id}:${s.below_threshold ? 'x' : s.report_count}`)
      .join('|');
    return `${areaType}-${showNeighborhoods ? 'on' : 'off'}-${resolvedTheme}-${language}-${zoom}-${selectedAreaId ?? 'none'}-${highlightSig}-${statsSig}`;
  }, [areaType, showNeighborhoods, resolvedTheme, language, zoom, selectedAreaId, highlightSig, statsById]);

  // Offline SVG schematic fallback using @turf/turf bbox
  const svgProjection = useMemo(() => {
    const allBounds = turfBbox(neighborhoods);
    const [minLng, minLat, maxLng, maxLat] = allBounds;
    const w = 340;
    const h = 300;
    const pad = 16;
    const lngSpan = Math.max(0.005, maxLng - minLng);
    const latSpan = Math.max(0.005, maxLat - minLat);

    const project = ([lng, lat]: [number, number]): [number, number] => {
      const x = pad + ((lng - minLng) / lngSpan) * (w - pad * 2);
      const y = h - pad - ((lat - minLat) / latSpan) * (h - pad * 2);
      return [x, y];
    };

    const polyToPath = (coords: number[][][]): string => {
      const ring = coords[0] ?? [];
      return ring
        .map((pt, idx) => {
          const [x, y] = project([pt[0], pt[1]]);
          return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ') + ' Z';
    };

    const lineToPath = (coords: number[][]): string => {
      return coords
        .map((pt, idx) => {
          const [x, y] = project([pt[0], pt[1]]);
          return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');
    };

    const labels = neighborhoods.features.map((f) => {
      const c = centerOfMass(f);
      const [x, y] = project(c.geometry.coordinates as [number, number]);
      return {
        id: f.properties.id,
        name: getLocalizedName(f.properties),
        x,
        y,
      };
    });

    return { w, h, polyToPath, lineToPath, labels };
  }, [neighborhoods, language]);

  if (useFallback) {
    return (
      <div
        className="relative isolate z-0 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 shadow-[var(--shadow-card)]"
        aria-label={t('heatmap.mapAriaLabel')}
      >
        <svg
          viewBox={`0 0 ${svgProjection.w} ${svgProjection.h}`}
          className="h-[320px] w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
          role="img"
          aria-label={t('heatmap.mapAriaLabel')}
        >
          {/* Always draw neighborhood outlines calmly */}
          {neighborhoods.features.map((f) => {
            const stats = statsById.get(f.properties.id) ?? null;
            const isBelow =
              areaType === 'neighborhood'
                ? !stats || stats.below_threshold
                : true;
            const colors =
              areaType === 'neighborhood'
                ? getAreaColors(stats?.report_count ?? null, isBelow, resolvedTheme)
                : {
                    fill: 'transparent',
                    stroke: resolvedTheme === 'dark' ? '#2B3B45' : '#D5D2CA',
                    fillOpacity: 0,
                    dashArray: undefined,
                  };
            const isSelected =
              areaType === 'neighborhood' && selectedAreaId === f.properties.id;
            const isHighlighted =
              highlightedNeighborhoodIds?.has(f.properties.id) ?? false;

            return (
              <path
                key={f.properties.id}
                d={svgProjection.polyToPath(f.geometry.coordinates)}
                fill={isBelow && !isHighlighted ? 'transparent' : colors.fill}
                fillOpacity={
                  areaType === 'neighborhood'
                    ? isBelow && !isSelected && !isHighlighted
                      ? 0
                      : colors.fillOpacity
                    : isHighlighted
                      ? 0.14
                      : 0
                }
                stroke={
                  isHighlighted
                    ? resolvedTheme === 'dark'
                      ? '#A89EFF'
                      : '#231A7A'
                    : isBelow && !isSelected
                      ? 'none'
                      : colors.stroke
                }
                strokeWidth={isSelected || isHighlighted ? 3 : 1.5}
                strokeDasharray={isHighlighted ? undefined : colors.dashArray}
                className={cn(areaType === 'neighborhood' && 'cursor-pointer')}
                onClick={
                  areaType === 'neighborhood'
                    ? () => onSelectArea(buildSelectedInfo(f))
                    : undefined
                }
              />
            );
          })}

          {/* Street segments when Streets mode is active (hide grey below-threshold lines) */}
          {areaType === 'street' &&
            streets.features.map((f) => {
              const stats = statsById.get(f.properties.id) ?? null;
              const isBelow = !stats || stats.below_threshold;
              const isSelected = selectedAreaId === f.properties.id;
              if (isBelow && !isSelected) return null;
              const colors = getAreaColors(
                stats?.report_count ?? null,
                isBelow,
                resolvedTheme
              );
              return (
                <React.Fragment key={f.properties.id}>
                  {/* Halo for above-threshold streets */}
                  {!isBelow && (
                    <path
                      d={svgProjection.lineToPath(f.geometry.coordinates)}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth={streetWeight + 2}
                      strokeLinecap="round"
                      strokeDasharray={colors.dashArray}
                      className="pointer-events-none"
                    />
                  )}
                  <path
                    d={svgProjection.lineToPath(f.geometry.coordinates)}
                    fill="none"
                    stroke={isBelow ? colors.stroke : colors.fill}
                    strokeWidth={isSelected ? 8 : streetWeight}
                    strokeLinecap="round"
                    strokeDasharray={colors.dashArray}
                    className="cursor-pointer"
                    onClick={() => onSelectArea(buildSelectedInfo(f))}
                  />
                </React.Fragment>
              );
            })}

          {/* Centroid neighborhood labels */}
          {svgProjection.labels.map((lbl) => (
            <text
              key={lbl.id}
              x={lbl.x}
              y={lbl.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="pointer-events-none fill-[var(--text-primary)] text-[10px] font-bold"
            >
              {lbl.name}
            </text>
          ))}
        </svg>
      </div>
    );
  }

  return (
      <div className="relative isolate z-0 mx-3 mt-2 overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] shadow-[var(--shadow-card)]">
      {topStartOverlay && (
        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-[500] pe-12">
          <div className="no-scrollbar pointer-events-auto flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5">
            {topStartOverlay}
          </div>
        </div>
      )}

      <div className="relative" data-map-zoom={zoom}>
        <MapContainer
          center={[33.586, -7.632]}
          zoom={MAP_ZOOM.default}
          minZoom={MAP_ZOOM.min}
          maxZoom={MAP_ZOOM.max}
          zoomControl={false}
          zoomAnimation={false}
          scrollWheelZoom
          worldCopyJump
          attributionControl={false}
          style={{ backgroundColor: BASEMAP_PALETTES[resolvedTheme].canvas }}
          className="h-[400px] w-full"
          aria-label={t('heatmap.mapAriaLabel')}
        >
          <ZoomControl position={dir === 'rtl' ? 'topleft' : 'topright'} />
          <ZoomWatcher onZoomChange={setZoom} />
          <FitBoundsHelper collection={activeCollection} />
          <FlyToController target={flyToTarget} />

          {/* Self-hosted OpenMapTiles PMTiles base map with world online layer & offline fallback */}
          <PmtilesBasemapLayer
            onFailure={handleBasemapFailure}
            onCacheReady={handleCacheReady}
            onWorldTilesChange={setWorldTilesActive}
          />

          {/* Route planner corridor highlight when an origin/destination route is active */}
          {highlightedCollection.features.length > 0 && (
            <GeoJSON
              key={`route-highlights-${resolvedTheme}-${highlightSig}`}
              data={highlightedCollection}
              interactive={false}
              style={() => ({
                color: resolvedTheme === 'dark' ? '#7C6BFF' : '#3729B8',
                weight: 2.5,
                fillColor: resolvedTheme === 'dark' ? '#7C6BFF' : '#5B4CF5',
                fillOpacity: 0.16,
              })}
            />
          )}

          {/* Thermal Density Glow Layer (aggregated area centroids only) */}
          <ThermalOverlay points={thermalPoints} />

          {/* Current user location marker when location consent is enabled */}
          {userCoords && (
            <>
              <CircleMarker
                center={[userCoords.lat, userCoords.lng]}
                radius={14}
                pathOptions={{
                  color: '#3B82F6',
                  weight: 1,
                  opacity: 0.35,
                  fillColor: '#3B82F6',
                  fillOpacity: 0.18,
                }}
                interactive={false}
              />
              <CircleMarker
                center={[userCoords.lat, userCoords.lng]}
                radius={6}
                pathOptions={{
                  color: '#FFFFFF',
                  weight: 2.5,
                  opacity: 1,
                  fillColor: '#2563EB',
                  fillOpacity: 1,
                }}
              >
                <Tooltip direction="top" offset={[0, -6]}>
                  {t('heatmap.myLocationLabel')}
                </Tooltip>
              </CircleMarker>
            </>
          )}

        {/* Active interactive layer (below-threshold grey lines hidden) */}
        <GeoJSON
          key={renderKey}
          data={activeCollection}
          style={(feature) => {
            const id = feature?.properties?.id as string | undefined;
            const neighborId = feature?.properties?.neighborhood_id as string | undefined;
            const stats = id ? statsById.get(id) ?? null : null;
            const isBelow = !stats || stats.below_threshold;
            const colors = getAreaColors(
              stats?.report_count ?? null,
              isBelow,
              resolvedTheme
            );
            const isSelected = id === selectedAreaId;
            const isHighlighted =
              areaType === 'street'
                ? neighborId
                  ? highlightedNeighborhoodIds?.has(neighborId) ?? false
                  : false
                : id
                  ? highlightedNeighborhoodIds?.has(id) ?? false
                  : false;

            if (areaType === 'street') {
              if (!showNeighborhoods && !isSelected && !isHighlighted) {
              return {
                weight: 0,
                opacity: 0,
                fillOpacity: 0,
              };
            }

            if (isBelow && !isSelected && !isHighlighted) {
                return {
                  weight: 0,
                  opacity: 0,
                  fillOpacity: 0,
                };
              }
              return {
                color: isBelow ? colors.stroke : colors.fill,
                weight: isSelected ? streetWeight + 3 : isHighlighted ? streetWeight + 2 : streetWeight,
                opacity: isHighlighted ? 1 : 0.92,
                lineCap: 'round',
                lineJoin: 'round',
                dashArray: colors.dashArray,
              };
            }

            if (!showNeighborhoods && !isSelected && !isHighlighted) {
              return {
                weight: 0,
                opacity: 0,
                fillOpacity: 0,
              };
            }

            if (isBelow && !isSelected && !isHighlighted) {
              return {
                weight: 0,
                opacity: 0,
                fillOpacity: 0,
              };
            }

            return {
              color: isHighlighted ? (resolvedTheme === 'dark' ? '#A89EFF' : '#231A7A') : colors.stroke,
              weight: isSelected || isHighlighted ? 3 : 2,
              dashArray: colors.dashArray,
              fillColor: colors.fill,
              fillOpacity: isSelected
                ? Math.min(0.75, colors.fillOpacity + 0.16)
                : isHighlighted
                  ? Math.min(0.68, colors.fillOpacity + 0.1)
                  : colors.fillOpacity,
            };
          }}
          onEachFeature={(feature, layer) => {
            const info = buildSelectedInfo(
              feature as Feature<Polygon | LineString, NeighborhoodProperties | StreetProperties>
            );
            const isBelow =
              !info.stats ||
              info.stats.below_threshold ||
              info.stats.report_count === null;

            // Strict rule: never render any count in tooltips for below-threshold areas
            const tooltipText = isBelow
              ? `${info.name} — ${t('heatmap.belowThresholdTitle')}`
              : `${info.name} (${formatNumber(info.stats!.report_count!)})`;

            layer.bindTooltip(tooltipText, {
              sticky: true,
              direction: 'top',
            });

            layer.on('click', () => {
              onSelectArea(info);
            });
          }}
        />

        {/* Clustered Official Police (DGSN) & Gendarmerie Royale Stations (off by default) */}
        {onSelectStation && (
          <StationLayer
            stations={stations}
            visible={showStations}
            onSelectStation={onSelectStation}
          />
        )}

        {/* Individual Incident Type Icons (off by default, visible only when zoomed in close) */}
        <IncidentIconsLayer
          areaType={areaType}
          reports={reports}
          statsById={statsById}
          visible={showIncidents}
          zoom={zoom}
          neighborhoods={neighborhoods}
          streets={streets}
          zones={zones}
        />
        {children}
      </MapContainer>

      {onRecenterUser && (
        <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-[500] flex items-end justify-end">
          <button
            type="button"
            onClick={onRecenterUser}
            aria-label={t('heatmap.recenterMapAria')}
            title={t('heatmap.recenterMapAria')}
            data-testid="map-recenter-btn"
            className="pointer-events-auto inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--primary)] shadow-[var(--shadow-card)] transition-transform hover:scale-105 active:scale-95 cursor-pointer"
          >
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
      </div>

      <div
        aria-label={t('heatmap.attributionAria')}
        className="flex flex-wrap items-center justify-between gap-x-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-[0.6875rem] leading-tight text-[var(--text-secondary)]"
      >
        <span dir="ltr" className="inline-flex flex-wrap items-center gap-x-1.5">
          {worldTilesActive && !offline && (
            <>
              <a
                href="https://www.esri.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--primary)]"
              >
                © Esri
              </a>
              <span aria-hidden="true">·</span>
            </>
          )}
          <a
            href="https://openmaptiles.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--primary)]"
          >
            © OpenMapTiles
          </a>
          {' '}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--primary)]"
          >
            © OpenStreetMap contributors
          </a>
        </span>
      </div>
    </div>
  );
};
