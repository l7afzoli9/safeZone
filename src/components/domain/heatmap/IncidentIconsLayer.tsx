import React, { useEffect, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { useMap } from 'react-leaflet';
import { renderToStaticMarkup } from 'react-dom/server';
import type { FeatureCollection, LineString, Polygon } from 'geojson';
import { centerOfMass } from '@turf/turf';
import { AlertCircle, Eye, ShieldAlert } from 'lucide-react';
import type {
  AreaAggregate,
  AreaType,
  IncidentReport,
  IncidentType,
  NeighborhoodProperties,
  StreetProperties,
  Zone,
} from '../../../types';
import { TheftIcon } from '../../ui/TheftIcon';

interface IncidentIconsLayerProps {
  areaType: AreaType;
  reports: IncidentReport[];
  statsById: Map<string, AreaAggregate>;
  visible: boolean;
  zoom: number;
  neighborhoods: FeatureCollection<Polygon, NeighborhoodProperties>;
  streets: FeatureCollection<LineString, StreetProperties>;
  zones: Zone[];
}

const MIN_INCIDENT_ZOOM = 11;

const TYPE_COLORS: Record<IncidentType, { bg: string; border: string; fg: string }> = {
  theft: { bg: '#FEF3C7', border: '#D97706', fg: '#92400E' },
  harassment: { bg: '#FEE2E2', border: '#DC2626', fg: '#991B1B' },
  suspicious_activity: { bg: '#E0F2FE', border: '#0284C7', fg: '#075985' },
  other: { bg: '#F1F5F9', border: '#64748B', fg: '#334155' },
};

function renderTypeSvg(type: IncidentType): string {
  switch (type) {
    case 'theft':
      return renderToStaticMarkup(<TheftIcon className="h-4 w-4" strokeWidth={2} />);
    case 'harassment':
      return renderToStaticMarkup(<ShieldAlert className="h-4 w-4" strokeWidth={2} />);
    case 'suspicious_activity':
      return renderToStaticMarkup(<Eye className="h-4 w-4" strokeWidth={2} />);
    default:
      return renderToStaticMarkup(<AlertCircle className="h-4 w-4" strokeWidth={2} />);
  }
}

function buildIncidentIcon(type: IncidentType): L.DivIcon {
  const palette = TYPE_COLORS[type] ?? TYPE_COLORS.other;
  const svg = renderTypeSvg(type);
  return L.divIcon({
    className: 'amin-incident-marker',
    html: `<span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:${palette.bg};border:2px solid ${palette.border};color:${palette.fg};box-shadow:0 2px 6px rgba(0,0,0,0.22);">${svg}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function spreadOffset(base: [number, number], idx: number): [number, number] {
  if (idx === 0) return base;
  const angle = idx * 2.39996; // golden angle
  const radius = 0.00032 * Math.ceil(idx / 6);
  return [
    base[0] + Math.sin(angle) * radius,
    base[1] + Math.cos(angle) * radius,
  ];
}

export const IncidentIconsLayer: React.FC<IncidentIconsLayerProps> = ({
  areaType,
  reports,
  statsById,
  visible,
  zoom,
  neighborhoods,
  streets,
  zones,
}) => {
  const map = useMap();

  const areaCenters = useMemo(() => {
    const mapCenters = new Map<string, [number, number]>();
    for (const z of zones) {
      mapCenters.set(z.id, [z.center[0], z.center[1]]);
    }
    for (const f of neighborhoods.features) {
      if (!mapCenters.has(f.properties.id)) {
        const c = centerOfMass(f);
        const [lng, lat] = c.geometry.coordinates;
        mapCenters.set(f.properties.id, [lat, lng]);
      }
    }
    for (const f of streets.features) {
      const c = centerOfMass(f);
      const [lng, lat] = c.geometry.coordinates;
      mapCenters.set(f.properties.id, [lat, lng]);
    }
    return mapCenters;
  }, [zones, neighborhoods, streets]);

  const iconsByType = useMemo<Record<IncidentType, L.DivIcon>>(
    () => ({
      theft: buildIncidentIcon('theft'),
      harassment: buildIncidentIcon('harassment'),
      suspicious_activity: buildIncidentIcon('suspicious_activity'),
      other: buildIncidentIcon('other'),
    }),
    []
  );

  const positionedIncidents = useMemo(() => {
    if (!visible || zoom < MIN_INCIDENT_ZOOM) return [];
    const seenPerArea = new Map<string, number>();
    const areasWithPositionedReports = new Set<string>();
    const items: Array<{ id: string; type: IncidentType; position: [number, number] }> = [];

    const pushAt = (areaKey: string, id: string, type: IncidentType) => {
      const base = areaCenters.get(areaKey);
      if (!base) return;
      const idx = seenPerArea.get(areaKey) ?? 0;
      seenPerArea.set(areaKey, idx + 1);
      items.push({ id, type, position: spreadOffset(base, idx) });
    };

    // 1. Individual reports with explicit coordinates or street IDs
    for (const rep of reports) {
      if (rep.exact_lat != null && rep.exact_lng != null) {
        const coordKey = `${rep.exact_lat.toFixed(5)},${rep.exact_lng.toFixed(5)}`;
        const idx = seenPerArea.get(coordKey) ?? 0;
        seenPerArea.set(coordKey, idx + 1);
        areasWithPositionedReports.add(rep.zone_id);
        if (rep.area_id) areasWithPositionedReports.add(rep.area_id);
        items.push({
          id: rep.id,
          type: rep.incident_type,
          position: spreadOffset([rep.exact_lat, rep.exact_lng], idx),
        });
      } else if (rep.area_type === 'street' && rep.area_id && areaCenters.has(rep.area_id)) {
        areasWithPositionedReports.add(rep.area_id);
        pushAt(rep.area_id, rep.id, rep.incident_type);
      }
    }

    // 2. Fallback centroid markers only for above-threshold areas lacking individual positioned reports
    const activeFeatures = areaType === 'street' ? streets.features : neighborhoods.features;
    for (const f of activeFeatures) {
      const areaId = f.properties.id;
      if (areasWithPositionedReports.has(areaId)) continue;
      const stat = statsById.get(areaId);
      if (!stat || stat.below_threshold || !stat.by_type) continue;

      const entries: Array<[IncidentType, number]> = [
        ['theft', stat.by_type.theft],
        ['harassment', stat.by_type.harassment],
        ['suspicious_activity', stat.by_type.suspicious],
        ['other', stat.by_type.other],
      ];
      for (const [type, count] of entries) {
        for (let i = 0; i < count; i++) {
          pushAt(areaId, `${areaId}-${type}-${i}`, type);
        }
      }
    }

    return items;
  }, [visible, zoom, reports, areaCenters, areaType, streets, neighborhoods, statsById]);

  useEffect(() => {
    if (!visible || zoom < MIN_INCIDENT_ZOOM || positionedIncidents.length === 0) {
      return;
    }

    const clusterGroup = L.markerClusterGroup({
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
      maxClusterRadius: 42,
      disableClusteringAtZoom: 15,
      iconCreateFunction: (cluster) => {
        const count = cluster.getChildCount();
        return L.divIcon({
          className: 'amin-incident-cluster',
          html: `<span style="display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:#3729B8;color:#FFFFFF;border:2px solid #FFFFFF;box-shadow:0 2px 8px rgba(15,18,38,0.28);font-weight:700;font-size:12px;">${count}</span>`,
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        });
      },
    });

    for (const item of positionedIncidents) {
      const marker = L.marker(item.position, {
        icon: iconsByType[item.type] ?? iconsByType.other,
        interactive: false,
      });
      clusterGroup.addLayer(marker);
    }

    map.addLayer(clusterGroup);

    return () => {
      map.removeLayer(clusterGroup);
    };
  }, [map, visible, zoom, positionedIncidents, iconsByType]);

  return null;
};
