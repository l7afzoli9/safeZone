# Amin — Mobile-First Community Safety PWA

**Amin** is an installable, mobile-first Progressive Web App (PWA) for community safety in Morocco, built with React, TypeScript, Vite, Tailwind CSS, and Leaflet. It is designed around calm, accessible UX, strict data minimization (aligned with Moroccan Law 09-08), and trilingual RTL/LTR support (`fr`, `en`, `ar`).

---

## 1. Core Features & Screens

| Route | Screen | Purpose |
| :--- | :--- | :--- |
| `/onboarding` | **Onboarding & Consent** | 3-slide privacy-first introduction, local location-estimation consent toggle, and optional local-only WhatsApp emergency contacts setup (`onboarding_completed`). |
| `/` | **Home (`Accueil`)** | Primary **Report an incident** hero CTA, interactive `SafetyStatusCard` (Green / Yellow / Red), official emergency shortcuts (**19** Police DGSN / **177** Gendarmerie Royale) with consent-gated nearest station badge & sheet, quick link to the map (`/routes`), and recent community reports filtered by city or recent paths. |
| `/report` | **Anonymous Incident Reporting** | 3-step flow without free-text notes: (1) incident type (`theft`, `harassment`, `suspicious_activity`, `other`), (2) approximate neighborhood/street search, 5-day local place shortcuts, consent-gated estimation, or interactive map preview (`ReportLocationMap`), and (3) approximate time window (`morning`, `afternoon`, `evening`, `night`). |
| `/safety` | **Safety Mode & Contacts** | 800 ms hold-guarded Yellow (WhatsApp draft alerts with consent-gated GPS & copy fallback) and Red (`tel:19` link, WhatsApp drafts, and local-only periodic front/back camera captures with Web Share), plus `EmergencyContactsManager` with `+212`/E.164 validation. |
| `/routes` | **Itinéraires & Heat Map (`Preview` — Synthetic Data)** | Map-first interactive Leaflet view rendering `16` OSM `admin_level=10` Casablanca arrondissements and `16` central arterials over self-hosted Casablanca vector tiles (`/maps/casablanca-v1.pmtiles`, OpenMapTiles schema, `pmtiles` + `protomaps-leaflet`, zero runtime third-party tiles). Includes sequential teal choropleth + thermal density glow (`MIN_REPORTS = 5`), toggleable Police Stations (`StationLayer`), Nearby Places (`PoiMarkersLayer`, `public/data/pois.json`), Incident Icons (`IncidentIconsLayer` at zoom >= 15), Map/List view switch (`AreaListView`), Casablanca/Rabat/Marrakech city selector, time-of-day & recency filters, route presets, `© OpenMapTiles © OpenStreetMap contributors` attribution, and Vaul detail sheets. |
| `/settings` | **Settings & Privacy** | Accessible via the header gear icon or `More` menu. Supports language switching (`FR` / `EN` / `ع`), theme (`System` / `Light` / `Dark`), emergency contacts, zone-update notifications, on-device location consent toggle, Privacy Policy sheet (Law 09-08), Replay Onboarding, full JSON data export (`exportMyData()`), and one-tap local data deletion (`clearAllUserData()`). |

*(Legacy `/zones` and `/map` routes redirect to `/routes`.)*

---

## 2. Privacy & Safety Architecture

- **Preview status:** `/routes` overlays **synthetic** statistics (`public/mock/area-stats.json`, `routes.json`, `reports.json`) on **real Casablanca street and arrondissement names** (`neighborhoods.geojson`, `streets.geojson`, `zones.json`) and displays a **`Synthetic data`** banner inside the map frame.
- **Consent-gated geolocation & data minimization:** All location lookups go through `getConsentedCurrentPosition()` / `getConsentedPositionDetailed()` (`src/services/geo.ts`), which never call `navigator.geolocation` unless `session.location_consent` is `true`. Exact report map pins are strictly optional and user-selected; free-text incident notes are omitted (`reportsPrivacy.test.ts`).
- **Local-only contacts & 5-day place pruning:** Emergency contacts (`amin_safety_contacts`) and 5-day local place shortcuts (`amin_recent_places_5d`, auto-pruned on read/write) remain strictly in device `localStorage`. `deleteMyData()` / `clearAllUserData()` wipes all `amin_*` user keys including station caches, station flags, and POI layer preferences.
- **Threshold gating (`MIN_REPORTS = 5`):** Areas or street segments with fewer than `5` independent reports are rendered in neutral dashed gray with *"Not enough reports yet"* and suppress all counts.
- **Non-alarmist labeling & no neighborhood danger grades:** Displays *"Busy streets receive more reports simply because more people pass through them"* and never computes danger grades or neighborhood rankings.
- **Legacy cleanup & stale zone migration:** `cleanupLegacyData()` and `migrateStaleZoneData()` in `src/services/storage.ts` remove deprecated keys (`amin_contacts`, `amin_contacts_initialized`, `amin_active_trip`) and obsolete zone/street IDs on boot.

---

## 3. Internationalization (i18n) & Theming

- **Languages:** French (`fr`, `dir="ltr"`), English (`en`, `dir="ltr"`), and Modern Standard Arabic (`ar`, `dir="rtl"`), stored in `src/i18n/fr.json`, `src/i18n/en.json`, and `src/i18n/ar.json`, verified for key, array, and placeholder parity by `npm run check:i18n`.
- **Fonts:** Self-hosted Fontsource **Tajawal** (Arabic) and **Inter** (French/English).
- **Themes:** Light, Dark, and System via `ThemeContext` and CSS custom properties (`src/styles/tokens.css`).

---

## 4. Tech Stack & Data Layer

- **Frontend:** React 18, TypeScript, Vite (`vite-plugin-pwa`), Tailwind CSS v4, Motion (`motion/react` `LazyMotion`), Vaul (bottom sheets), Sonner (lazy-loaded toasts + urgent fallback banner), Lucide React.
- **Mapping & Choropleth:** `leaflet`, `react-leaflet`, `leaflet.markercluster`, `@turf/turf` (`bbox`, `centerOfMass`), `d3-scale`, `d3-interpolate`, `pmtiles@4.5.0`, and `protomaps-leaflet@5.1.0` (lazy-loaded on `/routes` & `/report`, rendering self-hosted `public/maps/casablanca-v1.pmtiles` with Workbox `CacheFirst` + `RangeRequestsPlugin` offline caching skipped under `navigator.connection.saveData`), plus `@turf/turf` SVG offline fallback.
- **Data Layer (`src/services/api.ts`):** All reads/writes go through `src/services/api.ts`, currently backed by static mock files in `public/mock/` and `public/data/pois.json` plus `localStorage`, structured for a clean swap to PHP + MySQL REST endpoints (`backend/`).

---

## 5. Running Locally & Testing

```bash
npm install
npm run dev          # Start local dev server
npm test             # Run Vitest unit & integration suite
npm run check:i18n   # Verify fr/en/ar translation parity
npm run build        # Type-check (tsc -b) + production PWA build
npm run preview      # Preview production build locally
```

---

## 6. Device Verification Notes

See [`PHYSICAL_DEVICE_CHECKLIST.md`](PHYSICAL_DEVICE_CHECKLIST.md) for physical iOS Safari, Android Chrome, and in-app WebView (`tel:19`/`177`, WhatsApp deep links, dual camera, geolocation consent) QA steps.
