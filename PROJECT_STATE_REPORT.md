# ⚠ Superseded (2026-12-08)

This snapshot was taken **before** the production-readiness revision. The current, verified state lives in:

- `docs/PRODUCTION_READINESS.md` — findings, fixes and what is still blocking
- `docs/ARCHITECTURE.md` — runtime layers, endpoints, environment variables
- `docs/RELEASE_PLAN.md` / `docs/TESTING_STRATEGY.md` — release and test procedures
- `SPEC.md` — feature set, privacy invariants, acceptance criteria

Notable changes since this snapshot: per-install identity replaces the shared `amin_7f4a` pseudonym; reports are area-level only (no exact coordinates in storage, API or heatmap); CSP and Android backup restrictions added; release signing scaffolds and a signed iOS workflow added; Playwright E2E added.

---

# Amin (`safzone`) — Project State Report

**Report Date:** 2026-12-08  
**Repository:** `Amin` (`safzone`) — Branch `main` (`HEAD` at `8146421`, with untracked `CLAUDE.md` in working tree)  
**Purpose:** Ground-truth technical snapshot verified directly from code, configuration files, and directory structure so any assistant can orient immediately without relying on outdated planning docs.

---

## 1. Stack, Configuration & Folder Structure

### Core Frontend Stack (Verified in `package.json`)
- **Framework & Build:** React `^18.3.1`, React DOM `^18.3.1`, TypeScript `^7.0.2` (`tsconfig.json`), Vite `^8.3.8`, `@vitejs/plugin-react@^6.3.0`, `vite-plugin-pwa@^2.0.0` (`vite.config.ts` with Workbox `generateSW`).
- **Routing & State:** `react-router-dom@^7.18.7` (`BrowserRouter` in `src/App.tsx`), React Context (`src/context/AppContext.tsx`, `ThemeContext.tsx`, `TourContext.tsx`, `src/i18n/index.ts`).
- **Styling & UI:** Tailwind CSS v4 (`tailwindcss@^4.3.5`, `@tailwindcss/vite@^4.3.5`, `tw-animate-css@1.4.0`, `tailwindcss-safe-area@^2.0.0`), `class-variance-authority@0.7.1`, `clsx@^2.1.1`, `tailwind-merge@3.7.0`, `lucide-react@1.73.0`, `motion@14.14.0` (`LazyMotion` + `domAnimation`), `vaul@^1.1.2` (`BottomSheet`), `sonner@^2.0.8` (lazy-loaded `AppToaster` + custom `UrgentToastFallbackBanner`), `@radix-ui/react-switch@^1.4.1` (`ConsentToggle`).
- **Self-Hosted Fonts (`src/main.tsx`):** `@fontsource-variable/space-grotesk`, `@fontsource-variable/plus-jakarta-sans`, `@fontsource-variable/jetbrains-mono`, `@fontsource/tajawal` (Arabic weights 400/500/700/800).
- **Mapping & Geospatial:** `leaflet@1.9.4`, `react-leaflet@4.2.1`, `leaflet.markercluster@1.5.3`, `pmtiles@4.5.0`, `protomaps-leaflet@5.1.0`, `@turf/turf@7.4.0` (`bbox`, `centerOfMass`), `d3-scale@4.0.3`, `d3-interpolate@3.0.2`.
- **Testing:** `vitest@^5.1.2`, `@vitest/coverage-v8@^5.1.2`, `@testing-library/react@^16.3.3`, `@testing-library/jest-dom@^8.0.0`, `jsdom@^31.0.1` (`vitest.config.ts`).

### Additional Subprojects in Repo
- **`backend/`:** Self-hosted PHP 8+ (`declare(strict_types=1)`) + MySQL 8+ REST API (`backend/api/*.php`, `backend/schema.sql`, `backend/seed.sql`) plus Python Overpass CLI importer (`backend/import/import_stations.py`).
- **`police-api/`:** Standalone Python FastAPI prototype (`police-api/main.py`, `fetch_casablanca.py`, `stations.json`) — **not connected** to the frontend or PHP backend.
- **`vitrine/`:** Standalone marketing/landing site (`amin-vitrine`, `vitrine/package.json` using React `18.3.1`, Vite `6.1.1`, Tailwind `4.0.9`, Motion `12.4.7`, `@radix-ui/react-accordion`, `lucide-react`).

### Folder Structure Overview
- `src/`:
  - `src/pages/`: `HomePage.tsx`, `OnboardingPage.tsx`, `ReportIncidentPage.tsx`, `SafetyModePage.tsx`, `HeatMapScreen.tsx`, `SettingsPage.tsx`, plus `__tests__/` (`4` test files).
  - `src/components/domain/`: `AppHeader.tsx`, `BottomNav.tsx`, `ConsentToggle.tsx`, `EmergencyButton.tsx`, `EmergencyContactsManager.tsx`, `EmergencyNumbers.tsx`, `EmptyState.tsx`, `FirstLaunchLanguageGate.tsx`, `InstallHintCard.tsx`, `LocationConsentPrompt.tsx`, `PrivacyPolicySheet.tsx`, `ReportCard.tsx`, `ReportLocationMap.tsx`, `SafetyStatusCard.tsx`, `SpotlightTour.tsx`, `ZoneBadge.tsx`, `__tests__/OnboardingTour.test.tsx`.
  - `src/components/domain/heatmap/`: `AreaLayer.tsx`, `AreaListView.tsx`, `AreaSheet.tsx`, `HeatLegend.tsx`, `IncidentIconsLayer.tsx`, `MapFilters.tsx`, `openMapTilesStyle.ts`, `PmtilesBasemapLayer.tsx`, `PoiDrawer.tsx`, `PoiMarkersLayer.tsx`, `PoiSheet.tsx`, `ThermalOverlay.tsx`, `ThresholdNotice.tsx`.
  - `src/components/domain/stations/`: `NearestStationsSheet.tsx`, `StationFlagForm.tsx`, `StationLayer.tsx`, `StationMarker.tsx`, `StationSheet.tsx`, `stationUtils.ts`.
  - `src/components/ui/`: `AppToaster.tsx`, `Badge.tsx`, `BottomSheet.tsx`, `Button.tsx`, `Card.tsx`, `ConfirmModal.tsx`, `Input.tsx`, `Skeleton.tsx`, `TheftIcon.tsx`, `Toast.tsx`.
  - `src/services/`: `api.ts`, `geo.ts`, `geocoding.ts`, `poisLoader.ts`, `stationsCache.ts`, `storage.ts`, plus `__tests__/` (`4` test files).
  - `src/lib/`: `cn.ts`, `emergency.ts`, `native.ts`, `safetyMode.ts`, plus `__tests__/` (`2` test files).
  - `src/i18n/`: `fr.json`, `en.json`, `ar.json`, `index.ts`, `__tests__/i18n.test.tsx`.
  - `src/context/`: `AppContext.tsx`, `ThemeContext.tsx`, `TourContext.tsx`.
  - `src/constants/safety.ts`, `src/styles/{global.css,tokens.css}`, `src/types/index.ts`, `src/test/setup.ts`.
- `public/`: PWA icons, `privacy.html`, `_redirects`, `data/pois.json` (`222` POIs), `maps/casablanca-v1.pmtiles` (`5.94 MB`), `mock/` (`area-stats.json`, `cities.json`, `neighborhoods.geojson`, `reports.json`, `routes.json`, `session.json`, `stations.json`, `streets.geojson`, `zones.json`).
- `scripts/` & `tools/`: `scripts/check-i18n.mjs`, `scripts/convert-pois.mjs`, `scripts/fetch-overpass.mjs`, `tools/ExtractCasablancaMockGeoJson.java`.
- `assets/`: SVG source icon/splash assets for `@capacitor/assets`.
- `docs/`: `AMIN_TECHNICAL_AUDIT.md` (older `2026-12-01` snapshot), `AMIN_REPOSITORY_PRESERVATION_REPORT.md` (older `2026-12-01` snapshot), `AMIN_EDITORIAL_REDESIGN_PLAN.md`, `STORE_LISTING_AND_PRIVACY.md`, `store-screenshots/*.png`.
- `.github/workflows/native-builds.yml`: CI for tests, i18n check, web build, Android debug APK, and unsigned iOS builds.

### Capacitor Native Setup Status
- **Initialized & Configured:** Yes — `@capacitor/core`, `@capacitor/android`, `@capacitor/ios`, `@capacitor/cli` all `^9.0.0`, with 8 official plugins installed and wired in `src/lib/native.ts` (`@capacitor/app`, `clipboard`, `filesystem`, `geolocation`, `haptics`, `share`, `splash-screen`, `status-bar`).
- **`capacitor.config.ts`:** `appId: 'ma.amin.safety'`, `appName: 'Amin'`, `webDir: 'dist'`, `server.androidScheme: 'https'`, `server.iosScheme: 'capacitor'`, `SplashScreen` (`1500 ms`, `#231A7A`), `StatusBar` (`overlaysWebView: true`, `style: 'LIGHT'`).
- **`android/`:** Fully initialized Gradle project (`com.android.tools.build:gradle:9.4.1`, `android/variables.gradle`: `minSdkVersion = 26`, `compileSdkVersion = 37`, `targetSdkVersion = 37`). `android/app/src/main/AndroidManifest.xml` declares `INTERNET`, `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION`, `CAMERA`, `VIBRATE`, `<queries>` for `tel`, `https`, `com.whatsapp`, `com.whatsapp.w4b`, and `android:allowBackup="true"`.
- **`ios/`:** Fully initialized Xcode + Swift Package Manager project (`ios/App/App.xcodeproj`, `ios/App/CapApp-SPM/Package.swift`). `ios/App/App/Info.plist` includes `NSCameraUsageDescription`, `NSLocationWhenInUseUsageDescription`, and `LSApplicationQueriesSchemes` (`tel`, `whatsapp`).
- **Last Synced:** **2026-12-03 16:53** (`android/app/src/main/assets/public/index.html` and `ios/App/App/public/index.html` share the exact SHA-256 hash `205C6FEBC3AA8E72AF34930FA0E37ABA9066A3859D68F9DFA5F421FFC48A3CF0` with `dist/index.html`, all `66` files in `dist/assets/` match both native `public/assets/` folders, and `capacitor.config.json` is synced in both `android/` and `ios/`). `src/main.tsx` unregisters web Service Workers on native Capacitor platforms.

---

## 2. Features Implemented (Working vs. Mocked / UI-Only)

> **Important Historical Change — Trip Sharing Removed:**  
> Live trip sharing (`/trip/new`, `/trip/active`, `/t/:token`, `/api/trips.php`) was **removed** in commits `04ef09b`–`7dc0114`. `src/App.tsx` contains no trip routes, and `src/services/storage.ts` (`LEGACY_KEYS`) actively deletes `amin_active_trip` on startup. Trip sharing was replaced by **Safety Mode** (`/safety`). However, `BACKEND_PLAN.md` and `PHYSICAL_DEVICE_CHECKLIST.md` still contain outdated trip-sharing references.

| Feature / Screen | Actually Working in Code | Mocked / Local-Only / UI-Only |
|---|---|---|
| **Language Gate & Onboarding** (`FirstLaunchLanguageGate.tsx`, `OnboardingPage.tsx`) | Language selection (`fr`/`en`/`ar`), RTL/LTR switching, 5-step onboarding, `location_consent` toggle, local emergency contact setup, and `PrivacyPolicySheet` trigger. | Persists solely to `localStorage` (`amin_language`, `amin_session`). `updateSession` never calls a backend. |
| **Home** (`/`, `HomePage.tsx`) | Greeting, Quick Report CTA, `SafetyStatusCard`, `EmergencyCard` (`tel:19` / `tel:177` + consent-gated nearest DGSN station badge), `InstallHintCard`, `NearestStationsSheet`, and recent reports filtered by City / My Recent Paths / My Reports. | Reports feed merges `/mock/reports.json` + `localStorage` unless `VITE_API_BASE_URL` is set at build time. `detectedCityKey` defaults to Casablanca and only updates via client-side `detectApproximateZone` if `location_consent === true`. |
| **Safety Mode** (`/safety`, `SafetyModePage.tsx`, `SafetyStatusCard.tsx`, `src/lib/safetyMode.ts`, `src/lib/emergency.ts`) | 800 ms hold-to-activate (pointer + keyboard, with haptics) preventing accidental triggers; URL `?level=yellow\|red` deep-link/reload bypass guard (`location.state.fromHold`); reactive `AppContext` contacts with `+212`/E.164 validation; consent-gated GPS (`getConsentedPositionDetailed`); per-contact `https://wa.me/...` draft links + native/browser clipboard copy; `tel:19` link; Red-mode sequential front/back `getUserMedia` capture every 90 s (up to 6 frames in React state, tracks stopped in `finally`/Green/unmount) + manual OS share (`@capacitor/share` + `@capacitor/filesystem` or `navigator.share({ files })`). | **No automated alerting or photo upload:** WhatsApp links open drafts only (user must press Send), and captured Red-mode frames stay in React memory only unless manually shared. Contacts (`amin_safety_contacts`) are device-local only. |
| **Incident Reporting** (`/report`, `ReportIncidentPage.tsx`, `ReportLocationMap.tsx`) | 3-step wizard (type, location, time window) with **no free-text note field** (`reportsPrivacy.test.ts`). Supports consent-gated neighborhood estimation (`geo.ts`), local search (16 Casablanca zones, 16 streets, stations), live online OpenStreetMap Nominatim world search & reverse geocoding (`src/services/geocoding.ts`), tap-to-pin `ReportLocationMap`, 5-day local recent places (`amin_recent_places_5d`), and GPS exact-position button. | `submitReport()` posts to `POST reports.php` *only* if `VITE_API_BASE_URL` is set; otherwise saves to `localStorage` (`amin_user_reports`) with client-side hourly rate limiting. **No UI exists for `api.voteReport()`** (confirm/dispute buttons are absent from `ReportCard.tsx`). |
| **Police Stations** (`NearestStationsSheet.tsx`, `StationLayer.tsx`, `StationSheet.tsx`, `StationFlagForm.tsx`, `stationsCache.ts`) | Consent-gated one-time GPS or manual city/neighborhood top-3 distance ranking on-device; `tel:` dial links; Google Maps directions links; clustered map layer; 7-day per-city `localStorage` offline cache; issue flag form (`wrong_info`, `closed`, `missing`). | Without `VITE_API_BASE_URL`, reads static `/mock/stations.json` (`18` sample records: `10` Casablanca, `5` Rabat, `3` Marrakech) and `/mock/cities.json`, and writes station flags only to `localStorage` (`amin_station_flags_mock`). `police-api/stations.json` (`43` stations) is unused. |
| **Heat Map & Routes** (`/routes`, `HeatMapScreen.tsx`, `AreaLayer.tsx`, `PmtilesBasemapLayer.tsx`, `ThermalOverlay.tsx`, `IncidentIconsLayer.tsx`) | Online Esri Light/Dark Gray Canvas tiles with automatic fallback to self-hosted `/maps/casablanca-v1.pmtiles` (`5.94 MB`) + `@turf/turf` SVG offline fallback; `MIN_REPORTS = 5` threshold suppression; 5-step choropleth + thermal canvas glow; time/window filters; alphabetical `AreaListView`; `AreaSheet` breakdowns; `IncidentIconsLayer` (zoom >= 11, unclustered >= 15); toggleable `PoiMarkersLayer` (`public/data/pois.json`, `222` POIs); Nominatim world search; city switcher; corridor route planner (`RoutePlanner` Vaul sheet + Google Maps walking link). | Geometries (`16` Casablanca arrondissements in `neighborhoods.geojson`, `16` arterials in `streets.geojson`, `16` `zones.json`, `3` `routes.json` presets) are **always** loaded from `/mock/*`. `area-stats.json` is synthetic demo data unless `VITE_API_BASE_URL` is set. Rabat, Marrakech, and World have no choropleth polygons or stats. Street-level choropleth mode is locked off (`HeatMapScreen.tsx:143` fixes `areaType` to `'neighborhood'`). |
| **Settings & Data Rights** (`/settings`, `SettingsPage.tsx`) | Language (`FR`/`EN`/`AR`) & Theme (`System`/`Light`/`Dark`) switching; `EmergencyContactsManager`; `location_consent` toggle; `PrivacyPolicySheet`; Replay Tour & Replay Onboarding; full local JSON export (`api.exportMyData()`); one-tap local data wipe (`api.deleteMyData()` -> `storage.clearAllUserData()`). | **`notifZones` (`Area updates`) toggle is UI + `localStorage`-only** — there are no push notifications or weekly summaries. Export and Delete are local-only (`export.php` and `me.php` are not implemented). |

---

## 3. Backend Status (`BACKEND_PLAN.md` vs. `backend/` & `police-api/`)

`BACKEND_PLAN.md` is **out of date**: it still lists `areas.php` and `reports.php` under "Planned Endpoints" and includes trip-sharing (`/api/trips.php`), even though `backend/api/areas.php`, `backend/api/reports.php`, and `backend/api/health.php` have since been written.

### Implemented in `backend/`
- **MySQL Schema (`backend/schema.sql`, `backend/seed.sql`):** Defines database `amin_safety` with 4 `InnoDB` tables: `stations`, `station_flags`, `reports`, and `report_votes`. `seed.sql` inserts `18` sample stations across Casablanca, Rabat, and Marrakech.
- **PHP Endpoints (`backend/api/`):**
  - `_bootstrap.php`: `.env` loader (`backend/.env`), strict `ALLOWED_ORIGIN` CORS, PDO MySQL connection, `getAnonymousActorHash()` (SHA-256 of `FLAG_RATE_LIMIT_SALT` + `X-Amin-Client` header or `REMOTE_ADDR`), and `/tmp/amin_rl_*.cnt` hourly write rate limiter using `flock(LOCK_EX)`.
  - `health.php` (`GET`): DB connectivity check (`SELECT 1`).
  - `stations.php` (`GET`): Queries `stations` by `?city=` or `?bbox=` (max `0.5°` span, `LIMIT 200`).
  - `cities.php` (`GET`): Returns active station counts grouped by city.
  - `station-flags.php` (`POST`): Rate-limited (`10/hr` default), accepts `wrong_info`/`closed`/`missing`, strips HTML tags from `note`, rounds `approx_lat`/`approx_lng` to 2 decimals.
  - `areas.php` (`GET`): Queries `reports` by `type` (`neighborhood`|`street`) and `window` (`7d`|`30d`|`90d`), computes `distinct_reporters` via `reporter_hash`, and suppresses counts (`0`) when `< 5`. *(Gap: ignores `format=geojson` and `time_bucket` query params, omits `below_threshold` boolean, and still returns `last_report_at` even on below-threshold buckets.)*
  - `reports.php` (`GET`, `POST`, `POST ?action=vote`): Lists up to 200 active unexpired reports with `user_vote`, creates new reports (rate-limited `5/hr`, 14-day expiry), and toggles confirm/dispute votes in `report_votes`. *(Gap: accepts and stores `exact_lat`, `exact_lng`, and `exact_location_label`, contradicting `BACKEND_PLAN.md`.)*
- **Importer (`backend/import/import_stations.py`):** Offline Python CLI querying Overpass for `ISO3166-1=MA` `amenity=police`, caching to `backend/import/cache/overpass_ma_latest.json`, upserting into MySQL `stations`, and deactivating missing OSM records.
- **Current App Wiring:** `.env.development.local` sets `VITE_API_BASE_URL=http://localhost/amin-backend/api` (XAMPP dev only). **`VITE_API_BASE_URL` is NOT set in the production `dist/` build**, so production web and Capacitor builds fall back entirely to `/mock/*.json` + `localStorage`.

### Planned in `BACKEND_PLAN.md` but NOT Built
- **Missing Endpoints:** `/api/me.php` (`GET`/`PATCH`/`DELETE`), `/api/export.php` (`GET`), `/api/zones.php` (`GET`), `/api/route-hints.php` (`GET`), and `/api/trips.php` (obsolete).
- **Missing MySQL Tables:** `sessions`, `areas`, `route_presets`, `active_trips` (obsolete).
- **GeoJSON & Route Presets:** Never served from backend (`api.ts` always fetches `/mock/neighborhoods.geojson`, `/mock/streets.geojson`, `/mock/zones.json`, `/mock/routes.json`).
- **PHP Runtime Verification:** Cannot be verified from static repo inspection whether XAMPP/MySQL has been provisioned or tested against live PHP runtime here.

### `police-api/` Prototype Status
- Contains `main.py` (FastAPI `v1.1.0`), `fetch_casablanca.py`, `stations.json` (`43` Casablanca stations), `requirements.txt`, and local `.venv/`.
- Exposes read-only endpoints `/`, `/map`, `/health`, `/stations`, `/stations.geojson`, `/stations/nearby`, `/stations/{station_id}` backed by `stations.json`.
- **Disconnected:** Not referenced by `src/`, `backend/`, or build scripts; `main.py` uses `allow_origins=["*"]` and unconsented `navigator.geolocation.getCurrentPosition` in its inline HTML explorer.

---

## 4. Data & Storage

### Current Storage Locations
1. **`localStorage` (`src/services/storage.ts`, `src/services/stationsCache.ts`):**
   - `amin_language`, `amin_language_chosen`, `amin_theme`, `amin_session`
   - `amin_user_reports`, `amin_report_votes`
   - `amin_install_eligible`, `amin_install_dismissed`
   - `amin_recent_paths`, `amin_recent_places_5d` (auto-pruned >5 days on read/write)
   - `amin_safety_contacts` (plaintext JSON names & E.164 phone numbers)
   - `amin_poi_layers`, `app_onboarding_completed`
   - `amin_stations_city_<city>` (7-day TTL), `amin_station_flags_mock` (up to 50 flags)
   - Legacy keys purged on boot: `amin_contacts`, `amin_contacts_initialized`, `amin_active_trip`.
2. **Static Bundled Files (`public/` -> `dist/`):** `/mock/*`, `/data/pois.json` (`222` Casablanca POIs), `/maps/casablanca-v1.pmtiles` (`5.94 MB`).
3. **Cache Storage / Service Worker (`vite.config.ts`, `src/main.tsx`):** Workbox precache (`globPatterns` including `json`/`geojson`) + `pmtiles-cache` (`CacheFirst` + `RangeRequestsPlugin`). Disabled on native Capacitor builds (`isNativePlatform()`).
4. **In-Memory Only:** Red-mode captured JPEG `dataUrl`s (max 6 frames in `SafetyModePage` state) and Nominatim search/reverse caches (`src/services/geocoding.ts`).

### What Breaks or Fails to Sync for Multiple Installed App Users
1. **Zero cross-user sync in current build:** Because `VITE_API_BASE_URL` is unset in production builds, every user's reports, votes, and station flags stay on their own device; the heatmap shows only `/mock/area-stats.json` plus the single user's own local reports.
2. **Pseudonym collision if PHP backend is enabled:** `public/mock/session.json` and `AppContext.tsx:32` hardcode `pseudonym: 'amin_7f4a'` for every new user. `api.ts:78-79` sends `X-Amin-Client: session.pseudonym`, so `backend/api/_bootstrap.php:90-96` hashes the exact same string for every user—breaking `distinct_reporters >= 5` in `areas.php` and causing users to overwrite one another's `report_votes` in MySQL.
3. **Partial backend wiring:** `getSession`, `updateSession`, `getZones`, `getNeighborhoodsGeoJson`, `getStreetsGeoJson`, `getRoutePresets`, `exportMyData`, and `deleteMyData` have no backend paths. Thus `HomePage` zone counters come from static `/mock/zones.json`, and `Settings` **"Delete my data"** only wipes `localStorage`—leaving submitted reports in MySQL.
4. **Static reference data:** Zones, neighborhoods, streets, and route presets cannot be updated without shipping a new app/PWA release, and Rabat/Marrakech have no heatmap polygons or stats.
5. **WebView/browser storage isolation:** Data in `localStorage` is isolated between system browser, WhatsApp/Instagram in-app browsers, installed PWA, and Capacitor native WebView.

---

## 5. Known Issues, TODOs & Unfinished Work

*(No `TODO`/`FIXME` code comments were found in `src/`, `backend/`, or `police-api/`. The items below come from code inspection, `BACKEND_PLAN.md`, `PHYSICAL_DEVICE_CHECKLIST.md`, and `README.md`.)*

### Explicitly NOT Done
1. **Physical-Device QA (`PHYSICAL_DEVICE_CHECKLIST.md`):** Every hardware cell across Android Chrome, iOS Safari, WhatsApp WebView, and Instagram WebView is marked `NOT TESTED`. Also, the checklist itself is outdated (still tests removed `/trip/new`, `/trip/active`, `/t/<token>` flows and `1.2 s` hold instead of current `0.8 s` Safety Mode).
2. **Production Backend Completion & Hardening:**
   - `/api/me.php`, `/api/export.php`, `/api/zones.php`, `/api/route-hints.php`, and `sessions`/`areas`/`route_presets` tables are not built.
   - Production `VITE_API_BASE_URL` is not configured.
   - `amin_7f4a` hardcoded pseudonym must be replaced by server-issued `HttpOnly` session cookies or per-install random tokens.
   - `backend/api/areas.php` leaks `last_report_at` on below-threshold buckets (`line 86`).
   - `backend/api/_bootstrap.php` `/tmp` rate limiter is single-host only, has no `.cnt` cleanup cron configured, relies on `REMOTE_ADDR` (vulnerable to carrier CGNAT collisions or proxy misattribution), and falls back to `'amin-default-salt'` if `FLAG_RATE_LIMIT_SALT` is missing (`BACKEND_PLAN.md` §3).
   - Scheduled cron jobs for `import_stations.py` and 14-day report/flag purges are not deployed.
3. **Geospatial & Content Verification (`README.md:20`):**
   - Local Casablanca verification of `Oasis`-in-`Maârif` placement and all AR/FR street & arrondissement names is pending.
   - Rabat & Marrakech have no neighborhood/street GeoJSON, PMTiles, POIs, or area stats.
   - GeoJSON/list/report labels in `AreaLayer.tsx`, `HeatMapScreen.tsx`, and `ReportIncidentPage.tsx` only switch between `ar` and `fr` (English UI displays French street/neighborhood names).
4. **Incomplete UI Features:**
   - Report confirm/dispute voting (`api.voteReport`) has no UI controls.
   - `notifZones` (`Area updates`) toggle in `SettingsPage.tsx` has no push/notification backend.
   - Street-level choropleth toggle was removed from `HeatMapScreen.tsx` (`areaType` locked to `'neighborhood'`), leaving `streets.geojson` used only for search/preselected report banners.
5. **Tooling & CI Gaps:**
   - ESLint (`eslint` package + config + `lint` script), Playwright E2E (`@playwright/test` + specs), and Lighthouse CI (`@lhci/cli` config) are not set up despite partial `devDependencies`.
   - Note that `npm run build` compiles `tsconfig` with `src/` and `vite.config.ts`; test coverage (`vitest.config.ts`) only tracks a subset of `src/` files.
6. **Release Signing & Hosting:** Android release signing, iOS distribution signing, and Moroccan production hosting + Law 09-08 CNDP sign-off are not done.

---

## 6. Build & Deployment Readiness

- **App Identity & Versioning:**
  - `package.json`: `"name": "amin-pwa"`, `"version": "1.0.0"`
  - `capacitor.config.ts`: `appId: 'ma.amin.safety'`, `appName: 'Amin'`
  - `android/app/build.gradle`: `namespace = "ma.amin.safety"`, `applicationId "ma.amin.safety"`, `versionCode 1`, `versionName "1.0"`
  - `ios/App/App.xcodeproj/project.pbxproj`: `PRODUCT_BUNDLE_IDENTIFIER = ma.amin.safety`, `MARKETING_VERSION = 1.0`, `CURRENT_PROJECT_VERSION = 1`
- **Automated Checks Verified Today (`2026-12-08`):**
  - `npm test` (`vitest run`): **Passed** (`12` test files, `50/50` tests passed; jsdom emits non-fatal stderr notices for `HTMLMediaElement.play()` and `HTMLCanvasElement.getContext()`).
  - `npm run check:i18n`: **Passed** (`374` matching keys, array lengths, and placeholders across `fr`, `en`, `ar`).
  - `npm run build`: Not re-run in this audit session, though `dist/` exists from `2026-12-03 16:53`.
- **Web Build & Hosting Configs:**
  - `netlify.toml` and `vercel.json` both build `npm run build` -> `dist/` with SPA fallback rewrites, security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), and `Cache-Control: max-age=0, must-revalidate` for `/sw.js` and `/manifest.webmanifest`. *(Whether Netlify/Vercel deployments are currently live and up to date with `HEAD` cannot be verified from repo files alone.)*
- **Android Build & Signing Status:**
  - Only a **debug** APK has been built: `android/app/build/outputs/apk/debug/app-debug.apk` (`22,407,696` bytes, `2026-12-02`).
  - **Signed Android release:** **Never generated.** No `.aab` or release `.apk` exists, `android/app/build.gradle` `buildTypes.release` has `minifyEnabled true` with **no `signingConfig`**, and **no keystore** (`.jks`, `.keystore`, `.p12`) exists anywhere in the repo.
  - `android/app/google-services.json` is absent (push notifications disabled).
- **iOS Build & Signing Status:**
  - `.github/workflows/native-builds.yml` builds unsigned `Release-iphoneos` and `Debug-iphonesimulator` `App.app` artifacts on `macos-latest` (`CODE_SIGNING_ALLOWED=NO`). No signing certificates or `.mobileprovision` files exist in the repo.

---

## 7. Privacy & Legal Status (Law 09-08 / CNDP)

### Existing Privacy Documentation
- **Public Privacy Policy:** `public/privacy.html` (bundled to `dist/privacy.html`, effective date `2026-12-02`, bundle ID `ma.amin.safety`, contact `privacy@amin.ma`, EN + FR, references Morocco Law 09-08 / CNDP).
- **In-App Policy Sheet:** `src/components/domain/PrivacyPolicySheet.tsx` (4 trilingual summary sections referencing Law 09-08).
- **Store Compliance Guide:** `docs/STORE_LISTING_AND_PRIVACY.md` (Google Play Data Safety & Apple Privacy Nutrition Labels draft).
- **Legal Review Checklist:** `BACKEND_PLAN.md` §4–5 (7 open Law 09-08 / CNDP compliance questions for counsel — **no legal sign-off recorded**).

### Verified Privacy & Compliance Gaps in Code
1. **Free-Text Fields:**
   - `/report` incident reporting has **no free-text `note` field** (`ReportIncidentPage.tsx`, `storage.ts` strips legacy `note`/`note_key`, verified by `reportsPrivacy.test.ts`).
   - **Remaining free-text / label exposure:** `StationFlagForm.tsx:149-157` includes an unmoderated 280-char `<textarea>` (`note`) sent to `POST /api/station-flags.php`, and `ReportIncidentPage.tsx:443` sends `exact_location_label` (up to 180 chars) to `POST /api/reports.php` (PHP applies `strip_tags()` only).
2. **Exact GPS Persistence & Map Exposure:**
   - Despite onboarding/policy emphasis on neighborhood quantization, `ReportIncidentPage.tsx` stores `exact_lat`/`exact_lng` when the user picks a street, station, Nominatim search result, map click, outside-Casablanca location, or taps `Exact position (GPS)`.
   - `backend/api/reports.php` accepts, stores, and returns `exact_lat`/`exact_lng` in MySQL (contradicting `BACKEND_PLAN.md` §2.B), and `IncidentIconsLayer.tsx` renders individual icons at `exact_lat`/`exact_lng` at zoom >= 11 (unclustered at zoom >= 15).
3. **Location Consent & Mount-Time Lookups:**
   - All frontend geolocation calls now route through `src/services/geo.ts` (`getConsentedCurrentPosition` / `getConsentedPositionDetailed`), which blocks OS prompts unless `session.location_consent === true`.
   - **Caveat:** Once `location_consent` is enabled (even via Settings label *"Neighborhood estimation when reporting"*), `HomePage.tsx:68-79`, `EmergencyButton.tsx:69-107`, and `HeatMapScreen.tsx:471-488` automatically read GPS on mount without prompting again. *(Note: unused `police-api/main.py:223` calls `navigator.geolocation.getCurrentPosition` directly without consent.)*
4. **Undisclosed Third-Party Network Transfers:**
   - `PmtilesBasemapLayer.tsx:196-203` loads online map tiles from `https://server.arcgisonline.com/ArcGIS/...` whenever online (sending user IP + map tile requests to Esri).
   - `src/services/geocoding.ts:81,130` sends search text and exact `lat`/`lon` coordinates to `https://nominatim.openstreetmap.org/search` and `/reverse` when online.
   - Neither Esri ArcGIS nor OpenStreetMap Nominatim is disclosed in `public/privacy.html` or `PrivacyPolicySheet.tsx`.
5. **Statutory Article 5 & Infrastructure Gaps:**
   - `public/privacy.html` and `PrivacyPolicySheet.tsx` omit the data controller's legal entity name, Moroccan physical address, CNDP declaration/authorization number, and WhatsApp/Google Maps transfer disclosures (`privacy@amin.ma` is unverified).
   - `android/app/src/main/AndroidManifest.xml:4` sets `android:allowBackup="true"` (allows OS cloud backup of local WebView data/contacts).
   - `index.html`, `netlify.toml`, and `vercel.json` define **no Content Security Policy (CSP)** headers/meta.
   - `backend/api/areas.php:86` exposes `last_report_at` on below-threshold buckets.

---

## 8. Dependencies Worth Flagging (`package.json`)

### Production `dependencies` Unused Directly in `src/`
- **`@fontsource/inter` (`^5.3.0`):** Not imported anywhere (`src/main.tsx` uses Space Grotesk, Plus Jakarta Sans, JetBrains Mono, and Tajawal). Safe to remove.
- **`@radix-ui/react-checkbox` (`^1.4.1`):** Never imported in `src/`. Safe to remove.
- **`@radix-ui/react-tabs` (`^1.2.1`):** Never imported in `src/`. Safe to remove.
- **`@radix-ui/react-visually-hidden` (`^1.2.13`):** Never imported in `src/`. Safe to remove.
- **`@radix-ui/react-dialog` (`^1.3.1`):** Never imported directly in `src/` (`BottomSheet.tsx` uses `vaul`, which manages its own dependency). Top-level entry can be removed.

### `devDependencies` Unused, Unconfigured, or Missing Peer/CLI Setup
- **`@axe-core/playwright` (`4.14.0`):** Unused; `@playwright/test` / `playwright` is not installed and no E2E tests exist.
- **`@lhci/cli` (`0.16.1`):** Unused; no Lighthouse CI config or npm script exists.
- **`eslint-plugin-jsx-a11y` (`6.10.2`):** Unused; `eslint` itself is not installed and no ESLint config or `lint` script exists.
- **`@testing-library/user-event` (`^14.6.13`):** Not imported in any of the 12 test files (`fireEvent` from `@testing-library/react` is used instead).
- **`culori` (`4.0.2`):** Unused across `src/`, `scripts/`, and tests (`scripts/contrast_check.ts` no longer exists).
- **`@vite-pwa/assets-generator` (`2.0.0`):** CLI tool not wired into any `package.json` script.

### Other Notable Version / Footprint Items
- **`@turf/turf` (`7.4.0`):** Full Turf meta-package in runtime `dependencies` (only `bbox` and `centerOfMass` are imported in `src/`).
- **`vitrine/package.json`:** Separate dependency tree pinned to older major versions (`vite@^6.1.1`, `motion@^12.4.7`, `typescript@^5.7.3`) compared to root (`vite@^8.3.8`, `motion@14.14.0`, `typescript@^7.0.2`).
- **Pre-release / bleeding-edge tooling:** Root `package.json` uses `typescript@^7.0.2`, `vite@^8.3.8`, `vitest@^5.1.2`, `@capacitor/*@^9.0.0`, and `android/variables.gradle` targets `compileSdkVersion = 37` / `targetSdkVersion = 37`.
