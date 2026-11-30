# Amin — Mobile-First Community Safety PWA

**Amin** is an installable, mobile-first Progressive Web App (PWA) for community safety in Morocco, built with React, TypeScript, Vite, Tailwind CSS, and Leaflet. It is designed around calm, accessible UX, strict data minimization (aligned with Moroccan Law 09-08), and bilingual RTL/LTR support.

---

## 1. Core Features & Screens

| Route | Screen | Purpose |
| :--- | :--- | :--- |
| `/onboarding` | **Onboarding & Consent** | 3-slide privacy-first introduction plus a local location-estimation consent toggle (`amin_onboarding_done`). |
| `/` | **Home (`Accueil`)** | Primary **Signaler un incident** hero CTA, official emergency shortcuts (**19** Police DGSN / **177** Gendarmerie Royale), quick link to the map (`/routes`), and recent community reports by neighborhood. |
| `/report` | **Anonymous Incident Reporting** | 3-step flow: (1) incident type (`theft`, `harassment`, `suspicious_activity`, `other`), (2) approximate neighborhood selection (manual search or on-device coarse estimation—never exact GPS coordinates), and (3) approximate time bucket + optional note. |
| `/routes` | **Itinéraires & Heat Map (`Aperçu` — Synthetic Data)** | Map-first interactive Leaflet view with a persistent **`Données synthétiques`** (`بيانات تجريبية`) banner inside the map frame and Route Presets card, rendering `16` OSM `admin_level=10` Casablanca arrondissements and `16` central arterials over self-hosted Casablanca vector tiles (`/maps/casablanca-v1.pmtiles`, OpenMapTiles schema, `pmtiles` + `protomaps-leaflet`, zero runtime third-party tiles). Includes a 5-step single-hue sequential teal choropleth (`MIN_REPORTS = 5`), Casablanca/Rabat/Marrakech city selector (showing **`Aperçu : Casablanca uniquement`** for Rabat & Marrakech), time-of-day & recency filters, street/neighborhood toggle, list view, route presets (`Sidi Belyout → Maârif`, `Maârif → Hay Hassani`, `Mers Sultan → Roches Noires`), `© OpenMapTiles © OpenStreetMap contributors` attribution, and a 3-snap-point Vaul detail drawer. |
| `/trip/new`, `/trip/active`, `/t/:token` | **Ephemeral Trip Sharing & Alert** | Creates a temporary shared link without storing personal contacts (`StartTripPage`), exposes share/copy fallbacks and a `1.2 s` press-and-hold alert confirmation bundling `19` / `177` (`ActiveTripPage`), and renders live status for an active link (`TripStatusPage`). Currently backed by local storage in static preview mode. |
| `/settings` | **Settings & Privacy** | Accessible via the header gear icon or `Plus` menu. Supports language switching (`FR` / `ع`), theme (`Système` / `Clair` / `Sombre`), zone-update notifications, on-device location estimation toggle, Privacy Policy sheet (Law 09-08), Replay Onboarding, JSON data export (`exportMyData()`), and one-tap local data deletion. |

*(Legacy `/zones` and `/map` routes redirect to `/routes`.)*

---

## 2. Privacy & Safety Architecture

- **Preview status & staging distribution restriction:** Because `/routes` overlays **synthetic** statistics (`public/mock/area-stats.json`, `routes.json`, `reports.json`) on **real Casablanca street and arrondissement names** (`neighborhoods.geojson`, `streets.geojson`, `zones.json`), the map frame itself displays a persistent **`Données synthétiques`** (`بيانات تجريبية`) banner alongside the Route Presets notice and Heat Legend. **The `staging` build must NOT be shared publicly while synthetic stats appear on real street and district names.**
- **No exact coordinates stored or rendered:** Incident reports attach only to an approximate neighborhood/street and time bucket; `station_flags` rounds `approx_lat`/`approx_lng` to `2` decimals only for `missing` station flags.
- **No individual tracking or persistent movement history:** No user markers, no historical trip log, and no personal contact lists. Active shared trips (`amin_active_trip`) live only for their configured countdown and are deleted immediately on arrival (`endTrip()`) or expiration.
- **Threshold gating (`MIN_REPORTS = 5`):** Areas or street segments with fewer than `5` independent reports are rendered in neutral dashed gray with *"Not enough reports yet"* and suppress all counts. Synthetic top counts are assigned away from famous central corridors (`Maârif`, `Anfa`, `Sidi Belyout`, `Boulevard Mohamed Zerktouni`, `Avenue des Forces Armées Royales` stay either at #5 or below threshold).
- **Non-alarmist labeling:** Every map view displays *"User-reported, unverified"* and *"Busy streets get more reports because more people use them."*
- **No single safe/unsafe score:** Never displays danger grades or neighborhood rankings.
- **Legacy cleanup & stale zone migration:** `cleanupLegacyData()` and `migrateStaleZoneData()` in `src/services/storage.ts` run on app boot and remove deprecated keys (`amin_contacts`, `amin_contacts_initialized`) as well as any `localStorage` reports (`amin_user_reports`), trips (`amin_active_trip`), or selection keys referencing removed/changed zone or street IDs (`z_cas_gauthier`, `z_cas_racine`, `z_cas_bourgogne`, `z_cas_oasis`, `z_rab_*`, legacy `st_cas_*`).
- **Disappearing Zone Names & Reviewer Sign-Off (Option 1):**
  - Moving from synthetic rectangles to Casablanca's `16` official OSM `admin_level=10` arrondissements retired the standalone mock zone entries **`Gauthier`** (now under `Sidi Belyout`), **`Racine`** and **`Bourgogne`** (now under `Anfa`), and **`Oasis`** (now under `Maârif`), as well as Rabat zones (`Agdal`, `Hassan`, `Hay Riad`) from `zones.json` and `i18n` (`rep_904` remapped to `z_cas_roches_noires`; police station lookup keeps Casablanca, Rabat, and Marrakech).
  - **Local review required before live/real data:** Both the **`Oasis`-in-`Maârif` administrative placement** and **every French and Arabic arrondissement and street name** extracted from OSM must be verified by a local reviewer before real report data is introduced.

---

## 3. Internationalization (i18n) & Theming

- **Languages:** French (`fr`, `dir="ltr"`) and Modern Standard Arabic (`ar`, `dir="rtl"`), stored in `src/i18n/fr.json` and `src/i18n/ar.json` (`211` synchronized keys, zero hardcoded UI strings).
- **Fonts:** Google Fonts **Tajawal** (Arabic) and **Inter** (French/Latin).
- **Themes:** Light, Dark, and System via `ThemeContext` and CSS custom properties.

---

## 4. Tech Stack & Data Layer

- **Frontend:** React 18, TypeScript, Vite (`vite-plugin-pwa`), Tailwind CSS v4, Motion (`motion/react` `LazyMotion`), Vaul (bottom sheets), Sonner (toasts), Lucide React (`1.75` stroke icons).
- **Mapping & Choropleth:** `leaflet`, `react-leaflet`, `leaflet.markercluster`, `@turf/turf` (`bbox`, `centerOfMass`), `d3-scale`, `pmtiles@4.5.0`, and `protomaps-leaflet@5.1.0` (lazy-loaded on `/routes` only, rendering self-hosted `public/maps/casablanca-v1.pmtiles` with custom light/dark OpenMapTiles rules and Workbox `CacheFirst` + `RangeRequestsPlugin` offline caching skipped under `navigator.connection.saveData`), plus `@turf/turf` SVG offline fallback and OSM-aligned Casablanca overlay GeoJSONs extracted via `tools/ExtractCasablancaMockGeoJson.java` (zero third-party runtime tile servers; `tools/` is not shipped in `dist/`). **Known limitation:** `transportation_name` street-line labels do not appear on short/curved urban segments at `z11–z14` due to `LineLabelSymbolizer` minimum straight-segment length rules; a point/midpoint fallback or segment-merge fix is proposed in [`ROUTES_MAP_PROPOSAL.md`](ROUTES_MAP_PROPOSAL.md) (not yet implemented).
- **Data Layer (`src/services/api.ts`):** All reads/writes go through `src/services/api.ts`, currently backed by static mock files in `public/mock/` (`neighborhoods.geojson`, `streets.geojson`, `area-stats.json`, `reports.json`, `routes.json`, `session.json`, `zones.json`, `stations.json`, `cities.json`) and `localStorage`, structured for a clean swap to a PHP + MySQL REST API (production backend work tracked separately).

---

## 5. Running Locally

```bash
npm install
npm run dev      # Start local dev server
npm run build    # Type-check (tsc -b) + production PWA build
npm run preview  # Preview production build locally
```

---

## 6. Device Verification & Known Unverified Paths

- **iOS WebKit Engine (Playwright WebKit 27.2, `iPhone 13` profile):** Verified press-and-hold alert confirmation (`1350 ms` hold triggers, short tap and `650 ms` cancel do not trigger) and copy/share logic in the WebKit engine (`navigator.share` unavailable on Windows headless WebKit falls back to `Copier le lien`, plus simulated `AbortError` / `NotAllowedError` -> `execCommand('copy')` -> selectable read-only input).
- **iOS Hardware (`iPhone` Safari & WKWebView):** **UNVERIFIED** — physical iOS device tests were not run (`UIActivityViewController` OS share sheet, iOS Safari runtime activation timing, and capacitive touch handling remain unverified on real iPhone hardware).
- **Android Hardware:** **UNVERIFIED** — physical Android device tests were not run (Android Chrome / Samsung Internet share sheet and hardware touch behavior were emulated in Chromium only).
- **Native WebViews (In-App Browsers — Instagram, WhatsApp, Facebook, TikTok):** **UNVERIFIED** — native mobile app WebViews were not run on device (share/clipboard denial and `execCommand` / manual selectable fallback were verified only via Chromium/WebKit API stubs).

See [`PHYSICAL_DEVICE_CHECKLIST.md`](PHYSICAL_DEVICE_CHECKLIST.md) for the real-device QA checklist (`PASS` / `FAIL` / `NOT TESTED`) required before merging `staging` to `main`.
