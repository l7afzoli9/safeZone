import fs from 'node:fs';
import path from 'node:path';

const OUTPUT_PATH = path.resolve(process.cwd(), 'data', 'raw', 'casablanca_poi.geojson');

const OVERPASS_QUERY = `[out:json][timeout:90];
(
  nwr["amenity"="hospital"](33.45,-7.85,33.70,-7.40);
  nwr["amenity"="place_of_worship"]["religion"~"muslim|christian"](33.45,-7.85,33.70,-7.40);
);
out center tags;`;

const SERVERS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

const ROUND_DELAYS_MS = [20_000, 40_000];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toGeoJson(overpassJson) {
  const elements = Array.isArray(overpassJson?.elements) ? overpassJson.elements : [];
  const features = [];

  for (const el of elements) {
    const lat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
    const lon = typeof el.lon === 'number' ? el.lon : el.center?.lon;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

    features.push({
      type: 'Feature',
      id: `${el.type}/${el.id}`,
      properties: el.tags ?? {},
      geometry: {
        type: 'Point',
        coordinates: [lon, lat],
      },
    });
  }

  return {
    type: 'FeatureCollection',
    features,
  };
}

async function fetchFromServer(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 95_000);
  try {
    const body = new URLSearchParams({ data: OVERPASS_QUERY }).toString();
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        'User-Agent': 'AminPWA/1.0 (Casablanca POI builder)',
      },
      body,
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    const json = await res.json();
    if (!json || !Array.isArray(json.elements)) {
      throw new Error('Invalid Overpass response: missing elements array');
    }
    return json;
  } finally {
    clearTimeout(timeout);
  }
}

async function main() {
  for (let round = 0; round < 3; round += 1) {
    console.log(`[fetch-overpass] Round ${round + 1}/3...`);
    for (const server of SERVERS) {
      try {
        console.log(`[fetch-overpass] Querying ${server}`);
        const data = await fetchFromServer(server);
        const geojson = toGeoJson(data);
        fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
        fs.writeFileSync(OUTPUT_PATH, JSON.stringify(geojson, null, 2), 'utf8');
        console.log(
          `[fetch-overpass] Saved ${geojson.features.length} features to ${OUTPUT_PATH}`
        );
        return;
      } catch (err) {
        console.warn(`[fetch-overpass] Failed (${server}): ${err?.message ?? err}`);
      }
    }

    if (round < ROUND_DELAYS_MS.length) {
      const waitMs = ROUND_DELAYS_MS[round];
      console.log(`[fetch-overpass] Waiting ${waitMs / 1000}s before next round...`);
      await sleep(waitMs);
    }
  }

  console.error('[fetch-overpass] All Overpass servers failed after 3 rounds.');
  process.exit(1);
}

main();
