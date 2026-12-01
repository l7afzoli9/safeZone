# Amin (Safzone) — Comprehensive Technical Audit (Task 001)

**Target Repository:** `Amin (safzone)`
**Branch:** `staging`
**Baseline Commit:** `23fdab0` (`feat: add English (en) language option`)
**Build Status at Audit:** `npm run build` (`tsc -b && vite build`) passes with exit code `0`.
**Audit Scope:** Read-only code & configuration investigation (no source files modified, no dependencies changed, no commits made).

---

## A. Executive Summary

Amin is a well-structured React + TypeScript + Vite PWA with strong UI polish, thoughtful offline basemap engineering (self-hosted Casablanca PMTiles + Turf.js/Leaflet + Workbox), and clear visual hierarchy. However, **it is not production-ready** in its current `staging` state due to several high-severity defects across multilingual boot logic, emergency workflow reliability, privacy/data-handling consistency, and complete absence of automated tests.

### Biggest Risks
1. **Confirmed Boot-Script Regression Breaking English (`Critical`):** `index.html` runs an inline script before React mounts that coerces any language other than `'fr'` to `'ar'`, overwrites `localStorage('amin_language')` to `'ar'`, and forces `dir="rtl"`. Users who select English (`'en'`) are silently switched to Arabic on reload.
2. **Unreliable Emergency Workflows (`High`):**
   - `SafetyModePage` only opens WhatsApp (`wa.me`) for `contacts[0]` (ignoring contacts `2..N`), provides no confirmation that a message was actually sent, and uses `window.open` after async geolocation (commonly blocked by mobile popup blockers).
   - `window.location.href = 'tel:19'` navigates away from the SPA and fails in desktop/embedded browsers (`ERR_DISALLOWED_URL`).
   - Red-mode dual-camera capture stores up to 6 JPEG data URLs in React memory only and **cannot automatically send photos**—requiring manual user action via `navigator.share`.
   - `SafetyModePage` reads `storage.getSafetyContacts()` only on mount, so contacts added/edited on `/safety` are not used until reload.
3. **Privacy & Policy Contradictions (`High`):** The privacy policy and onboarding copy state that exact GPS coordinates are never stored/sent and are always quantized to a neighborhood. In reality, `ReportIncidentPage` and `api.ts` persist `exact_lat`, `exact_lng`, and `exact_location_label` in `localStorage` (`amin_user_reports`, `amin_recent_places_5d`), `IncidentIconsLayer` plots individual icons at `exact_lat`/`exact_lng` at zoom >= 15, and `SafetyModePage` invokes `navigator.geolocation` without checking `session.location_consent`.
4. **Backend & Data-Integrity Readiness (`Medium`–`High`):** Business logic (rate limiting, report merging, threshold clamping) lives in `api.ts` + `localStorage`, several UI components bypass `api.ts`/`AppContext` to read/write `localStorage` directly, `clearAllUserData()` misses station caches/flags, and `exportMyData()` omits contacts and 5-day place history.
5. **Zero Automated Tests (`High`):** No unit, integration, accessibility, or E2E test suites or lint scripts exist in `package.json`, despite testing/linting packages in `devDependencies`.

---

## B. Findings Table

| ID | Severity | Category | Description | Evidence (File + Lines) | Real-World Impact | Recommended Solution |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **AUD-001** | **Critical** | i18n / Boot | Inline boot script only recognizes `'fr'` and coerces `'en'` to `'ar'`, overwriting `localStorage` and setting `dir="rtl"`. | `index.html:29-34` | Users choosing English (`en`) are forced back into Arabic RTL on every refresh or PWA launch. | Update `index.html` boot script to recognize `'fr'`, `'en'`, and `'ar'`, and set `dir = validLang === 'ar' ? 'rtl' : 'ltr'`. |
| **AUD-002** | **High** | Emergency | Yellow/Red WhatsApp trigger only targets `contacts[0]`, uses `window.open` after `await` (popup-blocker risk), and assumes link opening equals message delivery. | `src/pages/SafetyModePage.tsx:185-196` | Contacts beyond the first are never alerted automatically; popup blockers suppress the WhatsApp window; user may think an alert was sent when WhatsApp only opened a draft (or wasn't opened). | Alert all contacts via explicit per-contact action cards with clear "Not sent yet — tap to send in WhatsApp" status; move automated multi-recipient alerting to a backend SMS/WhatsApp Business API. |
| **AUD-003** | **High** | Emergency | `window.location.href = 'tel:19'` navigates the SPA away in Red mode and triggers `ERR_DISALLOWED_URL` in embedded/desktop environments. | `src/pages/SafetyModePage.tsx:197` | Can break the active Safety Mode page (and interrupt camera capture / instructions) in browsers/webviews without a `tel:` handler. | Keep `tel:19` as a prominent `<a href="tel:19">` call button (or trigger via a non-navigating element/link) rather than overwriting `window.location.href`. |
| **AUD-004** | **High** | Emergency / Media | Red-mode dual-camera capture stores JPEGs in React state (`frames`) only; photos are never transmitted automatically and require manual Web Share. Sequential `user`/`environment` capture with 250 ms delay is fragile across mobile hardware. | `src/pages/SafetyModePage.tsx:44-86, 145-164, 211-225, 244-266` | Under real danger, a user expecting automated 90s photo delivery to contacts will have 0 photos transmitted unless they manually tap "Send photos" and complete OS share sheets. | Clearly label browser limitations ("Saved locally in this session — tap Share to send") until a backend upload + relay endpoint is implemented; handle `OverconstrainedError` / single-camera fallback explicitly. |
| **AUD-005** | **High** | Privacy / Consent | `SafetyModePage` calls `navigator.geolocation.getCurrentPosition` directly without checking `session.location_consent`. | `src/pages/SafetyModePage.tsx:33-42, 178` vs `src/services/geo.ts:39-52` | Violates the app's documented consent-gated geolocation contract (`getConsentedCurrentPosition`). | Route emergency GPS lookups through `getConsentedCurrentPosition` or explicitly prompt/inform the user that emergency mode requests high-accuracy GPS. |
| **AUD-006** | **High** | Privacy / Geospatial | Privacy copy states exact GPS coordinates are quantized and never stored/sent, while `ReportIncidentPage` & `api.ts` save `exact_lat`/`exact_lng` in `localStorage` and `IncidentIconsLayer` plots exact markers at zoom >= 15. | `src/pages/ReportIncidentPage.tsx:252-265, 345-355`, `src/services/api.ts:329-331`, `src/components/domain/heatmap/IncidentIconsLayer.tsx:127-136`, `src/i18n/fr.json:67, 97` | Contradicts Law 09-08 minimization disclosures and risks exposing sensitive incident/reporter coordinates once backed by a shared server. | Align privacy copy and consent UI with optional exact location, and ensure backend snaps/jitters or restricts exact coordinates before public display. |
| **AUD-007** | **High** | State / Emergency | `SafetyModePage` caches `storage.getSafetyContacts()` in a `useState` initializer without a setter/subscription; adding or editing contacts on `/safety` leaves active emergency triggers using stale contacts. | `src/pages/SafetyModePage.tsx:120` | A user adding a contact on `/safety` and immediately activating Yellow/Red will see "0 contacts alerted" until reloading the page. | Lift `safetyContacts` into `AppContext` (or pass a shared callback/state between `EmergencyContactsManager` and `SafetyModePage`). |
| **AUD-008** | **High** | Testing / QA | Zero automated unit, integration, accessibility, or E2E tests exist; `package.json` has no `test` or `lint` scripts despite devDependencies (`@axe-core/playwright`, `@lhci/cli`, `eslint-plugin-jsx-a11y`). | `package.json:6-10, 38-57` | Regressions (such as `index.html` overwriting `'en'`, or missing i18n keys) ship undetected. | Add Vitest + React Testing Library, Playwright + `@axe-core/playwright` E2E specs, and `lint` / `test` scripts in CI. |
| **AUD-009** | **Medium** | Architecture / Data | UI components read/write `localStorage` directly (`storage.*`) instead of going through `AppContext` or `api.ts`. | `src/components/domain/EmergencyContactsManager.tsx:18-30`, `src/pages/HomePage.tsx:8, 81`, `src/pages/HeatMapScreen.tsx:9, 286`, `src/components/domain/heatmap/AreaSheet.tsx:4, 63`, `src/pages/ReportIncidentPage.tsx:21, 115` | Tightly couples views to `localStorage`; makes swapping to PHP + MySQL APIs require refactoring multiple page/domain components. | Centralize all user state/persistence behind `api.ts` and `AppContext` hooks. |
| **AUD-010** | **Medium** | Data Integrity / Privacy | `deleteMyData()` / `clearAllUserData()` does not delete `amin_stations_city_*` or `amin_station_flags_mock`; `exportMyData()` omits `safety_contacts`, `recent_paths`, `recent_places_5d`, and `report_votes`. | `src/services/storage.ts:277-287`, `src/services/stationsCache.ts:3-4`, `src/services/api.ts:503-511` | "Delete all my data" leaves station flag history (`approx_lat`/`approx_lng`/notes) on device; JSON export is incomplete under Law 09-08 access/deletion claims. | Include `amin_station_flags_mock` (and optionally station caches) in `clearAllUserData()`, and include all user-scoped records in `exportMyData()`. |
| **AUD-011** | **Medium** | Accessibility / i18n | `common.delete` key is present in `en.json` (`332` keys) but missing in `fr.json` (`331` keys) and `ar.json` (`331` keys). | `src/components/domain/EmergencyContactsManager.tsx:150`, `src/i18n/fr.json:32-50`, `src/i18n/ar.json:32-50`, `src/i18n/en.json:50` | Screen readers announce the raw string `"common.delete"` on contact delete buttons in French and Arabic. | Add `"delete"` to `common` in `fr.json` and `ar.json`, and enforce key parity in a build/test check. |
| **AUD-012** | **Medium** | Accessibility / UX | Hold-to-activate (`800 ms`) applies only to pointer events (`onPointerDown`), whereas keyboard `Enter`/`Space` triggers Yellow/Red immediately. | `src/components/domain/SafetyStatusCard.tsx:87-96`, `src/pages/SafetyModePage.tsx:299-308` | Keyboard/switch users have no accidental-activation guard while pointer users do. | Apply consistent confirmation or hold/double-press guard for keyboard activation on Yellow/Red. |
| **AUD-013** | **Medium** | Validation / Security | `EmergencyContactsManager` only checks `name.trim()` and `phone.trim()` without phone format validation; `formatWhatsAppUrl` strips all non-digits silently. | `src/components/domain/EmergencyContactsManager.tsx:32-55`, `src/pages/SafetyModePage.tsx:28-31` | Invalid numbers (e.g., `"06..."` without country code `+212`, or letters) produce broken `https://wa.me/...` links during an emergency. | Validate E.164 / Moroccan `+212` format on input and normalize local `06`/`07` numbers before saving. |
| **AUD-014** | **Medium** | Data Integrity / Maps | `api.getAreaStats` clamps `distinctReporters` for `timeBucket === 'all'` when `maxDistinct <= 1` (`Math.min(sumDistinct, 2)`), and `AreaLayer` maps `neighborhood` & `street` names only between `ar` and `fr`. | `src/services/api.ts:246-254`, `src/components/domain/heatmap/AreaLayer.tsx:158, 195`, `src/pages/HeatMapScreen.tsx:310, 336` | Backend stats must replace the client aggregation logic completely; English mode displays French city/neighborhood labels in GeoJSON overlays. | Move threshold/distinct-reporter aggregation strictly server-side; add `en` fallback/labels where applicable. |
| **AUD-015** | **Medium** | Data Integrity / Storage | `getRecentPlaces5Days()` filters expired (>5 days) items on read without pruning them from `localStorage` unless `addRecentPlace()` is called. | `src/services/storage.ts:260-275` | Stale location history remains persisted on disk indefinitely if the user stops adding new places. | Persist pruned array when expired entries are filtered out on read. |
| **AUD-016** | **Low** | PWA / Metadata | PWA manifest description in `vite.config.ts` still references removed `"trip link sharing"`. | `vite.config.ts:24` | Outdated app description shown in browser install prompts and manifest metadata. | Update manifest `description` to reflect current features (community safety, incident map, emergency mode). |
| **AUD-017** | **Low** | Performance | `ThermalOverlay` performs full-canvas `getImageData`/`putImageData` pixel-by-pixel LUT mapping on every `moveend`, `zoomend`, and `resize`, and `PmtilesBasemapLayer` triggers full `5.94 MB` PMTiles cache warm-up on `/routes` visit (unless `saveData`). | `src/components/domain/heatmap/ThermalOverlay.tsx:112-123`, `src/components/domain/heatmap/PmtilesBasemapLayer.tsx:64-95`, `public/maps/casablanca-v1.pmtiles` | Can cause brief main-thread frame drops on low-end Android phones during pan/zoom; `5.94 MB` initial download on metered connections without `saveData`. | Throttle redraws / reduce canvas pixel ratio for thermal pass; consider user-triggered offline map download toggle. |
| **AUD-018** | **Informational** | Security / XSS | `L.divIcon` HTML template strings interpolate `palette` constants, static SVGs (`renderToStaticMarkup`), and numeric `count`—no user-controlled strings are injected today. | `src/components/domain/heatmap/IncidentIconsLayer.tsx:55-60`, `src/components/domain/stations/StationLayer.tsx:39-44`, `src/components/domain/stations/StationMarker.tsx:24-28` | Safe currently, but future changes adding user text to `divIcon` HTML would introduce XSS risk. | Keep `divIcon` HTML free of unescaped user data; use Leaflet `.bindTooltip(text)` / `.textContent` for dynamic labels. |

---

## C. Security & Privacy Assessment

### Confirmed Issues
1. **Unencrypted Sensitive Data in `localStorage`:** `amin_safety_contacts` (names + phone numbers), `amin_user_reports` (including optional `exact_lat`, `exact_lng`, `exact_location_label`), and `amin_recent_places_5d` (zones + coordinates + timestamps) are stored in plain JSON in `localStorage` (`src/services/storage.ts:210-286`). Any XSS vulnerability or shared device access exposes this data.
2. **Consent Bypass in Emergency Mode:** `SafetyModePage.tsx:33-42` invokes `navigator.geolocation.getCurrentPosition` directly regardless of `session.location_consent`, diverging from `getConsentedCurrentPosition` (`src/services/geo.ts:42-64`).
3. **Incomplete Deletion & Export:** `storage.clearAllUserData()` (`src/services/storage.ts:277-287`) omits `amin_station_flags_mock` and `amin_stations_city_*` (`src/services/stationsCache.ts:3-4`). `api.exportMyData()` (`src/services/api.ts:503-511`) omits contacts, votes, and 5-day places.
4. **Client-Only Rate Limiting:** `api.submitReport()` (`src/services/api.ts:311-320`) validates `max_reports_per_hour` using `session.rate_limit` stored in `localStorage`, which is trivially bypassed client-side.

### Potential Risks & Law 09-08 Technical Gaps (Requiring Legal Review)
- **Third-Party Transfers via Deep Links:** Opening `https://wa.me/...` with `https://maps.google.com/?q=...` transfers user GPS coordinates to WhatsApp (Meta) and Google Maps; opening `tel:19` passes intent to the OS dialer. Privacy policy disclosures (`src/i18n/*.json` `privacy.sections`) do not explicitly cover WhatsApp/Google Maps links or camera capture.
- **Exact Coordinates vs. Minimization Claims:** `PrivacyPolicySheet` (`src/components/domain/PrivacyPolicySheet.tsx`) and onboarding copy claim exact coordinates are always quantized to a neighborhood. Optional exact GPS capture (`ReportIncidentPage.tsx:245-268`) and 5-day location history (`amin_recent_places_5d`) must be reconciled with legal retention/minimization requirements and updated in the privacy notice before production.
- **No Content Security Policy (CSP) Headers:** `index.html` defines no CSP meta/headers; production hosting must enforce strict `default-src 'self'`, `script-src`, and `connect-src` policies while allowing `blob:`/`data:` for PMTiles/canvas as needed.

---

## D. Emergency Workflow Assessment

### 1. Green Mode (Default / Idle)
- **Behavior:** `SafetyStatusCard` displays Green as active; holding Green or tapping Green on `/safety` resets state, clears `frames` in memory, and calls `stopCaptureLoop()` (`SafetyModePage.tsx:130-135, 171-176`).
- **Verification:** Interval cleanup via `useEffect` unmount and `level !== 'red'` guard properly clears `window.setInterval`.
- **Gap:** On Home (`SafetyStatusCard.tsx:47-56`), tapping/holding Green does nothing (it is always the default state on Home), while active Red/Yellow state only persists inside `/safety?level=...` query/component state—navigating back to Home resets the visible indicator to Green even though the interval unmounted!

### 2. Yellow Mode (Uncomfortable)
- **Behavior:** Requires `800 ms` pointer hold (`HOLD_DURATION_MS = 800`), navigates to `/safety?level=yellow` (if triggered from Home), acquires GPS (`timeout: 6000`, `maximumAge: 10_000`), and calls `window.open` to `https://wa.me/<digits>?text=...` for `contacts[0]`.
- **Failure Modes:**
  - If `contacts` is empty (`contacts.length === 0`), no user error/warning banner alerts them that zero messages were triggered.
  - If GPS times out or is denied (`pos === null`), the message sends `"Position en cours de récupération"` / `"Fetching location"` (`safetyStatus.locationPending`) instead of retrying or falling back to last quantized zone.
  - `window.open` called asynchronously after `await getCurrentCoordsOnce()` is frequently blocked by iOS Safari / Android Chrome popup blockers.
  - Only `contacts[0]` is targeted automatically; contacts `1..N` require manual tapping.
  - **Dangerous assumption:** Navigating to `wa.me` does **not** send a WhatsApp message—the user still has to tap Send inside WhatsApp.

### 3. Red Mode (Immediate Danger)
- **Behavior:** Requires `800 ms` pointer hold, navigates to `/safety?level=red`, fetches GPS, opens `wa.me` for `contacts[0]`, sets `window.location.href = 'tel:19'`, and runs `runDualCameraCapture()` immediately and every `90_000 ms`.
- **Camera Resource Audit:** `captureCameraFrame()` (`SafetyModePage.tsx:44-86`) stops every `MediaStreamTrack` in a `finally` block (`tracks.forEach(t => t.stop())`)—so camera streams are properly released after each snapshot and not left open. Captured `dataUrl` frames are capped at `6` in React state (`prev.slice(0, 6)`) and never persisted to `localStorage`.
- **Failure Modes:**
  - `window.location.href = 'tel:19'` can break navigation in desktop/webview browsers and interrupts UX.
  - Sequential front + back camera acquisition (`captureCameraFrame('user')` then `'environment'`) uses `{ ideal: facingMode }`, which on devices lacking dual camera switching or when permission is denied sets `cameraError = true` only if *both* fail.
  - **Critical functional gap:** Photos are **never automatically sent** to emergency contacts; Web browsers cannot attach files via `wa.me` URLs, and `navigator.share({ files })` requires a synchronous user gesture and fails on unsupported browsers.
  - Background/screen-locked PWAs stop `setInterval` and `getUserMedia` once the browser suspends the tab.

---

## E. Backend Integration Readiness (PHP + MySQL)

To replace `/mock/*.json` and `localStorage` with PHP + MySQL, the following changes are required:

1. **API Client & Config Layer:** Introduce `VITE_API_BASE_URL`, JSON schema validation, request timeouts/abort controllers, and consistent HTTP error handling (`401`, `429`, `422`, `5xx`) in `src/services/api.ts`.
2. **Authentication / Pseudonymous Session Token:** Replace hardcoded `pseudonym: 'amin_7f4a'` (`AppContext.tsx:28`) with server-issued anonymous/pseudonymous HTTP-only session cookies or tokens (`GET /api/me.php`, `PATCH /api/me.php`), plus server-enforced IP/session rate limiting for `POST /api/reports.php`.
3. **Server-Side Aggregation & Privacy Thresholds:** Move `getZones()` and `getAreaStats()` aggregation (`api.ts:116-286`) completely to SQL/PHP so the client never merges local reports or computes `distinct_reporters` thresholds. Enforce `MIN_REPORTS = 5` server-side before returning area counts or `by_type`/`by_time` payloads.
4. **Decouple Components from `storage.ts`:** Refactor `HomePage`, `HeatMapScreen`, `AreaSheet`, `ReportIncidentPage`, `SafetyModePage`, and `EmergencyContactsManager` to read/mutate data through `AppContext` / `api.ts` rather than calling `storage.*` directly.
5. **Exact Report Coordinates & Media Upload Endpoints:** If exact incident pins and Red-mode camera evidence are kept in production, implement authenticated/encrypted upload endpoints (`POST /api/emergency/alert`, `POST /api/emergency/media`) and clarify whether `exact_lat`/`exact_lng` on reports is stored privately for moderation or quantized before public map rendering.

---

## F. Testing Strategy

### Recommended Stack
- **Unit & Integration:** `Vitest` + `@testing-library/react` + `@testing-library/user-event` + `jsdom`
- **E2E & Accessibility:** `Playwright` + `@axe-core/playwright` (already installed in `devDependencies`)
- **Linting & Type Checking:** `ESLint` (with `eslint-plugin-jsx-a11y`, already installed) + `tsc -b`

### Essential Test Scenarios
1. **i18n & Boot Integrity:** Selecting `fr`, `en`, and `ar`, reloading page, verifying `<html lang>` and `<html dir>` (`ltr` for `fr`/`en`, `rtl` for `ar`), and verifying 100% key parity across `fr.json`, `en.json`, and `ar.json`.
2. **Privacy Thresholds & Consent:** Below-threshold (`< 5`) areas never render counts; `getConsentedCurrentPosition` never calls `navigator.geolocation` when `location_consent === false`; `clearAllUserData()` wipes every `amin_*` key.
3. **Incident Reporting Flow:** Submitting with vs. without exact location (`exact_lat === null` adds to Quartiers only and omits map icon in `IncidentIconsLayer`); 5-day history pruning; rate-limit handling.
4. **Safety Mode Workflows:** 800 ms hold-to-activate cancels cleanly on early `pointerup`/`pointerleave`; Red mode stops `setInterval` and camera tracks on reset to Green or unmount; contact add/edit/delete updates active triggers immediately.
5. **Map & Scroll Containment:** `HeatMapScreen` keeps map visible when filters return 0 above-threshold areas; `Quartiers` toggle hides/shows polygons; map overlays stay clipped inside `isolate z-0` behind sticky header during scroll; mobile responsiveness at `375x812`.

---

## G. Prioritized Roadmap

| Priority | Task | Dependencies | Expected Outcome |
| :--- | :--- | :--- | :--- |
| **P0** | Fix `index.html` boot script to support `'en'` and set `dir` properly (`'ar'` only for RTL). | None | English language persists across reloads without reverting to Arabic RTL. |
| **P0** | Fix `SafetyModePage`: lift contacts to reactive state, avoid `window.location.href = 'tel:19'` navigation crash, handle popup-blocked `wa.me`, and clearly communicate browser limits for WhatsApp/photos. | None | Emergency page remains stable, uses newly added contacts immediately, and avoids false confidence that alerts/photos were silently sent. |
| **P0** | Reconcile exact GPS capture (`ReportIncidentPage` + `SafetyModePage`) with `PrivacyPolicySheet` / Law 09-08 consent rules. | Legal/privacy review | App behavior strictly matches stated privacy & consent guarantees. |
| **P0** | Add Vitest + Playwright CI suite covering i18n parity, consent gates, emergency modes, and `clearAllUserData()`. | Install Vitest/Playwright | Prevents regressions before any backend integration or public release. |
| **P1** | Add missing `common.delete` key to `fr.json` and `ar.json`; add keyboard-safe guard on Safety Mode Yellow/Red buttons. | None | Full screen-reader accessibility parity across FR/EN/AR. |
| **P1** | Complete `clearAllUserData()` (include station flags/caches) and `exportMyData()` (include contacts, votes, 5-day places); prune expired 5-day places on read. | None | Complete Law 09-08 export & local wipe compliance. |
| **P1** | Add phone number validation & normalization in `EmergencyContactsManager`. | None | Prevents broken WhatsApp URLs from malformed phone numbers. |
| **P2** | Decouple UI components from direct `storage.*` calls and implement PHP + MySQL endpoints (`api.ts`). | Backend API deployment | Production persistence, real server-side rate limiting, and real threshold aggregation. |
| **P2** | Update `vite.config.ts` manifest description and localize GeoJSON/city labels for `'en'`. | None | Accurate PWA metadata and full English UX on `/routes`. |
| **P3** | Optimize `ThermalOverlay` canvas redraws and make `5.94 MB` PMTiles offline warming opt-in. | None | Smoother mobile map panning and reduced background bandwidth usage. |

---

## H. Production Readiness Scorecard

| Category | Score (0–10) | Justification |
| :--- | :---: | :--- |
| **Architecture** | **6 / 10** | Clean React/TS separation and lazy-loaded routes, but UI components bypass `api.ts`/`AppContext` to touch `localStorage` directly and client-side mock aggregation is mixed into `api.ts`. |
| **Security** | **5 / 10** | Clean React rendering (no user-controlled `innerHTML` sinks) and `noopener,noreferrer` external links, but client-only rate limiting, unvalidated phone input, unencrypted `localStorage` PII, and missing CSP lower production security. |
| **Privacy** | **4 / 10** | Strong baseline architecture (`geo.ts` consent helper, 5-report threshold), undermined by `SafetyModePage` bypassing consent, `exact_lat`/`exact_lng` persistence contradicting policy copy, and incomplete `clearAllUserData`/`exportMyData`. |
| **Emergency Reliability** | **4 / 10** | 0.8 s hold guard and clean camera track disposal are well implemented, but `contacts[0]`-only WhatsApp links, popup-blocker risk after `await`, `window.location.href = 'tel:19'` blocking, stale contacts state, and non-automated photo sending pose severe real-world risk. |
| **Data Integrity** | **5 / 10** | TypeScript strict mode (`strict: true`) catches compile issues well, but `index.html` corrupts `'en'` locale on reload, `getAreaStats` uses mock-only clamping, and 5-day place pruning only happens on write. |
| **Maps** | **8 / 10** | Self-hosted Casablanca PMTiles, smooth `ThermalOverlay`, scroll-contained `isolate z-0` layers, `Signalements` close-zoom non-merged icons, and SVG offline fallback work cohesively. Minor gaps in English area labels and thermal canvas pixel-loop cost. |
| **Performance** | **7 / 10** | Good code splitting (`HeatMapScreen`, `PmtilesBasemapLayer`, sheets lazy-loaded) and fast Vite build (`1.18 s`), tempered by `~455 kB` main bundle, `5.94 MB` eager PMTiles cache warming, and `ThermalOverlay` full-canvas `getImageData`. |
| **Accessibility** | **7 / 10** | Strong semantic landmarks, `aria-pressed`/`aria-expanded`, RTL support, focus rings, and touch targets; deducted for missing `common.delete` key in FR/AR and keyboard vs. pointer hold mismatch on Safety Mode buttons. |
| **Testing** | **1 / 10** | `tsc -b` type-checking passes, but there are zero unit, integration, accessibility, or E2E tests and no `test`/`lint` scripts configured. |
| **Deployment Readiness** | **4 / 10** | Vite + Workbox PWA build succeeds cleanly, but mock JSON data, `Synthetic data` staging banners, lack of backend APIs, and the P0 `index.html`/emergency/testing gaps block production deployment. |
