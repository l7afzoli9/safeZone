# Amin (Safzone) — Product & Technical Specification

**Version:** 1.0 (production-readiness revision, 2026-12-08)
**App identifier:** `ma.amin.safety` · **Web/PWA:** React 18 + TypeScript + Vite · **Native:** Capacitor 9 (Android, iOS)
**Languages:** French (default), English, Arabic (RTL)
**Legal context:** Morocco Law 09-08 (CNDP) — data minimisation by design.

---

## 1. Purpose

Amin is a community safety application for Morocco. It lets a person report an incident
anonymously, see community-level safety information by area, reach emergency numbers and
trusted contacts, and activate Safety Mode (Yellow / Red) when they feel unsafe.

**Non-goals (explicitly out of scope):** user accounts, real-time trip sharing, background
tracking, advertising, analytics SDKs, push notifications.

> Trip sharing was removed in favour of Safety Mode and must not be reintroduced.

## 2. Verified feature set

| # | Feature | Where it lives | State |
|---|---|---|---|
| 1 | First-launch language gate (fr/en/ar, RTL) | `FirstLaunchLanguageGate.tsx` | Working |
| 2 | 5-step onboarding (value prop, consent, contacts) | `OnboardingPage.tsx` | Working |
| 3 | Home dashboard: greeting, quick report, safety status, emergency card, recent reports | `HomePage.tsx` | Working |
| 4 | Emergency numbers 19 / 177 (`tel:` links) + trusted contacts (E.164, WhatsApp drafts) | `EmergencyNumbers.tsx`, `EmergencyContactsManager.tsx` | Working |
| 5 | Safety Mode Yellow / Red / Green with 800 ms hold-to-activate | `SafetyModePage.tsx`, `src/lib/safetyMode.ts` | Working |
| 6 | Consent-gated location (all geolocation flows through one choke point) | `src/services/geo.ts` | Working |
| 7 | Incident reporting wizard (type → area → time window), **no free-text note** | `ReportIncidentPage.tsx` | Working |
| 8 | Police / gendarmerie discovery with distance ranking, offline cache, flagging | `NearestStationsSheet.tsx`, `stationsCache.ts` | Working (mock data in web build; API path implemented) |
| 9 | Safety heatmap with `MIN_REPORTS = 5` threshold, choropleth, thermal overlay, POI layers | `HeatMapScreen.tsx`, `components/domain/heatmap/*` | Working |
| 10 | Geographic search (local + OSM Nominatim world) and tap-to-pin map | `geocoding.ts`, `ReportLocationMap.tsx` | Working |
| 11 | Settings: language, theme, consent, contacts, tour replay, JSON export, one-tap wipe | `SettingsPage.tsx` | Working |
| 12 | Offline capability: self-hosted PMTiles, Workbox precache, service worker | `vite.config.ts`, `PmtilesBasemapLayer.tsx` | Working (web) |

## 3. Privacy invariants (must hold in every build)

1. **No account, no name.** Identity is a random per-install token (`amin_<12 hex>`).
2. **Consent choke point.** Every geolocation call goes through
   `getConsentedCurrentPosition` / `getConsentedPositionDetailed` in `src/services/geo.ts`;
   without `session.location_consent === true` no OS prompt is ever triggered.
3. **Reports are area-level only.** A report carries `zone_id`, `area_type`, `area_id`,
   `incident_type`, `time_bucket`. Exact coordinates and free-text labels are dropped in
   `api.submitReport()` (in-city) or rounded to ~1 km (outside mapped cities).
4. **Never published precisely.** The heatmap plots report markers at area centroids and only
   for areas that clear `MIN_REPORTS`; the backend never stores or returns exact coordinates.
5. **Threshold disclosure.** Areas with fewer than 5 reports or fewer than 5 distinct reporters
   return `below_threshold: true` with null counts and null timestamps.
6. **Local-only where promised.** Emergency contacts, preferences, recent places and the
   export/delete feature act on device storage only.

## 4. Acceptance criteria

| Journey | Criterion |
|---|---|
| A. First launch | Language gate → onboarding → home, `html[lang]` and `html[dir]` correct, persists after reload |
| B. Emergency | 19/177 dial links, contacts reachable, WhatsApp links open drafts only (user must send) |
| C. Safety Mode | 800 ms hold required; direct `?level=red` deep link is stripped; Green clears captures |
| D. Incident report | No free-text field; consent required before GPS; success screen cannot be replaced by a background refresh error |
| E. Map | City selector, filters, search, offline fallback to self-hosted tiles |
| F. Settings | Language/theme/contacts persist; export produces a file (native: share sheet); delete wipes device data |
| Privacy | Exact coordinates absent from API responses, heatmap markers, and public privacy claims |
| Security | CSP served, no secrets in git, backend rate-limited and validated server-side |

## 5. Data model (backend)

| Table | Purpose | Notes |
|---|---|---|
| `stations` | Police / gendarmerie POIs (OSM-derived) | Upserted by `backend/import/import_stations.py` |
| `station_flags` | User flags (`wrong_info` / `closed` / `missing`) | Rate-limited, note stripped of HTML |
| `reports` | Anonymous incident reports | Area-level only; 14-day `expires_at` |
| `report_votes` | Confirm / dispute per (report, voter) | Rate-limited; voter hash is salted + client token |

**Known gap:** no `me.php` / `export.php`, no server-side purge job (see `docs/PRODUCTION_READINESS.md`).
