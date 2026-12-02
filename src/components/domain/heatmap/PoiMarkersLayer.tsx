import React, { useEffect } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { useMap } from 'react-leaflet';
import { renderToStaticMarkup } from 'react-dom/server';
import { Church, Cross, MoonStar, type LucideIcon } from 'lucide-react';
import type { PoiCategory, PoiRecord } from '../../../types';

export interface PoiLayerToggles {
  hospital: boolean;
  mosque: boolean;
  church: boolean;
}

interface PoiMarkersLayerProps {
  pois: PoiRecord[];
  enabledLayers: PoiLayerToggles;
  language: 'ar' | 'fr' | 'en';
  onSelectPoi: (poi: PoiRecord) => void;
}

const CATEGORY_STYLE: Record<
  PoiCategory,
  { color: string; bg: string; icon: LucideIcon }
> = {
  hospital: { color: '#FFFFFF', bg: '#2563EB', icon: Cross },
  mosque: { color: '#FFFFFF', bg: '#7C3AED', icon: MoonStar },
  church: { color: '#FFFFFF', bg: '#B45309', icon: Church },
};

function createPoiIcon(category: PoiCategory): L.DivIcon {
  const { color, bg, icon: Icon } = CATEGORY_STYLE[category];
  const iconSvg = renderToStaticMarkup(
    <Icon size={16} strokeWidth={2.25} className="shrink-0" />
  );

  return L.divIcon({
    className: 'amin-poi-marker',
    html: `<span style="display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;cursor:pointer;"><span style="display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${bg};color:${color};border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.28);">${iconSvg}</span></span>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}

function createClusterIcon(category: PoiCategory) {
  const { bg } = CATEGORY_STYLE[category];
  return (cluster: L.MarkerCluster) => {
    const count = cluster.getChildCount();
    return L.divIcon({
      className: 'amin-poi-cluster',
      html: `<span style="display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:${bg};color:#FFFFFF;font-weight:700;font-size:12px;border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.3);">${count}</span>`,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
    });
  };
}

export const PoiMarkersLayer: React.FC<PoiMarkersLayerProps> = ({
  pois,
  enabledLayers,
  language,
  onSelectPoi,
}) => {
  const map = useMap();

  useEffect(() => {
    const categories: PoiCategory[] = ['hospital', 'mosque', 'church'];
    const groups: L.MarkerClusterGroup[] = [];

    for (const category of categories) {
      if (!enabledLayers[category]) continue;

      const group = L.markerClusterGroup({
        showCoverageOnHover: false,
        maxClusterRadius: 45,
        iconCreateFunction: createClusterIcon(category),
      });

      const icon = createPoiIcon(category);
      const filtered = pois.filter((p) => p.category === category);

      for (const poi of filtered) {
        const marker = L.marker([poi.lat, poi.lng], {
          icon,
          title: language === 'ar' && poi.name_ar ? poi.name_ar : poi.name,
        });
        marker.on('click', () => {
          onSelectPoi(poi);
        });
        group.addLayer(marker);
      }

      map.addLayer(group);
      groups.push(group);
    }

    return () => {
      for (const group of groups) {
        map.removeLayer(group);
      }
    };
  }, [map, pois, enabledLayers, language, onSelectPoi]);

  return null;
};

export default PoiMarkersLayer;
