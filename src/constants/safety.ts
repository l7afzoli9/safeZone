import { interpolateRgbBasis } from 'd3-interpolate';
import { scaleThreshold } from 'd3-scale';

/**
 * Single source of truth for minimum independent reports required before
 * showing aggregated counts or sequential shading on any map, list, or sheet.
 */
export const MIN_REPORTS = 5;

export const MAP_ZOOM = {
  default: 13,
  min: 11,
  max: 16,
} as const;

export interface HeatBinSpec {
  step: number;
  min: number;
  max: number | null;
  lightFill: string;
  lightInk: string;
  darkFill: string;
  darkInk: string;
}

/**
 * Harmonized 5-step Indigo -> Electric Violet -> Cyan-Teal sequential scale.
 */
const lightInterpolator = interpolateRgbBasis([
  '#CCFBF1',
  '#67E8F9',
  '#7C6BFF',
  '#4334D6',
  '#231A7A',
]);
const darkInterpolator = interpolateRgbBasis([
  '#1E184A',
  '#3729B8',
  '#5B4CF5',
  '#38BDF8',
  '#67E8F9',
]);

export const HEAT_THRESHOLDS: [number, number, number, number] = [
  MIN_REPORTS + 3,
  MIN_REPORTS + 7,
  MIN_REPORTS + 12,
  MIN_REPORTS + 20,
];

export const HEAT_BINS: HeatBinSpec[] = [
  {
    step: 0,
    min: MIN_REPORTS,
    max: HEAT_THRESHOLDS[0] - 1,
    lightFill: lightInterpolator(0),
    lightInk: '#0F1226',
    darkFill: darkInterpolator(0),
    darkInk: '#F2F4FF',
  },
  {
    step: 1,
    min: HEAT_THRESHOLDS[0],
    max: HEAT_THRESHOLDS[1] - 1,
    lightFill: lightInterpolator(0.25),
    lightInk: '#0F1226',
    darkFill: darkInterpolator(0.25),
    darkInk: '#F2F4FF',
  },
  {
    step: 2,
    min: HEAT_THRESHOLDS[1],
    max: HEAT_THRESHOLDS[2] - 1,
    lightFill: lightInterpolator(0.5),
    lightInk: '#FFFFFF',
    darkFill: darkInterpolator(0.5),
    darkInk: '#FFFFFF',
  },
  {
    step: 3,
    min: HEAT_THRESHOLDS[2],
    max: HEAT_THRESHOLDS[3] - 1,
    lightFill: lightInterpolator(0.75),
    lightInk: '#FFFFFF',
    darkFill: darkInterpolator(0.75),
    darkInk: '#0B0820',
  },
  {
    step: 4,
    min: HEAT_THRESHOLDS[3],
    max: null,
    lightFill: lightInterpolator(1),
    lightInk: '#FFFFFF',
    darkFill: darkInterpolator(1),
    darkInk: '#0B0820',
  },
];

const stepIndexScale = scaleThreshold<number, number>()
  .domain(HEAT_THRESHOLDS)
  .range([0, 1, 2, 3, 4]);

export function getHeatBinForCount(count: number): HeatBinSpec {
  const idx = stepIndexScale(count);
  return HEAT_BINS[idx] ?? HEAT_BINS[0];
}

export function getAreaColors(
  reportCount: number | null,
  belowThreshold: boolean,
  theme: 'light' | 'dark'
): {
  fill: string;
  stroke: string;
  ink: string;
  fillOpacity: number;
  dashArray?: string;
} {
  if (belowThreshold || reportCount === null || reportCount < MIN_REPORTS) {
    return theme === 'dark'
      ? {
          fill: '#4C4A6B',
          stroke: '#8489B0',
          ink: '#B4B8D8',
          fillOpacity: 0.2,
          dashArray: '6 5',
        }
      : {
          fill: '#9BA3BD',
          stroke: '#6E7899',
          ink: '#4A516E',
          fillOpacity: 0.18,
          dashArray: '6 5',
        };
  }

  const bin = getHeatBinForCount(reportCount);
  if (theme === 'dark') {
    return {
      fill: bin.darkFill,
      stroke: '#A89EFF',
      ink: bin.darkInk,
      fillOpacity: 0.56,
    };
  }
  return {
    fill: bin.lightFill,
    stroke: '#3729B8',
    ink: bin.lightInk,
    fillOpacity: 0.5,
  };
}
