import React, { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, ZoomControl, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { MAP_ZOOM } from '../../constants/safety';
import { useTheme } from '../../context/ThemeContext';
import { useI18n } from '../../i18n';
import { PmtilesBasemapLayer } from './heatmap/PmtilesBasemapLayer';
import { BASEMAP_PALETTES } from './heatmap/openMapTilesStyle';

interface ReportLocationMapProps {
  selectedCoords: { lat: number; lng: number } | null;
  onPickCoords: (lat: number, lng: number) => void;
  placeLabel?: string | null;
}

const MapCenterController: React.FC<{
  selectedCoords: { lat: number; lng: number } | null;
}> = ({ selectedCoords }) => {
  const map = useMap();

  useEffect(() => {
    if (!selectedCoords) return;
    map.flyTo([selectedCoords.lat, selectedCoords.lng], Math.max(map.getZoom(), 15), {
      duration: 0.45,
    });
  }, [map, selectedCoords]);

  return null;
};

const MapClickPicker: React.FC<{
  onPickCoords: (lat: number, lng: number) => void;
}> = ({ onPickCoords }) => {
  useMapEvents({
    click: (e) => {
      onPickCoords(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

export const ReportLocationMap: React.FC<ReportLocationMapProps> = ({
  selectedCoords,
  onPickCoords,
  placeLabel,
}) => {
  const { dir, t } = useI18n();
  const { resolvedTheme } = useTheme();
  const [basemapFailed, setBasemapFailed] = useState(false);

  const pinIcon = useMemo(
    () =>
      L.divIcon({
        className: 'amin-report-pin',
        html: '<span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:#231A7A;border:3px solid #FFFFFF;box-shadow:0 3px 10px rgba(15,18,38,0.35);"><span style="width:8px;height:8px;border-radius:9999px;background:#FFFFFF;"></span></span>',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      }),
    []
  );

  return (
    <div className="relative isolate z-0 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] shadow-[var(--shadow-card)]">
      {basemapFailed ? (
        <div className="flex h-[240px] items-center justify-center p-4 text-center text-[0.875rem] text-[var(--text-secondary)]">
          {t('heatmap.offlineBanner')}
        </div>
      ) : (
        <MapContainer
          center={selectedCoords ? [selectedCoords.lat, selectedCoords.lng] : [33.586, -7.632]}
          zoom={selectedCoords ? 14 : MAP_ZOOM.default}
          minZoom={MAP_ZOOM.min}
          maxZoom={MAP_ZOOM.max}
          scrollWheelZoom
          worldCopyJump
          zoomControl={false}
          attributionControl={false}
          style={{ backgroundColor: BASEMAP_PALETTES[resolvedTheme].canvas }}
          className="h-[240px] w-full"
          aria-label={t('report.dynamicMapAria')}
        >
          <ZoomControl position={dir === 'rtl' ? 'topleft' : 'topright'} />
          <PmtilesBasemapLayer onFailure={() => setBasemapFailed(true)} />
          <MapCenterController selectedCoords={selectedCoords} />
          <MapClickPicker onPickCoords={onPickCoords} />
          {selectedCoords && (
            <Marker position={[selectedCoords.lat, selectedCoords.lng]} icon={pinIcon} />
          )}
        </MapContainer>
      )}

      {placeLabel && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[0.75rem] font-semibold text-[var(--text-primary)]">
          {placeLabel}
        </div>
      )}
    </div>
  );
};
