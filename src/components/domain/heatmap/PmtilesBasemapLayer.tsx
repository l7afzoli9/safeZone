import React, { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import type * as L from 'leaflet';
import { PMTiles, type RangeResponse, type Source } from 'pmtiles';
import { leafletLayer, type LeafletLayerOptions } from 'protomaps-leaflet';
import { useI18n } from '../../../i18n';
import { useTheme } from '../../../context/ThemeContext';
import { getNativePlatform, isNativePlatform } from '../../../lib/native';
import {
  BASEMAP_PALETTES,
  buildOpenMapTilesLabelRules,
  buildOpenMapTilesPaintRules,
} from './openMapTilesStyle';

export const CASABLANCA_PMTILES_URL = '/maps/casablanca-v1.pmtiles';
export const PMTILES_CACHE_NAME = 'pmtiles-cache';

interface NetworkInformationLike {
  saveData?: boolean;
}

export function isSaveDataEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { connection?: NetworkInformationLike };
  return Boolean(nav.connection?.saveData);
}

/**
 * Capacitor Android's WebViewLocalServer returns an un-seeked full stream when serving
 * HTTP 206 Range requests. Reading the bundled 5.9 MB archive once into an ArrayBuffer and
 * slicing bytes in memory avoids corrupted tile reads and guarantees offline rendering.
 */
class BundledPmtilesSource implements Source {
  private bufferPromise: Promise<ArrayBuffer> | null = null;

  constructor(private readonly url: string) {}

  getKey(): string {
    return this.url;
  }

  async getBytes(offset: number, length: number): Promise<RangeResponse> {
    if (!this.bufferPromise) {
      this.bufferPromise = fetch(this.url).then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return res.arrayBuffer();
      });
    }
    const buffer = await this.bufferPromise;
    return {
      data: buffer.slice(offset, offset + length),
    };
  }
}

let sharedArchive: PMTiles | null = null;
let warmCachePromise: Promise<boolean> | null = null;

export function getCasablancaArchive(): PMTiles {
  if (!sharedArchive) {
    if (getNativePlatform() === 'android') {
      sharedArchive = new PMTiles(new BundledPmtilesSource(CASABLANCA_PMTILES_URL));
    } else {
      sharedArchive = new PMTiles(CASABLANCA_PMTILES_URL);
    }
  }
  return sharedArchive;
}

export async function isBasemapCached(url: string = CASABLANCA_PMTILES_URL): Promise<boolean> {
  if (isNativePlatform()) return true;
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  try {
    const absUrl = new URL(url, window.location.origin).href;
    const cache = await window.caches.open(PMTILES_CACHE_NAME);
    const match = (await cache.match(absUrl)) ?? (await cache.match(url));
    return Boolean(match);
  } catch {
    return false;
  }
}

async function pruneStaleBasemapEntries(cache: Cache, currentAbsUrl: string): Promise<void> {
  const keys = await cache.keys();
  await Promise.all(
    keys
      .filter((req) => req.url.endsWith('.pmtiles') && req.url !== currentAbsUrl)
      .map((req) => cache.delete(req))
  );
}

/**
 * Populates `pmtiles-cache` with a full `200 OK` response once while `/routes` is online.
 * Skipped when `navigator.connection.saveData` is enabled so data-saver users only fetch
 * small viewport byte ranges. Workbox `RangeRequestsPlugin` requires the cached full response
 * to synthesize offline `206 Partial Content` slices.
 */
export async function warmBasemapCache(url: string = CASABLANCA_PMTILES_URL): Promise<boolean> {
  if (isNativePlatform()) return true;
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  if (isSaveDataEnabled()) return false;
  if (await isBasemapCached(url)) return true;
  if (!navigator.onLine) return false;
  if (warmCachePromise) return warmCachePromise;

  warmCachePromise = (async () => {
    try {
      const absUrl = new URL(url, window.location.origin).href;
      const cache = await window.caches.open(PMTILES_CACHE_NAME);
      await pruneStaleBasemapEntries(cache, absUrl);
      if ((await cache.match(absUrl)) ?? (await cache.match(url))) {
        return true;
      }
      const res = await fetch(absUrl);
      if (res.ok && res.status === 200) {
        if (!((await cache.match(absUrl)) ?? (await cache.match(url)))) {
          await cache.put(absUrl, res);
        }
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      warmCachePromise = null;
    }
  })();

  return warmCachePromise;
}

interface PmtilesBasemapLayerProps {
  onFailure?: () => void;
  onCacheReady?: () => void;
}

export const PmtilesBasemapLayer: React.FC<PmtilesBasemapLayerProps> = ({
  onFailure,
  onCacheReady,
}) => {
  const map = useMap();
  const { language } = useI18n();
  const { resolvedTheme } = useTheme();
  const onFailureRef = useRef(onFailure);
  const onCacheReadyRef = useRef(onCacheReady);
  onFailureRef.current = onFailure;
  onCacheReadyRef.current = onCacheReady;

  useEffect(() => {
    let cancelled = false;
    const archive = getCasablancaArchive();
    const palette = BASEMAP_PALETTES[resolvedTheme];

    // Runtime interface matches protomaps-leaflet `PmtilesSource` (`getZxy`), while top-level
    // `pmtiles@4.5.0` carries distinct TS class identity from nested `pmtiles@3.2.1` types, and
    // `leafletLayer`'s `.d.ts` omits its inherited `L.GridLayer` base methods.
    const layer = leafletLayer({
      url: archive as unknown as LeafletLayerOptions['url'],
      maxDataZoom: 14,
      noWrap: true,
      lang: language,
      backgroundColor: palette.canvas,
      paintRules: buildOpenMapTilesPaintRules(resolvedTheme),
      labelRules: buildOpenMapTilesLabelRules(resolvedTheme, language),
    }) as unknown as L.GridLayer;

    layer.addTo(map);

    void archive
      .getHeader()
      .then(() => {
        if (cancelled) return;
        return warmBasemapCache().then((cached) => {
          if (!cancelled && cached) {
            onCacheReadyRef.current?.();
          }
        });
      })
      .catch(() => {
        if (!cancelled) {
          onFailureRef.current?.();
        }
      });

    return () => {
      cancelled = true;
      map.removeLayer(layer);
    };
  }, [map, language, resolvedTheme]);

  return null;
};
