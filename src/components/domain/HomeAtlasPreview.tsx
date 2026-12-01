import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { FeatureCollection, Polygon } from 'geojson';
import { ArrowUpRight, Compass, Navigation } from 'lucide-react';
import { useI18n } from '../../i18n';
import type { NeighborhoodProperties, RouteHintPreset, Zone } from '../../types';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

interface HomeAtlasPreviewProps {
  zones: Zone[];
  neighborhoods: FeatureCollection<Polygon, NeighborhoodProperties> | null;
  presets: RouteHintPreset[];
  minDisplayThreshold: number;
}

const SVG_W = 360;
const SVG_H = 148;
const PAD = 12;

export const HomeAtlasPreview: React.FC<HomeAtlasPreviewProps> = ({
  zones,
  neighborhoods,
  presets,
  minDisplayThreshold,
}) => {
  const { t, formatNumber } = useI18n();

  const featuredPreset = presets[0] ?? null;

  const { paths, routePolyline, endpointCoords } = useMemo(() => {
    if (!neighborhoods || neighborhoods.features.length === 0) {
      return { paths: [], routePolyline: '', endpointCoords: [] as Array<[number, number]> };
    }

    let minLng = Infinity;
    let maxLng = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;

    for (const f of neighborhoods.features) {
      for (const ring of f.geometry.coordinates) {
        for (const [lng, lat] of ring) {
          if (lng < minLng) minLng = lng;
          if (lng > maxLng) maxLng = lng;
          if (lat < minLat) minLat = lat;
          if (lat > maxLat) maxLat = lat;
        }
      }
    }

    const spanLng = Math.max(0.0001, maxLng - minLng);
    const spanLat = Math.max(0.0001, maxLat - minLat);
    const scale = Math.min(
      (SVG_W - PAD * 2) / spanLng,
      (SVG_H - PAD * 2) / spanLat
    );
    const offsetX = (SVG_W - spanLng * scale) / 2;
    const offsetY = (SVG_H - spanLat * scale) / 2;

    const project = (lng: number, lat: number): [number, number] => [
      Number((offsetX + (lng - minLng) * scale).toFixed(1)),
      Number((SVG_H - offsetY - (lat - minLat) * scale).toFixed(1)),
    ];

    const highlightedIds = new Set(featuredPreset?.traversed_zone_ids ?? []);

    const projectedPaths = neighborhoods.features.map((f) => {
      const outer = f.geometry.coordinates[0] ?? [];
      const d = outer
        .map(([lng, lat], idx) => {
          const [x, y] = project(lng, lat);
          return `${idx === 0 ? 'M' : 'L'}${x} ${y}`;
        })
        .join(' ');
      return {
        id: f.properties.id,
        d: d ? `${d} Z` : '',
        highlighted: highlightedIds.has(f.properties.id),
      };
    });

    const routePts: Array<[number, number]> = [];
    if (featuredPreset) {
      for (const zId of featuredPreset.traversed_zone_ids) {
        const z = zones.find((item) => item.id === zId);
        if (z) {
          routePts.push(project(z.center[1], z.center[0]));
        }
      }
    }

    return {
      paths: projectedPaths,
      routePolyline: routePts.map(([x, y]) => `${x},${y}`).join(' '),
      endpointCoords:
        routePts.length >= 2 ? [routePts[0], routePts[routePts.length - 1]] : routePts,
    };
  }, [neighborhoods, featuredPreset, zones]);

  const zoneCount = zones.length > 0 ? zones.length : 16;

  return (
    <Card className="overflow-hidden border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0">
      {/* Cartographic Plate */}
      <div className="relative border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="block h-[148px] w-full"
          role="img"
          aria-label={t('heatmap.title')}
        >
          {/* Coordinate hairline grid */}
          <g stroke="var(--border-subtle)" strokeWidth="0.75" opacity="0.65">
            <line x1="0" y1="37" x2={SVG_W} y2="37" />
            <line x1="0" y1="74" x2={SVG_W} y2="74" />
            <line x1="0" y1="111" x2={SVG_W} y2="111" />
            <line x1="90" y1="0" x2="90" y2={SVG_H} />
            <line x1="180" y1="0" x2="180" y2={SVG_H} />
            <line x1="270" y1="0" x2="270" y2={SVG_H} />
          </g>

          {/* Real Casablanca Neighborhood Polygons */}
          {paths.map((p) => (
            <path
              key={p.id}
              d={p.d}
              fill={p.highlighted ? 'var(--primary-soft)' : 'var(--bg-surface)'}
              stroke={p.highlighted ? 'var(--primary)' : 'var(--border-strong)'}
              strokeWidth={p.highlighted ? 1.25 : 0.75}
              opacity={p.highlighted ? 0.95 : 0.78}
            />
          ))}

          {/* Highlighted preset corridor centerline */}
          {routePolyline && (
            <polyline
              points={routePolyline}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2"
              strokeDasharray="4 3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {endpointCoords.map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r="3.75"
              fill="var(--accent)"
              stroke="var(--bg-surface)"
              strokeWidth="1.5"
            />
          ))}
        </svg>

        <div className="pointer-events-none absolute inset-x-3 top-2.5 flex items-center justify-between gap-2">
          <Badge tone="accent">{t('home.atlasEyebrow')}</Badge>
          <span className="tabular-nums rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[0.75rem] font-semibold text-[var(--text-secondary)]">
            {t('home.atlasZonesCount', { count: formatNumber(zoneCount) })}
          </span>
        </div>
      </div>

      {/* Editorial Body */}
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-editorial text-[1.25rem] font-bold leading-snug text-[var(--text-primary)]">
                {t('routes.title')}
              </h2>
              <Badge tone="neutral">{t('common.phase2Badge')}</Badge>
            </div>
            <p className="mt-0.5 text-[0.875rem] text-[var(--text-secondary)]">
              {t('heatmap.title')} ·{' '}
              {t('home.atlasThresholdNote', { min: formatNumber(minDisplayThreshold) })}
            </p>
          </div>
          <Compass
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--primary)]"
            strokeWidth={1.65}
            aria-hidden="true"
          />
        </div>

        {presets.length > 0 && (
          <div className="flex flex-col gap-1.5 border-t border-[var(--border-subtle)] pt-3">
            <span className="text-[0.75rem] font-semibold uppercase tracking-wider text-[var(--text-muted)] rtl:normal-case">
              {t('home.presetRoutesLabel')}
            </span>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {presets.slice(0, 2).map((preset) => {
                const orig = zones.find((z) => z.id === preset.origin_zone_id);
                const dest = zones.find((z) => z.id === preset.destination_zone_id);
                if (!orig || !dest) return null;
                return (
                  <Link
                    key={preset.id}
                    to="/routes"
                    className="flex min-h-[44px] items-center justify-between gap-2 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-[0.8125rem] font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <Navigation
                        className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        {t(orig.name_key)} → {t(dest.name_key)}
                      </span>
                    </span>
                    <span className="tabular-nums shrink-0 text-[0.75rem] text-[var(--text-muted)]">
                      ~{formatNumber(preset.estimated_walk_minutes)}m
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        <Link
          to="/routes"
          className="inline-flex min-h-[44px] w-full items-center justify-between rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2 text-[0.9375rem] font-bold text-[var(--primary)] transition-colors hover:bg-[var(--primary-soft)]"
        >
          <span>{t('home.viewMapLink')}</span>
          <ArrowUpRight className="h-4 w-4 shrink-0 rtl-mirror" strokeWidth={1.85} aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
};
