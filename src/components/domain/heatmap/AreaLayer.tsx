import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  GeoJSON,
  MapContainer,
  ZoomControl,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import type { Feature, FeatureCollection, LineString, Polygon } from 'geojson';
import { bbox as turfBbox, centerOfMass } from '@turf/turf';
import 'leaflet/dist/leaflet.css';
import { getAreaColors, MAP_ZOOM } from '../../../constants/safety';
import { useTheme } from '../../../context/ThemeContext';
import { useI18n } from '../../../i18n';
import type {
  AreaAggregate,
  AreaType,
  NeighborhoodProperties,
  StationRecord,
  StreetProperties,
} from '../../../types';
import { Badge } from '../../ui/Badge';
import { cn } from '../../../lib/cn';
import type { SelectedAreaInfo } from './AreaSheet';
import { StationLayer } from '../stations/StationLayer';
import { PmtilesBasemapLayer, isBasemapCached } from './PmtilesBasemapLayer';
import { BASEMAP_PALETTES } from './openMapTilesStyle';

interface AreaLayerProps {
  areaType: AreaType;
  neighborhoods: FeatureCollection<Polygon, NeighborhoodProperties>;
  streets: FeatureCollection<LineString, StreetProperties>;
  statsById: Map<string, AreaAggregate>;
  selectedAreaId: string | null;
  highlightedNeighborhoodIds?: Set<string>;
  stations?: StationRecord[];
  showStations?: boolean;
  onSelectStation?: (station: StationRecord) => void;
  onSelectArea: (area: SelectedAreaInfo) => void;
  offline: boolean;
  onTileFailure?: () => void;
  onBasemapCachedOfflineChange?: (cached: boolean) => void;
  topStartOverlay?: React.ReactNode;
}

const FitBoundsHelper: React.FC<{
  collection: FeatureCollection<Polygon | LineString>;
}> = ({ collection }) => {
  const map = useMap();

  useEffect(() => {
    if (collection.features.length === 0) return;
    const [minLng, minLat, maxLng, maxLat] = turfBbox(collection);
    if (
      Number.isFinite(minLat) &&
      Number.isFinite(minLng) &&
      Number.isFinite(maxLat) &&
      Number.isFinite(maxLng)
    ) {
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
  onSelectStation,
  onSelectArea,
  offline,
  onTileFailure,
  onBasemapCachedOfflineChange,
  topStartOverlay,
}) => {
  const { language, dir, t, formatNumber } = useI18n();
  const { resolvedTheme } = useTheme();
  const [zoom, setZoom] = useState<number>(MAP_ZOOM.default);
  const [basemapFailed, setBasemapFailed] = useState(false);
  const [basemapCachedOffline, setBasemapCachedOffline] = useState<boolean>(!offline);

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
    if (zoom <= 12) return 5;
    if (zoom === 13) return 7;
    if (zoom === 14) return 9;
    return 11;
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
    return `${areaType}-${resolvedTheme}-${language}-${zoom}-${selectedAreaId ?? 'none'}-${highlightSig}-${statsSig}`;
  }, [areaType, resolvedTheme, language, zoom, selectedAreaId, highlightSig, statsById]);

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
        className="relative overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 shadow-[var(--shadow-card)]"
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
                fill={colors.fill}
                fillOpacity={areaType === 'neighborhood' ? colors.fillOpacity : isHighlighted ? 0.14 : 0}
                stroke={isHighlighted ? (resolvedTheme === 'dark' ? '#7AD1DB' : '#0F5C66') : colors.stroke}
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

          {/* Street segments when Streets mode is active */}
          {areaType === 'street' &&
            streets.features.map((f) => {
              const stats = statsById.get(f.properties.id) ?? null;
              const isBelow = !stats || stats.below_threshold;
              const colors = getAreaColors(
                stats?.report_count ?? null,
                isBelow,
                resolvedTheme
              );
              const isSelected = selectedAreaId === f.properties.id;
              return (
                <>
                  {/* Halo for above-threshold streets */}
                  {!isBelow && (
                    <path
                      key={`${f.properties.id}-halo`}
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
                    key={f.properties.id}
                    d={svgProjection.lineToPath(f.geometry.coordinates)}
                    fill="none"
                    stroke={isBelow ? colors.stroke : colors.fill}
                    strokeWidth={isSelected ? 8 : (isBelow ? 2.5 : streetWeight)}
                    strokeLinecap="round"
                    strokeDasharray={colors.dashArray}
                    className="cursor-pointer"
                    onClick={() => onSelectArea(buildSelectedInfo(f))}
                  />
                </>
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
        <div className="pointer-events-none absolute inset-x-4 bottom-4 z-10 flex flex-wrap items-center justify-between gap-1.5">
          <Badge tone="warning" className="shadow-xs">
            {t('common.unverifiedLabel')}
          </Badge>
          <span
            data-testid="map-synthetic-banner"
            className="inline-flex items-center rounded-full border border-[var(--warning-border)] bg-[var(--warning-soft)] px-2.5 py-0.5 text-[0.6875rem] font-bold text-[var(--warning-ink)] shadow-xs"
          >
            {t('heatmap.syntheticMapBanner')}
          </span>
        </div>
      </div>
    );
  }

  return (
      <div className="relative mx-3 mt-2 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] shadow-[var(--shadow-card)]">
      {topStartOverlay && (
        <div className="pointer-events-none absolute start-2.5 top-2.5 z-[500] flex flex-wrap items-center gap-1.5 pe-12">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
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
          scrollWheelZoom={false}
          attributionControl={false}
          style={{ backgroundColor: BASEMAP_PALETTES[resolvedTheme].canvas }}
          className="h-[400px] w-full"
          aria-label={t('heatmap.mapAriaLabel')}
        >
          <ZoomControl position={dir === 'rtl' ? 'topleft' : 'topright'} />
          <ZoomWatcher onZoomChange={setZoom} />
          <FitBoundsHelper collection={activeCollection} />

          {/* Self-hosted OpenMapTiles PMTiles base map (zero third-party tile servers) */}
          <PmtilesBasemapLayer onFailure={handleBasemapFailure} onCacheReady={handleCacheReady} />

          {/* Route planner corridor highlight when an origin/destination route is active */}
          {highlightedCollection.features.length > 0 && (
            <GeoJSON
              key={`route-highlights-${resolvedTheme}-${highlightSig}`}
              data={highlightedCollection}
              interactive={false}
              style={() => ({
                color: resolvedTheme === 'dark' ? '#52C2CE' : '#0E5A63',
                weight: 2.5,
                fillColor: resolvedTheme === 'dark' ? '#52C2CE' : '#0E5A63',
                fillOpacity: 0.14,
              })}
            />
          )}

        {/* Active 5-step single-hue sequential teal choropleth */}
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
              return {
                color: isBelow ? colors.stroke : colors.fill,
                weight: isSelected ? streetWeight + 3 : isHighlighted ? streetWeight + 2 : streetWeight,
                opacity: isBelow ? 0.85 : isHighlighted ? 1 : 0.92,
                lineCap: 'round',
                lineJoin: 'round',
                dashArray: colors.dashArray,
              };
            }

            return {
              color: isHighlighted ? (resolvedTheme === 'dark' ? '#7AD1DB' : '#0F5C66') : colors.stroke,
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
      </MapContainer>

      <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-[500] flex flex-wrap items-center justify-between gap-1.5">
          <Badge tone="warning" className="shadow-xs">
            {t('common.unverifiedLabel')}
          </Badge>
          <span
            data-testid="map-synthetic-banner"
            className="inline-flex items-center rounded-full border border-[var(--warning-border)] bg-[var(--warning-soft)] px-2.5 py-0.5 text-[0.6875rem] font-bold text-[var(--warning-ink)] shadow-xs"
          >
            {t('heatmap.syntheticMapBanner')}
          </span>
        </div>
      </div>

      <div
        aria-label={t('heatmap.attributionAria')}
        className="flex flex-wrap items-center justify-between gap-x-2 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-[0.6875rem] leading-tight text-[var(--text-secondary)]"
      >
        <span dir="ltr" className="inline-flex flex-wrap items-center gap-x-1.5">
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
