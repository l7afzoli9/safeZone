import React, { useEffect } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { useMap } from 'react-leaflet';
import { useI18n } from '../../../i18n';
import type { StationRecord } from '../../../types';
import { createStationDivIcon } from './StationMarker';
import { getStationDisplayName } from './stationUtils';

interface StationLayerProps {
  stations: StationRecord[];
  visible: boolean;
  onSelectStation: (station: StationRecord) => void;
}

/**
 * Clustered Leaflet marker layer for official DGSN & Gendarmerie Royale stations.
 * Mounts only when the user enables the "Police stations" map toggle (off by default).
 */
export const StationLayer: React.FC<StationLayerProps> = ({
  stations,
  visible,
  onSelectStation,
}) => {
  const map = useMap();
  const { language } = useI18n();

  useEffect(() => {
    if (!visible || stations.length === 0) return;

    const clusterGroup = L.markerClusterGroup({
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
      maxClusterRadius: 42,
      iconCreateFunction: (cluster) => {
        const count = cluster.getChildCount();
        return L.divIcon({
          html: `<div style="width:32px;height:32px;border-radius:9999px;background:#231A7A;color:#FFFFFF;border:2px solid #FFFFFF;box-shadow:0 2px 8px rgba(15,18,38,0.28);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;">${count}</div>`,
          className: 'amin-station-cluster',
          iconSize: [32, 32],
        });
      },
    });

    for (const st of stations) {
      const marker = L.marker([st.latitude, st.longitude], {
        icon: createStationDivIcon(st.type),
        title: getStationDisplayName(st, language),
      });
      marker.on('click', () => {
        onSelectStation(st);
      });
      clusterGroup.addLayer(marker);
    }

    map.addLayer(clusterGroup);

    return () => {
      map.removeLayer(clusterGroup);
    };
  }, [map, stations, visible, language, onSelectStation]);

  return null;
};
