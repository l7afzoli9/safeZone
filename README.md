# Amin — Mobile-First Community Safety PWA

**Amin** is an installable, mobile-first Progressive Web App (PWA) for community safety in Morocco, built around privacy-by-design (Morocco Law 09-08 / CNDP data minimization), calm visual ergonomics, and bilingual RTL/LTR support (`ar`, `fr`).

---

## Core Capabilities

- **Official Emergency Shortcuts:** Persistent one-tap `tel:19` (DGSN Police) and `tel:177` (Gendarmerie Royale) actions.
- **Anonymous Coarse-Zone Incident Reporting (Phase 1):** 3-step flow with incident type, approximate neighborhood/street picker (with optional client-side quantization in `src/services/geo.ts` that never stores or sends raw GPS coordinates), time range (`morning`, `afternoon`, `evening`, `night`), optional description with character counter, and hourly anti-abuse rate limiting.
- **Merged Map-First Itinéraires & Community Heat Map — *Aperçu* (Synthetic Data):** Full-bleed React-Leaflet map (`/routes`) rendering self-hosted Casablanca PMTiles (`/maps/casablanca-v1.pmtiles`) and OSM-aligned Casablanca arrondissement (`16`) & central arterial (`16`) GeoJSON overlays generated via [`tools/ExtractCasablancaMockGeoJson.java`](tools/ExtractCasablancaMockGeoJson.java) (zero runtime third-party tiles). Features a 5-step single-hue sequential teal choropleth, `@turf/turf` offline SVG schematic fallback, strict `MIN_REPORTS = 5` threshold gating, accessible alphabetical list view, route planner presets, persistent **`Données synthétiques`** map-frame banner, city preview selector (`"Aperçu : Casablanca uniquement"` for Rabat/Marrakech), and mandatory *"User-reported, unverified"* / *"Busy streets get more reports..."* notes.
- **Ephemeral Trip Sharing & Alert Confirmation:** Link-based temporary trip sharing (`/trip/new`, `/trip/active`, `/t/:token`) using the OS share sheet / copy fallback (zero saved contacts or movement history), plus a `1.2 s` press-and-hold alert flow bundling official emergency numbers `19` and `177`.
- **Bilingual RTL/LTR & Theming:** Instant switching across French (`fr`, LTR) and Modern Standard Arabic (`ar`, RTL) in the top app bar and Settings, plus `System / Light / Dark` themes persisted in `localStorage`.
- **Law 09-08 Data Controls:** Full JSON data export and immediate local data deletion in Settings (accessible from the top app bar gear icon).

> **WARNING — Do Not Share `staging` Build Publicly:**
> The `staging` build overlays **synthetic demonstration statistics** (`/public/mock/area-stats.json`, `routes.json`, `reports.json`) on **real Casablanca street and arrondissement names**. It **must not be shared publicly** while synthetic stats appear on real place names.

> **Pending Production Data & Review Tasks (Separate from Staging):**
> Rabat and Marrakech remain empty on `/routes` (`"Aperçu : Casablanca uniquement"`). Before real/production data is enabled, a local Casablanca reviewer must verify the **`Oasis`-in-`Maârif` placement** and **every Arabic and French arrondissement & street name**, extend tile/GeoJSON coverage as needed, and complete [`BACKEND_PLAN.md`](BACKEND_PLAN.md) + Law 09-08 legal sign-off for PHP + MySQL endpoints.

> **Device Verification Status:** Physical iOS hardware (`iPhone` Safari & WKWebView), physical Android hardware, and native in-app WebViews (Instagram/WhatsApp/Facebook) remain **UNVERIFIED** (`NOT TESTED`) — verified only in headless Playwright WebKit 27.2 and Chromium emulation. Run the manual test suite in [`PHYSICAL_DEVICE_CHECKLIST.md`](PHYSICAL_DEVICE_CHECKLIST.md) on real phones and see [`APP_OVERVIEW.md`](APP_OVERVIEW.md#6-device-verification--known-unverified-paths).

See [`APP_OVERVIEW.md`](APP_OVERVIEW.md) for a full architecture and screen-by-screen overview.

---

## Local Development & PWA Build

```bash
npm install
npm run dev
npm run build
npm run preview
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
| `submitReport(input)` | `/api/reports.php` | `POST` | `{ zone_id, area_type?, area_id?, incident_type, time_bucket, note, is_anonymous }` | `201 Created` with `IncidentReport` (`429` on rate limit) |
| `voteReport(id, choice)` | `/api/reports.php?action=vote` | `POST` | `{ report_id, choice }` | `{ "ok": true }` |
| `getRoutePresets()` | `/api/route-hints.php` | `GET` | — | `{ "preset_routes": RouteHintPreset[] }` |
| `exportMyData()` | `/api/export.php` | `GET` | — | `ExportedUserData` JSON attachment |
| `deleteMyData()` | `/api/me.php` | `DELETE` | — | `{ "ok": true }` |
| `startTrip()` / `getActiveTrip()` / `getTripByToken()` / `pauseTrip()` / `resumeTrip()` / `triggerTripAlert()` / `endTrip()` | `/api/trips.php` | `POST` / `GET` / `PATCH` / `DELETE` | Duration/note, bearer cookie or `?token=` | Ephemeral `ActiveTrip` (auto-purged on end/expiry; never logged historically) |

---

## Police & Gendarmerie Stations Backend (`/backend/`)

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
