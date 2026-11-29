# Amin PWA — `/routes` Base Map & Heat Map Proposal + Diagnostic Evidence

> **Status:** Diagnostic evidence and Steps 2–3 proposals only — **NO CODE OR MAP DOWNLOADS IMPLEMENTED YET**. Waiting for approval on Step 2 before downloading Geofabrik `.osm.pbf` data or modifying application/mock files.

---

## Step 1: Real Production Build Diagnostic (`/routes`)

- **Commands run:** `npm run build` (`tsc -b && vite build` -> `73` precache entries, `1286.07 KiB`, exited `0`) and `vite preview` (`127.0.0.1:4178`) tested at `375×812` via [`qa-routes-diagnostic.mjs`](file:///C:/Users/Dell/.gemini/antigravity/brain/c6eec317-7da2-4c38-af16-b40fdc40f854/scratch/qa-routes-diagnostic.mjs).
- **Network requests on `/routes` (`375×812`):**
  - `fr` `light`: `47` total same-origin requests (`0` third-party requests, `0` console errors)
  - `ar` `dark`: `44` total same-origin requests (`0` third-party requests, `0` console errors)
  - Zero third-party tile servers (CARTO, OSM tile servers, etc.) are contacted.
- **What renders inside Leaflet panes (`375×812`, default `Rues` + `30 jours` + `Tout`):**
  - `.leaflet-tile-pane`: **`0` children / `0` `<img>` tiles** — there is no base map layer at all (no city street grid, coastline, parks, or place names).
  - `.leaflet-overlay-pane`: **`1` SVG overlay with `25` `<path>` elements**:
    - **`7`** non-interactive beige/slate base-land rectangles (`neighborhoods.geojson` — Casablanca neighborhoods only, floating on empty `#E0DFD8` / `#121E26` canvas).
    - **`11`** visible colored sequential-teal interactive street `<path>` lines (`rgb(13, 78, 86)` to `rgb(211, 236, 239)` in `fr` light; `rgb(26, 65, 73)` to `rgb(130, 216, 226)` in `ar` dark).
    - **`7`** gray dashed interactive street `<path>` lines (`stroke-dasharray: 6 5`, below `MIN_REPORTS = 5`).
  - `.leaflet-marker-pane`: `0` children (police stations off by default).
  - `.leaflet-tooltip-pane`: `0` children in `street` mode.
- **`public/mock/area-stats.json` breakdown (`MIN_REPORTS = 5`, `300` total entries across `25` Casablanca-only areas × `3` windows × `4` time buckets):**
  - **Raw `(area, window, time_bucket)` entries:** **`44` above `5`** (`23/216` street rows, `21/84` neighborhood rows) vs **`256` below `5`** (`193/216` street rows, `63/84` neighborhood rows).
  - **By active filter combination (`getAreaStats` aggregation):**
    - Default `street | 30d | all`: **`11` above / `7` below** (`11` colored visible streets)
    - `street | 7d | all`: `4` above / `14` below
    - `street | 30d | evening`: `3` above / `15` below
    - `street | 30d | night`: `2` above / `16` below
    - `street | 30d | afternoon`: `1` above / `17` below
    - `street | 30d | morning` and all `street | 7d | <bucket>` views: **`0` above** (shows `EmptyState` instead of the map)
    - `neighborhood | 30d | all`: `5` above / `2` below (`neighborhood | 7d | <bucket>`: `0` above)
  - **Missing cities:** Rabat (`z_rab_agdal`, `z_rab_hassan`, `z_rab_ryad` exist in `zones.json`) and Marrakech (exists in `stations.json` / `cities.json`) have **`0` areas** in `neighborhoods.geojson`, `streets.geojson`, and `area-stats.json`.

---

## Step 2: Proposed Self-Hosted Vector Base Map (PMTiles — Pending Approval)

**No external tile servers (no CARTO, no `tile.openstreetmap.org`, no third-party CDNs).**

### 1. Build Pipeline & Estimated Sizes (Local Geofabrik Source)

1. Download Geofabrik's **`morocco-latest.osm.pbf`** locally (~**230–265 MB** compressed raw OSM extract).
2. Generate vector tiles locally using **Planetiler** (OpenMapTiles profile) or **`osmium` + `tilemaker` / `pmtiles extract`** clipped to the urban metropolitan extents at **`--maxzoom=14`** (retaining street networks, neighborhoods/places, water, parks, and light landuse without elevation/terrain bloat):
   - **Casablanca metro extract:** estimated **~15–45 MB** (typically ~15–25 MB for the dense core metro bbox; up to ~45 MB if wider suburbs are included).
   - **Rabat (–Salé) urban extract:** estimated **~8–20 MB** (medium urban metro extent).
   - **Marrakech urban extract:** estimated **~5–20 MB** (medium urban metro extent).
   - **All three cities together:**
     - **Option A — Three separate per-city `.pmtiles` files (`public/maps/casablanca.pmtiles`, `rabat.pmtiles`, `marrakech.pmtiles`):** combined total **~28–85 MB**, where a user in one city only fetches byte ranges from that city's file.
     - **Option B — Single merged bounding-box extract (`morocco-cities.pmtiles`):** estimated **~30–90 MB** if tightly bounded, or larger if the rural corridor between Rabat and Marrakech is included cleanly without polygon clipping (`--region`).
   *(Recommendation: per-city `.pmtiles` files loaded by active city selector / viewport bounds, keeping each mobile download ~5–25 MB; exact measured byte sizes will be reported right after extraction if approved.)*

### 2. Offline Service Worker Architecture (`vite.config.ts` / Workbox)

Because `PMTiles` reads specific tiles via **`HTTP Range: bytes=...`** requests expecting **`206 Partial Content`**, placing `.pmtiles` in `workbox.globPatterns` (`vite.config.ts:59`) fails offline (precaching stores full `200 OK` blobs without range slicing):

1. **Exclude `*.pmtiles` from `globPatterns`** so cold visits on Home (`/`) never download multi-megabyte map files during PWA precache.
2. **Add a Workbox runtime route** for `url.pathname.endsWith('.pmtiles')` using:
   - `CacheFirst` (`cacheName: 'pmtiles-cache'`)
   - `CacheableResponsePlugin({ statuses: [200, 206] })`
   - `RangeRequestsPlugin()` (slices stored `200 OK` `.pmtiles` responses into `206 Partial Content` chunks offline)
3. **Cache Warming:** When `/routes` opens while online (or via an explicit offline-map toggle), perform a non-ranged `caches.open('pmtiles-cache').then(c => c.add(url))` once per city if absent so the full `200 OK` asset is cached for offline `RangeRequestsPlugin` slicing. Retain the existing `@turf/turf` SVG fallback in `AreaLayer.tsx` when offline without a warmed city cache.

### 3. Light & Dark Theme Styling + Localization

- Integrate **`pmtiles`** + **`protomaps-leaflet`** inside the existing `react-leaflet` `<MapContainer>` (`AreaLayer.tsx`), keeping the choropleth `<GeoJSON>`, `<StationLayer>` clustering, `<ZoomControl>`, and `FitBoundsHelper` intact.
- Use custom low-saturation `paintRules` and `labelRules` paired with `ThemeContext`:
  - **Light (`Morning Linen`):** `#EFECE4` / `#F5F2EB` land, `#E5E0D4` subtle buildings, `#FFFFFF` roads with `#D6CFC0` casings, `#D4E5E9` water, `#465862` muted place/street labels so the `#D3ECEF`–`#0D4E56` sequential teal choropleth reads clearly.
  - **Dark (`Deep Sea`):** `#101A20` land, `#1B2C36` subtle buildings, `#253A46` minor roads, `#0B222C` water, `#B8C7CF` labels under dark sequential teal (`#1A4149`–`#82D8E2`).
- Bind label preference dynamically (`name:fr` for `fr`, `name:ar` with `name` fallback for `ar`).

### 4. Required ODbL Attribution

- Display visible, clickable OpenStreetMap ODbL attribution on the map corner and legend footer:
  - English / canonical link: `© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a> (ODbL)`
  - French UI: `© Contributeurs OpenStreetMap (ODbL)` linking to `https://www.openstreetmap.org/copyright`
  - Arabic UI: `© مساهمو OpenStreetMap (ODbL)` linking to `https://www.openstreetmap.org/copyright`
  *(If standard OpenMapTiles schema rules are used, include schema credit if required; note ODbL Share-Alike obligations if raw `.pmtiles` are publicly redistributed.)*

---

## Step 3: Proposed Changes to Mock `area-stats.json` & Multi-City Mock Data (Proposal Only)

- Keep **`MIN_REPORTS = 5`** (`src/constants/safety.ts`) unchanged.
- Keep the existing **`Aperçu`** badge and **`Aperçu (données synthétiques)`** legend callout on `/routes`.
- Expand mock geometries (`neighborhoods.geojson`, `streets.geojson`) and `public/mock/area-stats.json` cleanly from Casablanca-only to **Casablanca, Rabat, and Marrakech** (matching cities in `stations.json` / `cities.json`), calibrated per city:
  - **`3–5` colored areas/streets per city** spanning multiple sequential teal bins (`5–7`, `8–11`, `12–16`, `17+` distinct reporters), ensuring at least `3` colored areas remain visible across default `30d | all` and common evening/afternoon filters.
  - **Remaining ~50–65% of areas per city** intentionally below `5` distinct reporters so they render in neutral dashed gray with **`Pas assez de signalements`** (`heatmap.belowThresholdTitle`) and suppress counts (`null`).
