# Amin — Mobile-First Community Safety PWA

**Amin** is an installable, mobile-first Progressive Web App (PWA) for community safety in Morocco, built around privacy-by-design (Morocco Law 09-08 / CNDP data minimization), calm visual ergonomics, and trilingual RTL/LTR support (`fr`, `en`, `ar`).

---

## Core Capabilities

- **Official Emergency Shortcuts:** Persistent one-tap `tel:19` (DGSN Police) and `tel:177` (Gendarmerie Royale) actions, plus nearest-station lookup (`NearestStationsSheet`).
- **Safety Mode & Emergency Contacts (`/safety`):** 800 ms press-and-hold (pointer and keyboard) transition between Green, Yellow (WhatsApp draft location sharing with trusted contacts), and Red (`tel:19` dial link + local dual-camera frame capture with manual Web Share). Direct `?level=` URL deep links/reloads cannot bypass the 800 ms hold guard.
- **Anonymous Incident Reporting (`/report`):** 3-step flow without free-text notes: (1) incident type (`theft`, `harassment`, `suspicious_activity`, `other`), (2) approximate neighborhood/street selection, 5-day local recent places, consent-gated estimation (`src/services/geo.ts`), or anywhere interactive map & geocoding picker (`ReportLocationMap`, `src/services/geocoding.ts`), and (3) approximate time window (`morning`, `afternoon`, `evening`, `night`) with hourly anti-abuse rate limiting.
- **Merged Map-First Itinéraires & Community Heat Map (`/routes`):** Full-bleed React-Leaflet map with global world map support, self-hosted Casablanca PMTiles (`/maps/casablanca-v1.pmtiles`), and OSM-aligned Casablanca arrondissement (`16`) & central arterial (`16`) GeoJSON overlays generated via [`tools/ExtractCasablancaMockGeoJson.java`](tools/ExtractCasablancaMockGeoJson.java). Includes toggleable Police Stations, Nearby Places (`public/data/pois.json`), Incident Icons (at zoom >= 15), a 5-step sequential teal choropleth + thermal density glow (`MIN_REPORTS = 5`), accessible alphabetical `AreaListView` toggle, `@turf/turf` offline SVG schematic fallback, route planner presets, and city selector (`"Preview: Casablanca only"` for Rabat/Marrakech).
- **Native Android & iOS Apps (Capacitor 9):** Wrapped as `ma.amin.safety` (`capacitor.config.ts`) with native geolocation, haptics, share sheet, splash screen, and status bar integration (`src/lib/native.ts`), automated CI builds (`.github/workflows/native-builds.yml`), store assets (`assets/`), and privacy policy ([`public/privacy.html`](public/privacy.html), [`docs/STORE_LISTING_AND_PRIVACY.md`](docs/STORE_LISTING_AND_PRIVACY.md)).
- **Vitrine Showcase (`vitrine/`):** Standalone landing page (`amin-vitrine`, React + Vite + Tailwind CSS) presenting the app and its safety features.
- **Trilingual RTL/LTR & Theming:** Instant switching across French (`fr`, LTR), English (`en`, LTR), and Modern Standard Arabic (`ar`, RTL) in Settings, plus `System / Light / Dark` themes persisted in `localStorage`.
- **Law 09-08 Data Controls:** Full JSON data export (session, reports, contacts, votes, recent paths/places, station flags, POI layer settings) and immediate one-tap local data deletion in Settings.

> **Preview Notice:** The `/routes` map overlays **synthetic demonstration statistics** (`/public/mock/area-stats.json`, `routes.json`, `reports.json`) on **real Casablanca street and arrondissement names** until connected to a live backend.

> **Pending Production Data & Backend Tasks:** Rabat and Marrakech remain empty on `/routes` (`"Preview: Casablanca only"`). Before real/production data is enabled, a local Casablanca reviewer must verify the **`Oasis`-in-`Maârif` placement** and **every Arabic and French arrondissement & street name**, extend tile/GeoJSON coverage as needed, and complete [`BACKEND_PLAN.md`](BACKEND_PLAN.md) + Law 09-08 legal sign-off for PHP + MySQL endpoints.

> **Device Verification Status:** Physical iOS hardware (`iPhone` Safari & WKWebView), physical Android hardware, and native in-app WebViews (Instagram/WhatsApp/Facebook) should be verified using [`PHYSICAL_DEVICE_CHECKLIST.md`](PHYSICAL_DEVICE_CHECKLIST.md) alongside automated Vitest checks.

See [`APP_OVERVIEW.md`](APP_OVERVIEW.md) for a full architecture and screen-by-screen overview.

---

## Local Development, Tests, Native & Vitrine

```bash
npm install
npm run dev          # Start local dev server
npm test             # Run Vitest unit & integration suite
npm run check:i18n   # Verify fr/en/ar key, array, and placeholder parity
npm run build        # Type-check (tsc -b) + production PWA build
npm run preview      # Preview production build locally
```

### Native Mobile (Capacitor)

```bash
npm run build:native # Build web bundle and sync Capacitor Android/iOS projects
npm run cap:android  # Open Android project in Android Studio
npm run cap:ios      # Open iOS project in Xcode
npm run cap:assets   # Regenerate Android/iOS icons and splash screens
```

### Vitrine Landing Page

```bash
cd vitrine
npm install
npm run dev          # Start showcase site on port 5174
```

---

## Swapping `/mock/*.json` for a PHP + MySQL REST API

All data reads and writes are isolated inside [`src/services/api.ts`](src/services/api.ts).

| Frontend Method (`api.ts`) | PHP Endpoint | Method | Request / Query | Expected JSON Response |
|---|---|---|---|---|
| `getSession()` | `/api/me.php` | `GET` | Auth cookie / bearer token | `UserSession` |
| `updateSession(patch)` | `/api/me.php` | `PATCH` | Partial `UserSession` JSON | Updated `UserSession` |
| `getZones()` | `/api/zones.php` | `GET` | Optional `?city=` | `{ "min_display_threshold": 5, "window_days": 14, "zones": Zone[] }` |
| `getNeighborhoodsGeoJson()` | `/api/areas.php?format=geojson&type=neighborhood` | `GET` | — | GeoJSON `FeatureCollection<Polygon>` with `{ id, name_ar, name_fr }` |
| `getStreetsGeoJson()` | `/api/areas.php?format=geojson&type=street` | `GET` | — | GeoJSON `FeatureCollection<LineString>` with `{ id, name_ar, name_fr, neighborhood_id }` |
| `getAreaStats(params)` | `/api/areas?type=street\|neighborhood&time_bucket=...&window=...` | `GET` | `type`, `time_bucket`, `window` | Aggregated entries; **server suppresses counts (`null`, `below_threshold: true`) whenever `< MIN_REPORTS` (default `5`)** |
| `getReports(zoneId?)` | `/api/reports.php` | `GET` | Optional `?zone_id=` | `{ "reports": IncidentReport[] }` |
| `submitReport(input)` | `/api/reports.php` | `POST` | `{ zone_id, area_type?, area_id?, exact_lat?, exact_lng?, incident_type, time_bucket }` | `201 Created` with `IncidentReport` (`429` on rate limit) |
| `voteReport(id, choice)` | `/api/reports.php?action=vote` | `POST` | `{ report_id, choice }` | `{ "ok": true }` |
| `getRoutePresets()` | `/api/route-hints.php` | `GET` | — | `{ "preset_routes": RouteHintPreset[] }` |
| `getStations()` / `getCities()` / `submitStationFlag()` | `/api/stations.php`, `/api/cities.php`, `/api/station-flags.php` | `GET` / `POST` | `?city=` or `?bbox=` / flag JSON | Active stations, city counts, flag receipt |
| `exportMyData()` | `/api/export.php` | `GET` | — | `ExportedUserData` JSON attachment |
| `deleteMyData()` | `/api/me.php` | `DELETE` | — | `{ "ok": true }` |

---

## PHP + MySQL Backend (`/backend/`)

Implemented PHP endpoints in `backend/api/` (`_bootstrap.php`, `health.php`, `areas.php`, `reports.php`, `stations.php`, `cities.php`, `station-flags.php`) work with local XAMPP or Apache/PHP + MySQL:

1. **Setup MySQL & Environment:**
   ```bash
   cp backend/.env.example backend/.env
   mysql -u root -p < backend/schema.sql
   mysql -u root -p < backend/seed.sql   # Optional sample seed (18 stations)
   ```
2. **Run Overpass Import Script (Offline / CLI Only):**
   ```bash
   pip install -r backend/import/requirements.txt
   python backend/import/import_stations.py
   # Or reuse cached snapshot without calling Overpass:
   python backend/import/import_stations.py --from-cache
   ```
   The importer queries `ISO3166-1=MA` `amenity=police`, caches the raw Overpass JSON response to `backend/import/cache/overpass_ma_latest.json`, upserts by `(osm_type, osm_id)`, preserves `last_verified`, flags missing OSM records as `is_active = 0`, and prints summary counts.
3. **Schedule Weekly Refresh (Cron):**
   ```cron
   0 3 * * 0 cd /var/www/amin && /usr/bin/python3 backend/import/import_stations.py >> /var/log/amin-import.log 2>&1
   ```
4. **Review Community Flags & Mark `last_verified`:**
   ```sql
   -- Inspect open station flags
   SELECT f.id, f.flag_type, s.name, f.city, f.note, f.approx_lat, f.approx_lng, f.created_at
   FROM station_flags f
   LEFT JOIN stations s ON s.id = f.station_id
   WHERE f.status = 'new'
   ORDER BY f.created_at DESC;

   -- After verifying a station's phone/hours, update last_verified & resolve the flag
   UPDATE stations SET phone = '+212522000000', last_verified = CURDATE() WHERE id = ?;
   UPDATE station_flags SET status = 'resolved' WHERE id = ?;
   ```
