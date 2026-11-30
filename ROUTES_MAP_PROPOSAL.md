# Amin PWA — `/routes` Base Map & Heat Map Proposal + Diagnostic Evidence

> **Status:** Compact `/routes` header (`c6d2ba2`) and versioned Casablanca PMTiles (`public/maps/casablanca-v1.pmtiles`, `5,941,292` bytes / `5.67 MiB`) are wired on `staging` with custom light/dark OpenMapTiles rules, Workbox runtime `RangeRequestsPlugin` (`maxEntries: 2`, `30d` expiry), and `navigator.connection.saveData` gating. **Step 3 revised plan below — awaiting approval before modifying any mock area/street data.**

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

### 4. Required Attribution (`CC-BY 4.0` + `ODbL`)

- Display visible, clickable OpenMapTiles (`CC-BY 4.0`) and OpenStreetMap (`ODbL`) attribution on the map and build notes:
  - Attribution text with links: [© OpenMapTiles](https://openmaptiles.org/) [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
  - HTML equivalent: `&copy; <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>`
  - French UI: `© OpenMapTiles © Contributeurs OpenStreetMap` (with links to `https://openmaptiles.org/` and `https://www.openstreetmap.org/copyright`)
  - Arabic UI: `© OpenMapTiles © مساهمو OpenStreetMap` (with links to `https://openmaptiles.org/` and `https://www.openstreetmap.org/copyright`)
  *(Note: ODbL Share-Alike obligations apply if derived `.pmtiles` extracts are publicly redistributed; OpenMapTiles schema design requires visible credit under CC-BY 4.0.)*

---

## Build Notes — Casablanca Base Map Archive (`2026-11-29`)

- **Required attribution:** [© OpenMapTiles](https://openmaptiles.org/) [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
- **JDK runtime (isolated from system JDK 17):** Eclipse Temurin JDK `21.0.13.1+2` installed at `%LOCALAPPDATA%\Programs\Eclipse Adoptium\jdk-21.0.13.1+2` (ZIP SHA-256 verified: `bbebea1469996b276683c9299c227b294f85c847039c82633218186a4ad4fbf2`). Global system `java -version` remains `17.0.12`.
- **Tile generator:** `planetiler.jar` `v0.10.2` (`https://github.com/onthegomap/planetiler/releases/download/v0.10.2/planetiler.jar`), verified SHA-256: `f310bd0413e2e4512b27f4046d418664e8e1d3bf31603c2a70e23de06c167e4d` (`93,278,824` bytes), built in `%TEMP%\amin-map-build\`.
- **Source OSM extract:** Geofabrik `morocco-latest.osm.pbf` (`https://download.geofabrik.de/africa/morocco-latest.osm.pbf`) stored in `%TEMP%\amin-map-build\morocco-latest.osm.pbf`:
  - **Size:** `244,834,710` bytes (`233.4 MiB`)
  - **Upstream `Last-Modified`:** `Sun, 29 Nov 2026 07:14:19 GMT` (`2026-11-29T07:14:19Z`)
  - **Downloaded (UTC):** `2026-11-29T23:39:24.4307520Z`
  - **MD5:** `216ba7cae25142c06a352baf4c145e0a` (matched Geofabrik `.md5`)
  - **SHA-256:** `fa33f42165397642e317998448e71c96fe377b1bb2b3375c052597887dc07a70`
- **Reference datasets fetched via `--download` into `%TEMP%\amin-map-build\sources`:**
  - `lake_centerline.shp.zip` (`https://github.com/acalcutt/osm-lakelines/releases/download/v12/lake_centerline.shp.zip`, MIT / OSM ODbL)
  - `water-polygons-split-3857.zip` (`https://osmdata.openstreetmap.de/download/water-polygons-split-3857.zip`, OSM ODbL)
  - `natural_earth_vector.sqlite.zip` (`https://naciscdn.org/naturalearth/packages/natural_earth_vector.sqlite.zip`, Public Domain)
- **Build command:**
  ```powershell
  & "$env:LOCALAPPDATA\Programs\Eclipse Adoptium\jdk-21.0.13.1+2\bin\java.exe" -Xmx2g -jar "$env:TEMP\amin-map-build\planetiler.jar" `
    "--osm_path=$env:TEMP\amin-map-build\morocco-latest.osm.pbf" `
    "--download" `
    "--download_dir=$env:TEMP\amin-map-build\sources" `
    "--tmpdir=$env:TEMP\amin-map-build\tmp" `
    "--download_threads=4" `
    "--bounds=-7.82,33.36,-7.42,33.65" `
    "--maxzoom=14" `
    "--force" `
    "--output=$env:TEMP\amin-map-build\casablanca-v1.pmtiles"
  ```
- **Output archive (`public/maps/casablanca-v1.pmtiles`, tracked via `!public/maps/casablanca-v1.pmtiles` exception in `.gitignore`):**
  - **Exact file size:** `5,941,292` bytes (`5.67 MiB`, `5.9 MB` decimal)
  - **SHA-256:** `3e9bb6868bb83971459d2ba7a8a44b7f6aaecebac9fda42c816531d1b4d2609b`
  - **Timestamp (UTC):** `2026-11-29T23:51:03.1307082Z`
  - **PMTiles v3 header:** zoom `0–14`, bounds `-7.82,33.36,-7.42,33.65` (`minLon,minLat,maxLon,maxLat`), center `-7.62,33.505` @ z10, `428` addressed tiles (`409` entries / `397` unique tile contents), `450,974` features, MVT gzip-compressed.
- **Version bump / cache-replacement procedure (`v1` -> `v2`):**
  1. Download/verify updated `morocco-latest.osm.pbf` into `%TEMP%\amin-map-build\` and run Planetiler `v0.10.2` (`--output=...casablanca-v2.pmtiles`), recording new file size, SHA-256, and upstream timestamp above.
  2. Replace `public/maps/casablanca-v1.pmtiles` with `public/maps/casablanca-v2.pmtiles`, update `.gitignore` (`!public/maps/casablanca-v2.pmtiles`), and bump `CASABLANCA_PMTILES_URL` in `src/components/domain/heatmap/PmtilesBasemapLayer.tsx`.
  3. On first `/routes` open while online (when `navigator.connection.saveData` is false), `warmBasemapCache()` deletes all older `*.pmtiles` entries in `'pmtiles-cache'` before storing the new `v2` `200 OK` response (and Workbox `ExpirationPlugin` caps `'pmtiles-cache'` at `maxEntries: 2`, `maxAgeSeconds: 2592000` / 30 days), preventing mixed-version HTTP `Range` directory offsets.
- **Known limitation — missing street-line labels (`transportation_name`) at `z11–z14` (not yet fixed):**
  - **Cause:** `protomaps-leaflet` v5.1.0 `LineLabelSymbolizer` splits paths wherever curves exceed `4°` (`Math.PI / 45`), ignores features whose tile bbox is under `20 px`, and skips any straight sub-segment shorter than `measureText(label) + 2 * textHeight`. In Casablanca at `z14`, intersections and curved roundabouts split named boulevards into sub-segments too short for Arabic/French avenue names to place along the line.
  - **Proposed fix (awaiting go-ahead):** Place point/shield fallback labels (`CenteredTextSymbolizer` / `OffsetTextSymbolizer`) on primary/trunk/secondary road midpoints at `z14+`, or pre-merge contiguous same-name `transportation_name` ways with relaxed angular tolerance / overzoom label rendering (`z15`).
- **Sample tile attribute audit (`12/1961/1642`, `13/3922/3283`, `14/7844/6567`):**
  - `place`: `name`, `name:fr`, `name:ar`, `name:latin`, `name:nonlatin`, `name_int`, `name:en`, `name_en`, `name_de`, `name:es`, plus 50+ ISO tags on `Casablanca`. Missing `name:ar` / `name:fr` observed on `Casa Anfa` (`3/32` missing `name:ar`, `2/32` missing `name:fr` at `z12`; `7/36` missing `name:ar`, `5/36` missing `name:fr` at `z14`), which only has Latin tags (`name:latin` / `name_int` / `name`). Raw `name` concatenates scripts (`"Casablanca ⵜⴰⴷⴷⴰⵔⵜ ⵜⵓⵎⵍⵉⵍⵜ الدار البيضاء"`).
  - `transportation_name`: at `z14` (`375` features, `374` named), `name:fr` is present on `185`, `name:ar` on `179`, `name:nonlatin` on `192` (covering 13 Arabic-labeled streets without an explicit `name:ar` tag), and `name:latin` / `name_int` / `name` on `374`.
  - `poi` (`z14`, `2,139` features): `name:fr` (`322`), `name:ar` (`274`), `name:nonlatin` (`278`), `name:en` (`118`), `name:latin` (`1,603`), `name` (`1,534`).
  - `water_name` / `mountain_peak` / `aerodrome_label` / `waterway`: expose `name`, `name:ar`, `name:fr`, `name:latin`, `name:nonlatin`, `name_int`, `name_en`, `name_de` (`place`/`poi`/`transportation_name` carry the populated urban attributes).
  - **Documented fallback order (`src/components/domain/heatmap/openMapTilesStyle.ts`):**
    - `fr`: `['name:fr', 'name:latin', 'name_int', 'name']`
    - `ar`: `['name:ar', 'name:nonlatin', 'name']`
- **Frontend packages, offline runtime route, & `saveData`:** `pmtiles@4.5.0` and `protomaps-leaflet@5.1.0` (loaded inside the lazy `/routes` chunk only) + Workbox `CacheFirst` runtime route in `vite.config.ts` (`urlPattern: /\.pmtiles$/i`, `cacheName: 'pmtiles-cache'`, `statuses: [200]`, `expiration: { maxEntries: 2, maxAgeSeconds: 2592000 }`, `rangeRequests: true`; excluded from precache). Cache warm-up starts only after `/routes` mounts in Map mode and is skipped when `navigator.connection.saveData` is `true`.
- **Git exclusion:** `.gitignore` ignores raw/scratch `*.pmtiles`, `*.mbtiles`, `*.osm.pbf`, `*.osm.pbf.md5`, `planetiler.jar`, and `/data/`, with `!public/maps/casablanca-v1.pmtiles` keeping the runtime Casablanca archive versioned.

---

## Step 3 (Revised): Casablanca OSM Data Inspection & Alignment Plan (Proposal Only — No Mock Data Modified Yet)

### 1. Ground-Truth Inspection of `morocco-latest.osm.pbf` (`-7.82,33.36,-7.42,33.65`)
- **Nodes & ways in bounds:** `758,830` nodes and `123,623` ways.
- **`place=suburb|quarter|neighbourhood` polygons vs points:**
  - **Point nodes (`142`):** `89` `neighbourhood`, `30` `quarter`, `23` `suburb` (e.g., `Racine`, `Bourgogne`, `Oasis`, `Riviera`, `Berger` are mapped only as point nodes).
  - **`place` polygons (`2` closed ways, `0` relations):** only **`1`** `place=neighbourhood` closed way (`way/375456667` `Diar Essaada`, missing `name:ar`), **`1`** `place=quarter` closed way (`way/765404271` `Omrane Sahel`), and **`0`** `place=suburb` polygons.
- **Administrative boundary polygons (`boundary=administrative`):**
  - **`admin_level=10` (Casablanca's `16` official arrondissements):** **All `16/16` relations** (`Anfa`, `Maârif`, `Sidi Belyout`, `Mers Sultan`, `Al Fida`, `Aïn Chock`, `Hay Hassani`, `Sidi Moumen`, `Moulay Rachid`, `Sidi Othmane`, `Ben M'Sick`, `Sbata`, `Roches Noires`, `Hay Mohammadi`, `Aïn Sebaâ`, `Sidi Bernoussi`, plus `admin_level=8` `Méchouar de Casablanca`) have **`0` missing ways** inside our bounds and **`16/16` carry both `name:fr` and `name:ar`**.
  - **`admin_level=11` (sub-neighborhoods):** partial coverage only (`6` relations including `Gauthier`, `Beauséjour`, `CIL`, `Val Fleuri`, `Triangle d'Or`, `Hay El Hana`, plus `4` named closed ways `Derb Lakdim`, `Hay Rmila`, `Derb el Kheir`, `Hay el Yacout`).
  - **Assessment:** `place=suburb|neighbourhood` polygons alone are **not** usable (`0` suburbs, `1` neighbourhood polygon). By contrast, OSM's **`16` `admin_level=10` arrondissement boundaries** are complete, non-overlapping, bilingual polygons that align cleanly with coastline/road borders in `casablanca-v1.pmtiles`. (Sub-arrondissement labels like `Gauthier`/`Racine`/`Bourgogne`/`Oasis` lack uniform polygons in OSM.)
- **Named roads (`highway`):** **`60,339`** total highway ways in bounds, of which **`11,258` are named** (**`2,506`** distinct street names; `5,238` ways with `name:fr`, `5,376` ways with `name:ar`; including `183` `motorway`, `288` `trunk`, `1,073` `primary`, `1,141` `secondary`, `1,518` `tertiary`, and `6,494` `residential`), including **`270`** distinct named `trunk`/`primary`/`secondary`/`tertiary` arterials in central Casablanca (`-7.68..-7.59, 33.54..33.61`).

### 2. Proposed Extraction Plan (Casablanca Only — No Rabat / Marrakech Areas Added)
1. **Extract from the exact same `morocco-latest.osm.pbf`** (using a reproducible Node/Java extraction script backed by `planetiler.jar`'s `OsmInputFile` + JTS polygon/simplification utilities — zero new system binaries required):
   - **`public/mock/neighborhoods.geojson`:** Extract core Casablanca arrondissement polygons (`admin_level=10`: e.g. `Arrondissement du Maârif`, `Arrondissement d'Anfa`, `Arrondissement de Sidi Belyout`, `Arrondissement de Mers Sultan`, `Arrondissement d'Aïn Chock`, `Arrondissement de Hay Hassani`, etc. — simplified cleanly to ~10–25 KB) so area borders follow real roads/coastline in `casablanca-v1.pmtiles`. *(Alternative if finer central zones like `Gauthier` are kept: retain `admin_level=11` `Gauthier` relation + `Maârif`/`Anfa`/`Sidi Belyout`/`Mers Sultan` `admin_level=10` arrondissements, or partition central arrondissements along major arteries; open for your preference.)*
   - **`public/mock/streets.geojson`:** Extract & merge contiguous named OSM ways (`LineString` / `MultiLineString`, simplified via Douglas-Peucker) for key central Casablanca corridors (`Boulevard Mohamed Zerktouni`, `Boulevard Brahim Roudani`, `Boulevard Al Massira Al Khadra`, `Boulevard d'Anfa`, `Rue Jean Jaurès`, `Boulevard Moulay Youssef`, `Boulevard de Bourgogne`, `Avenue Hassan II`, `Avenue Mers Sultan`, `Avenue 2 Mars`, `Boulevard Ouled Ziane`, etc.), tagged with `neighborhood_id` matching the extracted arrondissement IDs.
2. **Synchronize synthetic demo tables (`zones.json`, `area-stats.json`, `routes.json`) strictly for Casablanca:**
   - Keep stats **synthetic**, preserve **`MIN_REPORTS = 5`**, keep `3–5` Casablanca areas above threshold in teal and the rest gray (`"Pas encore assez de signalements"`), and keep the **`Aperçu (données synthétiques)`** badge & legend text.
   - Do **not** add mock areas to Rabat or Marrakech (`zones.json` / city selectors referencing non-Casablanca routes show a clear `"Aperçu : Casablanca uniquement"` notice when selected).
