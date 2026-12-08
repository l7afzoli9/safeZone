# Amin — Architecture

Snapshot of the verified production path as of 2026-12-08. Read with `SPEC.md`.

## 1. Runtime layers

```
┌─ Capacitor shell (android/ · ios/)  ── WebView, plugins, splash/status bar ─┐
│  └─ src/lib/native.ts  (single native bridge: geo, share, clipboard, haptics)│
├─ React app (src/) ──────────────────────────────────────────────────────────┤
│  pages/        screens (lazy-loaded)                                        │
│  components/   domain + ui primitives (Tailwind v4 tokens, 8px rhythm)      │
│  context/      AppContext (session/contacts), ThemeContext, TourContext     │
│  i18n/         fr/en/ar dictionaries + `t()` / `formatNumber` / RTL          │
│  services/     api.ts (data access), geo.ts (consent), geocoding, storage    │
├─ Service worker (Workbox generateSW) — precache + PMTiles CacheFirst ───────┤
│   (disabled on native: src/main.tsx unregisters it)                         │
└─ Data sources ──────────────────────────────────────────────────────────────┘
   /mock/*.json + localStorage        → default (web and native today)
   PHP/MySQL backend (backend/api)    → enabled only when VITE_API_BASE_URL
   /maps/casablanca-v1.pmtiles        → offline basemap
   /data/pois.json                    → POI layers
```

**Production path:** without `VITE_API_BASE_URL` the app runs entirely on bundled mock data
plus localStorage. That is the state of every shipped build today. Setting the variable at
build time switches `reports`, `stations`, `cities`, `areas` and `station-flags` to PHP.

## 2. Data access contract

`src/services/api.ts` is the only module that talks to data. Every other component reads
through it. Backend endpoints implemented in `backend/api/`:

| Endpoint | Methods | Notes |
|---|---|---|
| `_bootstrap.php` | — | env loader, strict CORS, PDO, actor hash, rate limiter, security headers |
| `health.php` | GET | DB check + configuration warnings (salt, CORS, HTTPS) |
| `stations.php` | GET | `?city=` or `?bbox=` (max 0.5° span, 200 rows) |
| `cities.php` | GET | active station counts per city |
| `station-flags.php` | POST | rate-limited 10/h, HTML stripped, 2 dp coordinates |
| `reports.php` | GET, POST, `?action=vote` | read-limited; writes limited; **never returns coordinates** |
| `areas.php` | GET | threshold-gated aggregates (`below_threshold`, nulls below threshold) |

Not built: `me.php`, `export.php`, `zones.php`, `route-hints.php`.

## 3. Privacy choke points

| Concern | Implementation |
|---|---|
| Consent | `src/services/geo.ts` — single entry point; every caller passes `true` only after a component-level guard on `session.location_consent` |
| Identity | `storage.getInstallId()` → `amin_<12 hex>`; server hashes it (`sha256(salt\|token)`) and never stores raw identifiers |
| Report precision | `api.submitReport()` drops exact coordinates in mapped cities, rounds to 1 km outside them |
| Map rendering | `IncidentIconsLayer` plots area centroids only, gated by `stat.below_threshold` |
| Revocation | consent flip clears stored GPS state (HeatMap, emergency card, Safety Mode coordinates) |
| Backup | Android `allowBackup=false` + `dataExtractionRules` excluding WebView storage |

## 4. Build & environment

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server (`.env.development.local` may point at the local API) |
| `npm test` / `npm run test:coverage` | Vitest (12 files, 50 tests) |
| `npm run test:e2e` | Playwright journeys against a production build served by `vite preview` |
| `npm run check:i18n` | fr/en/ar key, array-length and placeholder parity |
| `npm run build` | `tsc -b` + Vite build + Workbox SW |
| `npm run build:native` | build + `cap sync` |
| `./gradlew assembleDebug` | Android debug APK (requires JDK 21; AGP 9.x) |
| `./gradlew assembleRelease` / `bundleRelease` | release APK / AAB (unsigned until a keystore is configured) |

**Environment variables**

| Variable | Where | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | web build | enables the PHP backend; empty = mock/local mode |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS` | `backend/.env` | MySQL connection |
| `ALLOWED_ORIGIN` | `backend/.env` | comma-separated CORS origins incl. `capacitor://localhost`, `https://localhost` |
| `FLAG_RATE_LIMIT_SALT`, `FLAG_RATE_LIMIT_PER_HOUR` | `backend/.env` | actor hashing + write limits |
| `READ_RATE_LIMIT_PER_HOUR` | `backend/.env` | read limits (default 600) |
| `OVERPASS_USER_AGENT` | `backend/.env` | politeness for the station importer |
| `ANDROID_KEYSTORE_*` | CI secrets | signed Android release |

## 5. Known dead code / drift (do not build on these)

- `notifyUrgentSuccess` is never called → the urgent-toast fallback banner in `App.tsx` never renders.
- `formatDateTime` / `formatTimer` in `i18n/index.ts` are unused.
- `HeatMapScreen` keeps an `areaType` state with no setter; street choropleth is unreachable.
- `police-api/` (FastAPI prototype) is disconnected from the app; `main.py` reads geolocation without consent — do not ship it.
- `BACKEND_PLAN.md` and `PHYSICAL_DEVICE_CHECKLIST.md` still describe the removed trip-sharing flow.
- Unused packages: `@fontsource/inter`, `@radix-ui/react-checkbox|dialog|tabs|visually-hidden`, `culori`, `eslint-plugin-jsx-a11y` (no ESLint config exists).
