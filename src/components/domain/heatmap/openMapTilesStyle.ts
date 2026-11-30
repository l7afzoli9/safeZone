import {
  CenteredTextSymbolizer,
  LineLabelPlacement,
  LineLabelSymbolizer,
  LineSymbolizer,
  PolygonSymbolizer,
  exp,
  type Feature,
  type JsonObject,
  type LabelRule,
  type PaintRule,
} from 'protomaps-leaflet';
import type { Language } from '../../../types';

/**
 * Documented OpenMapTiles localized name attribute resolution order.
 *
 * Inspected directly from `casablanca.pmtiles` (`12/1961/1642`, `13/3922/3283`, `14/7844/6567`):
 * - OSM Morocco stores multi-script concatenated names in `name` (e.g. "Casablanca ... الدار البيضاء").
 * - `fr`: prefers explicit `name:fr`, then clean Latin-script `name:latin` / `name_int`, then raw `name`.
 * - `ar`: prefers explicit `name:ar`, then `name:nonlatin` (covers Arabic street names lacking `name:ar`), then `name`.
 */
export const OPENMAPTILES_NAME_PROPS: Record<Language, string[]> = {
  fr: ['name:fr', 'name:latin', 'name_int', 'name'],
  en: ['name:en', 'name:latin', 'name_int', 'name'],
  ar: ['name:ar', 'name:nonlatin', 'name'],
};

export interface BasemapPalette {
  canvas: string;
  water: string;
  waterway: string;
  park: string;
  grass: string;
  wood: string;
  farmland: string;
  landuseCommercial: string;
  landuseCivic: string;
  landuseIndustrial: string;
  aeroway: string;
  buildingFill: string;
  buildingStroke: string;
  boundary: string;
  rail: string;
  path: string;
  service: string;
  minorCasing: string;
  minorFill: string;
  tertiaryCasing: string;
  tertiaryFill: string;
  secondaryCasing: string;
  secondaryFill: string;
  primaryCasing: string;
  primaryFill: string;
  trunkCasing: string;
  trunkFill: string;
  cityLabel: string;
  suburbLabel: string;
  quarterLabel: string;
  roadMajorLabel: string;
  roadMinorLabel: string;
  poiLabel: string;
  halo: string;
  haloSoft: string;
}

/**
 * Muted calm palettes tuned so the sequential teal choropleth (#D3ECEF..#0D4E56 light,
 * #1A4149..#82D8E2 dark) and yellow police badges maintain high contrast above the base map.
 */
export const BASEMAP_PALETTES: Record<'light' | 'dark', BasemapPalette> = {
  light: {
    canvas: '#F4F1EA',
    water: '#CEDDE7',
    waterway: '#B9CEDD',
    park: '#E4ECE0',
    grass: '#E8EFE4',
    wood: '#DFEAD9',
    farmland: '#EEEBE1',
    landuseCommercial: '#EDE8DD',
    landuseCivic: '#EAE6DA',
    landuseIndustrial: '#E7E2D8',
    aeroway: '#E2DDD1',
    buildingFill: '#E5E0D4',
    buildingStroke: '#D5CFC1',
    boundary: '#C9C3B6',
    rail: '#BEB7AA',
    path: '#E1DCD0',
    service: '#FAF8F3',
    minorCasing: '#D8D2C5',
    minorFill: '#FFFFFF',
    tertiaryCasing: '#CFC8BA',
    tertiaryFill: '#FFFFFF',
    secondaryCasing: '#C7BFB0',
    secondaryFill: '#FFFDFA',
    primaryCasing: '#BFB6A6',
    primaryFill: '#FDF7EA',
    trunkCasing: '#B4A995',
    trunkFill: '#F7ECD4',
    cityLabel: '#1D2D35',
    suburbLabel: '#344650',
    quarterLabel: '#4A5D67',
    roadMajorLabel: '#3B4D57',
    roadMinorLabel: '#556771',
    poiLabel: '#455761',
    halo: '#FAF8F4',
    haloSoft: '#F4F1EA',
  },
  dark: {
    canvas: '#11191F',
    water: '#09151E',
    waterway: '#132836',
    park: '#152320',
    grass: '#14221F',
    wood: '#12201C',
    farmland: '#131E24',
    landuseCommercial: '#172229',
    landuseCivic: '#162128',
    landuseIndustrial: '#141E24',
    aeroway: '#1B272F',
    buildingFill: '#182229',
    buildingStroke: '#212E37',
    boundary: '#283843',
    rail: '#283944',
    path: '#1D2830',
    service: '#1F2A32',
    minorCasing: '#0C1217',
    minorFill: '#212B33',
    tertiaryCasing: '#0C1217',
    tertiaryFill: '#27333C',
    secondaryCasing: '#0A1014',
    secondaryFill: '#2D3A44',
    primaryCasing: '#090F13',
    primaryFill: '#34424D',
    trunkCasing: '#080D11',
    trunkFill: '#3C4B56',
    cityLabel: '#EAF2F5',
    suburbLabel: '#CFDCE2',
    quarterLabel: '#B0C2CC',
    roadMajorLabel: '#D2DFE6',
    roadMinorLabel: '#9FB3BF',
    poiLabel: '#B4C6D0',
    halo: '#0E161C',
    haloSoft: '#11191F',
  },
};

function propStr(f: Feature, key: string): string {
  const val = f.props[key];
  return typeof val === 'string' ? val : '';
}

function propNum(obj: JsonObject, key: string, fallback: number): number {
  const val = obj[key];
  return typeof val === 'number' ? val : fallback;
}

const ROAD_PRIORITY: Record<string, number> = {
  motorway: 1,
  trunk: 2,
  primary: 3,
  secondary: 4,
  tertiary: 5,
  minor: 6,
  service: 7,
  path: 8,
};

export function getLocalizedLabelProps(language: Language): string[] {
  return OPENMAPTILES_NAME_PROPS[language];
}

export function buildOpenMapTilesPaintRules(theme: 'light' | 'dark'): PaintRule[] {
  const p = BASEMAP_PALETTES[theme];

  return [
    {
      id: 'landcover-farmland',
      dataLayer: 'landcover',
      filter: (_z, f) => propStr(f, 'class') === 'farmland',
      symbolizer: new PolygonSymbolizer({ fill: p.farmland, opacity: 0.7 }),
    },
    {
      id: 'landcover-wood',
      dataLayer: 'landcover',
      filter: (_z, f) => ['wood', 'forest'].includes(propStr(f, 'class')),
      symbolizer: new PolygonSymbolizer({ fill: p.wood, opacity: 0.8 }),
    },
    {
      id: 'landcover-grass',
      dataLayer: 'landcover',
      filter: (_z, f) => propStr(f, 'class') === 'grass',
      symbolizer: new PolygonSymbolizer({ fill: p.grass, opacity: 0.82 }),
    },
    {
      id: 'park-lowzoom',
      dataLayer: 'park',
      symbolizer: new PolygonSymbolizer({ fill: p.park, opacity: 0.75 }),
    },
    {
      id: 'landuse-industrial',
      dataLayer: 'landuse',
      filter: (_z, f) =>
        ['industrial', 'residential', 'military', 'bus_station', 'garages', 'cemetery'].includes(
          propStr(f, 'class')
        ),
      symbolizer: new PolygonSymbolizer({ fill: p.landuseIndustrial, opacity: 0.55 }),
    },
    {
      id: 'landuse-civic',
      dataLayer: 'landuse',
      filter: (_z, f) =>
        ['hospital', 'university', 'school', 'college', 'stadium', 'playground', 'track'].includes(
          propStr(f, 'class')
        ),
      symbolizer: new PolygonSymbolizer({ fill: p.landuseCivic, opacity: 0.68 }),
    },
    {
      id: 'landuse-commercial',
      dataLayer: 'landuse',
      filter: (_z, f) => ['commercial', 'retail'].includes(propStr(f, 'class')),
      symbolizer: new PolygonSymbolizer({ fill: p.landuseCommercial, opacity: 0.65 }),
    },
    {
      id: 'water-polygons',
      dataLayer: 'water',
      symbolizer: new PolygonSymbolizer({ fill: p.water, opacity: 0.96 }),
    },
    {
      id: 'waterway-lines',
      dataLayer: 'waterway',
      symbolizer: new LineSymbolizer({
        color: p.waterway,
        width: exp(1.3, [
          [8, 0.75],
          [14, 2.25],
        ]),
      }),
    },
    {
      id: 'aeroway-polygons',
      dataLayer: 'aeroway',
      filter: (_z, f) => f.geomType === 3,
      symbolizer: new PolygonSymbolizer({ fill: p.aeroway, opacity: 0.85 }),
    },
    {
      id: 'aeroway-lines',
      dataLayer: 'aeroway',
      filter: (_z, f) => f.geomType === 2,
      symbolizer: new LineSymbolizer({ color: p.aeroway, width: 2.5 }),
    },
    {
      id: 'buildings',
      dataLayer: 'building',
      minzoom: 13,
      symbolizer: new PolygonSymbolizer({
        fill: p.buildingFill,
        stroke: p.buildingStroke,
        width: 0.5,
        opacity: 0.76,
      }),
    },
    {
      id: 'boundaries',
      dataLayer: 'boundary',
      filter: (_z, f) => propNum(f.props, 'admin_level', 99) >= 4,
      symbolizer: new LineSymbolizer({
        color: p.boundary,
        width: 1,
        dash: [3, 3],
        opacity: 0.65,
      }),
    },
    {
      id: 'roads-path',
      dataLayer: 'transportation',
      minzoom: 14,
      filter: (_z, f) => propStr(f, 'class') === 'path',
      symbolizer: new LineSymbolizer({
        color: p.path,
        width: 0.9,
        dash: [2, 2],
        opacity: 0.85,
      }),
    },
    {
      id: 'roads-service',
      dataLayer: 'transportation',
      minzoom: 13,
      filter: (_z, f) => propStr(f, 'class') === 'service',
      symbolizer: new LineSymbolizer({
        color: p.service,
        width: exp(1.4, [
          [13, 0.8],
          [16, 2.5],
        ]),
      }),
    },
    {
      id: 'roads-minor-casing',
      dataLayer: 'transportation',
      minzoom: 12,
      filter: (_z, f) => ['minor', 'minor_construction'].includes(propStr(f, 'class')),
      symbolizer: new LineSymbolizer({
        color: p.minorCasing,
        width: exp(1.5, [
          [12, 1.4],
          [14, 4.2],
          [16, 8],
        ]),
      }),
    },
    {
      id: 'roads-minor-fill',
      dataLayer: 'transportation',
      minzoom: 12,
      filter: (_z, f) => ['minor', 'minor_construction'].includes(propStr(f, 'class')),
      symbolizer: new LineSymbolizer({
        color: p.minorFill,
        width: exp(1.5, [
          [12, 0.8],
          [14, 2.8],
          [16, 6],
        ]),
      }),
    },
    {
      id: 'roads-tertiary-casing',
      dataLayer: 'transportation',
      filter: (_z, f) => propStr(f, 'class') === 'tertiary',
      symbolizer: new LineSymbolizer({
        color: p.tertiaryCasing,
        width: exp(1.5, [
          [11, 1.4],
          [14, 5.4],
          [16, 10],
        ]),
      }),
    },
    {
      id: 'roads-tertiary-fill',
      dataLayer: 'transportation',
      filter: (_z, f) => propStr(f, 'class') === 'tertiary',
      symbolizer: new LineSymbolizer({
        color: p.tertiaryFill,
        width: exp(1.5, [
          [11, 0.8],
          [14, 3.8],
          [16, 8],
        ]),
      }),
    },
    {
      id: 'roads-secondary-casing',
      dataLayer: 'transportation',
      filter: (_z, f) => propStr(f, 'class') === 'secondary',
      symbolizer: new LineSymbolizer({
        color: p.secondaryCasing,
        width: exp(1.5, [
          [10, 1.6],
          [14, 6.4],
          [16, 12],
        ]),
      }),
    },
    {
      id: 'roads-secondary-fill',
      dataLayer: 'transportation',
      filter: (_z, f) => propStr(f, 'class') === 'secondary',
      symbolizer: new LineSymbolizer({
        color: p.secondaryFill,
        width: exp(1.5, [
          [10, 1.0],
          [14, 4.6],
          [16, 9.5],
        ]),
      }),
    },
    {
      id: 'roads-primary-casing',
      dataLayer: 'transportation',
      filter: (_z, f) => ['primary', 'primary_construction'].includes(propStr(f, 'class')),
      symbolizer: new LineSymbolizer({
        color: p.primaryCasing,
        width: exp(1.5, [
          [10, 2.2],
          [14, 7.6],
          [16, 14],
        ]),
      }),
    },
    {
      id: 'roads-primary-fill',
      dataLayer: 'transportation',
      filter: (_z, f) => ['primary', 'primary_construction'].includes(propStr(f, 'class')),
      symbolizer: new LineSymbolizer({
        color: p.primaryFill,
        width: exp(1.5, [
          [10, 1.4],
          [14, 5.6],
          [16, 11],
        ]),
      }),
    },
    {
      id: 'roads-trunk-casing',
      dataLayer: 'transportation',
      filter: (_z, f) =>
        ['trunk', 'motorway', 'trunk_construction', 'motorway_construction'].includes(
          propStr(f, 'class')
        ),
      symbolizer: new LineSymbolizer({
        color: p.trunkCasing,
        width: exp(1.5, [
          [9, 2.6],
          [14, 8.8],
          [16, 15.5],
        ]),
      }),
    },
    {
      id: 'roads-trunk-fill',
      dataLayer: 'transportation',
      filter: (_z, f) =>
        ['trunk', 'motorway', 'trunk_construction', 'motorway_construction'].includes(
          propStr(f, 'class')
        ),
      symbolizer: new LineSymbolizer({
        color: p.trunkFill,
        width: exp(1.5, [
          [9, 1.6],
          [14, 6.4],
          [16, 12.2],
        ]),
      }),
    },
    {
      id: 'transit-rail',
      dataLayer: 'transportation',
      minzoom: 12,
      filter: (_z, f) => ['rail', 'transit', 'busway'].includes(propStr(f, 'class')),
      symbolizer: new LineSymbolizer({
        color: p.rail,
        width: 1.4,
        dash: [4, 3],
        opacity: 0.78,
      }),
    },
  ];
}

export function buildOpenMapTilesLabelRules(
  theme: 'light' | 'dark',
  language: Language
): LabelRule[] {
  const p = BASEMAP_PALETTES[theme];
  const labelProps = getLocalizedLabelProps(language);
  const fontFamily = language === 'ar' ? "'Tajawal', sans-serif" : "'Inter', sans-serif";

  return [
    {
      id: 'place-city',
      dataLayer: 'place',
      minzoom: 8,
      maxzoom: 12,
      filter: (_z, f) => propStr(f, 'class') === 'city',
      sort: (a, b) => propNum(a, 'rank', 99) - propNum(b, 'rank', 99),
      symbolizer: new CenteredTextSymbolizer({
        labelProps,
        fill: p.cityLabel,
        stroke: p.halo,
        width: 3,
        fontFamily,
        fontSize: (z) => (z <= 11 ? 13.5 : 14.5),
        fontWeight: 700,
      }),
    },
    {
      id: 'place-town-suburb',
      dataLayer: 'place',
      minzoom: 11,
      maxzoom: 16,
      filter: (_z, f) => ['town', 'suburb'].includes(propStr(f, 'class')),
      sort: (a, b) => propNum(a, 'rank', 99) - propNum(b, 'rank', 99),
      symbolizer: new CenteredTextSymbolizer({
        labelProps,
        fill: p.suburbLabel,
        stroke: p.halo,
        width: 2.8,
        fontFamily,
        fontSize: (z) => (z >= 13 ? 12 : 11),
        fontWeight: 700,
        textTransform: language !== 'ar' ? 'uppercase' : undefined,
        letterSpacing: language !== 'ar' ? 0.4 : 0,
      }),
    },
    {
      id: 'place-quarter-neighbourhood',
      dataLayer: 'place',
      minzoom: 13,
      maxzoom: 16,
      filter: (_z, f) => ['quarter', 'neighbourhood', 'village'].includes(propStr(f, 'class')),
      sort: (a, b) => propNum(a, 'rank', 99) - propNum(b, 'rank', 99),
      symbolizer: new CenteredTextSymbolizer({
        labelProps,
        fill: p.quarterLabel,
        stroke: p.haloSoft,
        width: 2.5,
        fontFamily,
        fontSize: 11,
        fontWeight: 600,
      }),
    },
    {
      id: 'transportation-name-major',
      dataLayer: 'transportation_name',
      minzoom: 12,
      maxzoom: 16,
      filter: (_z, f) => ['motorway', 'trunk', 'primary'].includes(propStr(f, 'class')),
      sort: (a, b) =>
        (ROAD_PRIORITY[String(a.class ?? '')] ?? 9) - (ROAD_PRIORITY[String(b.class ?? '')] ?? 9),
      symbolizer: new LineLabelSymbolizer({
        labelProps,
        fill: p.roadMajorLabel,
        stroke: p.halo,
        width: 2.8,
        fontFamily,
        fontSize: 10.5,
        fontWeight: 600,
        position: LineLabelPlacement.Center,
        maxLabelChars: 42,
        repeatDistance: 160,
      }),
    },
    {
      id: 'transportation-name-secondary',
      dataLayer: 'transportation_name',
      minzoom: 13,
      maxzoom: 16,
      filter: (_z, f) => ['secondary', 'tertiary'].includes(propStr(f, 'class')),
      sort: (a, b) =>
        (ROAD_PRIORITY[String(a.class ?? '')] ?? 9) - (ROAD_PRIORITY[String(b.class ?? '')] ?? 9),
      symbolizer: new LineLabelSymbolizer({
        labelProps,
        fill: p.roadMinorLabel,
        stroke: p.halo,
        width: 2.5,
        fontFamily,
        fontSize: 10,
        fontWeight: 500,
        position: LineLabelPlacement.Center,
        maxLabelChars: 40,
        repeatDistance: 180,
      }),
    },
    {
      id: 'transportation-name-minor',
      dataLayer: 'transportation_name',
      minzoom: 14,
      maxzoom: 16,
      filter: (_z, f) => propStr(f, 'class') === 'minor',
      symbolizer: new LineLabelSymbolizer({
        labelProps,
        fill: p.roadMinorLabel,
        stroke: p.haloSoft,
        width: 2.2,
        fontFamily,
        fontSize: 9.5,
        fontWeight: 500,
        position: LineLabelPlacement.Center,
        maxLabelChars: 36,
        repeatDistance: 190,
      }),
    },
    {
      id: 'poi-transit-hospital',
      dataLayer: 'poi',
      minzoom: 14,
      maxzoom: 16,
      filter: (_z, f) => ['railway', 'hospital'].includes(propStr(f, 'class')),
      sort: (a, b) => propNum(a, 'rank', 99) - propNum(b, 'rank', 99),
      symbolizer: new CenteredTextSymbolizer({
        labelProps,
        fill: p.poiLabel,
        stroke: p.haloSoft,
        width: 2.2,
        fontFamily,
        fontSize: 10,
        fontWeight: 600,
      }),
    },
  ];
}
