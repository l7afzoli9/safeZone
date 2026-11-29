import L from 'leaflet';
import type { StationType } from '../../../types';

/**
 * Calm non-alarmist divIcon markers (zero red/green danger coding):
 * - dgsn: deep calm teal-slate (#0F5C66) with Shield SVG
 * - gendarmerie: calm indigo-slate (#3B527E) with Building2 SVG
 * - unknown: neutral slate (#5E6C76) with Building2 SVG
 */
export function createStationDivIcon(type: StationType): L.DivIcon {
  const palette: Record<StationType, { bg: string; ring: string }> = {
    dgsn: { bg: '#0F5C66', ring: '#FFFFFF' },
    gendarmerie: { bg: '#3B527E', ring: '#FFFFFF' },
    unknown: { bg: '#5E6C76', ring: '#FFFFFF' },
  };

  const colors = palette[type] ?? palette.unknown;

  const svg =
    type === 'dgsn'
      ? '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>'
      : '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>';

  return L.divIcon({
    className: 'amin-station-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:${colors.bg};border:2px solid ${colors.ring};box-shadow:0 2px 6px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;">${svg}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}
