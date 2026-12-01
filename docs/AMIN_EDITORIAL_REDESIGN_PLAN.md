# Amin (Safzone) — Editorial Redesign Experiment: Stage 1 Audit & Design Direction

**Document Status:** Read-Only Stage 1 Architecture, UI Audit & Creative Direction  
**Date:** 2026-12-01  
**Baseline:** Branch `staging` at commit `23fdab0d5f5ba26a5e8ef9641d0003f37b70183c` (`23fdab0`)  
**Product:** Amin — Community Safety, Emergency Companion & Urban Cartography PWA (Casablanca / Morocco)

> **Executive Summary:** Amin's underlying domain services (`geo.ts`, `emergency.ts`, `storage.ts`, `api.ts`), safety state machine, PMTiles vector cartography, trilingual i18n (`fr` / `en` / `ar`), and RTL layout architecture are functionally sound and should be preserved without altering emergency, GPS, camera, storage, or privacy mechanics. Visually, however, the current interface relies on uniform `rounded-[16px]` pill-and-card stacking, low-contrast subtle card borders, a fixed `430 px` phone-strip shell even on large displays, and generic teal/gray Tailwind defaults—plus hardcoded utility colors (`emerald-*`, `amber-*`, `red-*`) in emergency components that bypass `tokens.css`. This plan defines an **Editorial Field-Guide & Urban Cartography** visual identity and a disciplined, test-guarded 10-stage implementation sequence on an isolated Git branch after safely preserving the current uncommitted `staging` work.

---

## 1. Git and Repository Safety Assessment

### 1.1 Exact Repository State (Read-Only Inspection)
- **Current Git branch:** `staging`
- **Current commit hash:** `23fdab0d5f5ba26a5e8ef9641d0003f37b70183c` (`23fdab0`)
- **Recent commit history:**
  - `23fdab0` — `feat: add English (en) language option`
  - `3a8fdd8` — `ui: remove language toggle from header`
  - `ddacca3` — `feat: heatmap, nearest station, report map, safety mode & contacts`

#### `git status --short`
```text
 M .gitignore
 M index.html
 M package-lock.json
 M package.json
 M src/components/domain/EmergencyContactsManager.tsx
 M src/components/domain/SafetyStatusCard.tsx
 M src/context/AppContext.tsx
 M src/i18n/ar.json
 M src/i18n/en.json
 M src/i18n/fr.json
 M src/i18n/index.ts
 M src/pages/SafetyModePage.tsx
 M src/services/geo.ts
?? Antigravity_Conversations_Detailed_Report.docx
?? coverage/
?? docs/
?? netlify.toml
?? scripts/
?? src/lib/__tests__/
?? src/lib/emergency.ts
?? src/pages/__tests__/
?? src/services/__tests__/
?? src/test/
?? vitest.config.ts
```

#### Diff Statistics (`git diff --stat`)
`13 files changed, 1895 insertions(+), 301 deletions(-)` across tracked files:
- `.gitignore` (`+1`)
- `index.html` (`29 +-`)
- `package-lock.json` (`987 +`)
- `package.json` (`14 +-`)
- `src/components/domain/EmergencyContactsManager.tsx` (`124 ++-`)
- `src/components/domain/SafetyStatusCard.tsx` (`89 +-`)
- `src/context/AppContext.tsx` (`24 +-`)
- `src/i18n/ar.json` (`33 +-`)
- `src/i18n/en.json` (`30 +-`)
- `src/i18n/fr.json` (`33 +-`)
- `src/i18n/index.ts` (`12 +-`)
- `src/pages/SafetyModePage.tsx` (`745 ++-`)
- `src/services/geo.ts` (`75 +-`)

*(Note: Git also warns of LF-to-CRLF normalization on 6 modified files in Windows working copy: `EmergencyContactsManager.tsx`, `SafetyStatusCard.tsx`, `ar.json`, `en.json`, `fr.json`, `SafetyModePage.tsx`.)*

### 1.2 Mapping Uncommitted Work to Previous Tasks
Every tracked change and untracked file directly belongs to prior approved tasks (nothing is random scratch noise except generated `coverage/` output):
1. **Language boot & i18n fixes (Task 002):** `index.html`, `src/i18n/index.ts`, `src/i18n/fr.json`, `src/i18n/en.json`, `src/i18n/ar.json`, `scripts/check-i18n.mjs`, `package.json`.
2. **Emergency system reliability (Task 003 / 003.1):** `src/pages/SafetyModePage.tsx`, `src/components/domain/SafetyStatusCard.tsx`, `src/components/domain/EmergencyContactsManager.tsx`, `src/context/AppContext.tsx`, `src/services/geo.ts`, `src/lib/emergency.ts`.
3. **Permanent Vitest testing foundation (Task 004):** `vitest.config.ts`, `src/test/setup.ts`, `src/lib/__tests__/emergency.test.ts`, `src/services/__tests__/geo.test.ts`, `src/pages/__tests__/SafetyModePage.test.tsx`, `package.json`, `package-lock.json`, plus generated `coverage/` HTML report.
4. **Netlify deployment & audit docs:** `netlify.toml`, `.gitignore`, `docs/AMIN_TECHNICAL_AUDIT.md`, `scripts/contrast_check.ts`, `Antigravity_Conversations_Detailed_Report.docx`.

### 1.3 Safety Verdict & Safest Preservation Procedure
**Verdict:** The current working tree is **NOT safe to branch directly from as-is for an editorial redesign experiment.** Branching while 13 tracked files and 11 untracked directories/files are uncommitted mixes Tasks 002–004 engineering fixes with experimental visual edits, making code review, selective rollback, or rebase impossible.

**Safest Preparation Workflow (Before Any Redesign Work):**
1. Add `coverage/` (generated test output) to `.gitignore` and keep `Antigravity_Conversations_Detailed_Report.docx` out of version control (or move outside repo) so generated reports do not pollute diffs.
2. Run the full baseline verification gate on `staging`: `npm test && npm run check:i18n && npm run build`.
3. Commit the verified `staging` work in clean, logical commits (e.g., Commit A: `fix(i18n): boot locale initialization and parity check`; Commit B: `feat(safety): reliable emergency workflow, phone validation, and Vitest suite`; Commit C: `chore(deploy): add netlify configuration and audit documentation`).
4. Optionally tag the clean baseline (e.g., `git tag baseline-pre-editorial`).
5. Create a dedicated experimental branch from the newly committed `staging` HEAD: `git checkout -b experiment/editorial-redesign`. This guarantees `staging` stays intact as the deployable golden baseline and allows an instant `git switch staging` or side-by-side comparison.

---

## 2. Current Frontend Architecture

### 2.1 Core Stack & Build Setup
- **Runtime & UI:** `react` `^18.3.1`, `react-dom` `^18.3.1`, `typescript` `^7.0.2`.
- **Bundler & PWA:** `vite` `^8.3.8`, `@vitejs/plugin-react` `^6.3.0`, `vite-plugin-pwa` `^2.0.0` (Workbox `generateSW`, 74 precached entries, offline `RangeRequestsPlugin` for `pmtiles-cache`).
- **Styling:** Tailwind CSS v4 (`tailwindcss` `^4.3.5`, `@tailwindcss/vite` `^4.3.5`) configured CSS-first inside [src/styles/global.css](file:///c:/Users/Dell/Desktop/safzone/src/styles/global.css#L1-L12) (`@import "tailwindcss";`, `@import "tw-animate-css";`, `@custom-variant dark (...)`, and `@theme { ... }`). There is no `tailwind.config.js` or PostCSS config needed.
- **Routing:** `react-router-dom` `^7.18.7` (`BrowserRouter` in [src/App.tsx](file:///c:/Users/Dell/Desktop/safzone/src/App.tsx#L173-L183)) with code-split route chunks (`lazy()` for `ReportIncidentPage`, `HeatMapScreen`, `SettingsPage`, `SafetyModePage`; eager `HomePage` and `OnboardingPage`).
  - Routes: `/onboarding`, `/`, `/report`, `/safety`, `/routes` (with `/zones` and `/map` redirecting via `<Navigate to="/routes" replace />`), `/settings`, and catch-all `* -> /`.
- **Fonts & Icons:**
  - Fonts imported locally via Fontsource in [src/main.tsx](file:///c:/Users/Dell/Desktop/safzone/src/main.tsx#L3-L13): `@fontsource/inter` (`latin` 400/500/600/700, `latin-ext` 400/600/700) and `@fontsource/tajawal` (`arabic` 400/500/700/800).
  - Icons: `lucide-react` `1.73.0` throughout UI, plus one custom inline stroke SVG [src/components/ui/TheftIcon.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/ui/TheftIcon.tsx).
- **UI Primitives & Animation:**
  - Styling helpers: `class-variance-authority` `0.7.1`, `clsx` `^2.1.1`, `tailwind-merge` `3.7.0` (`src/lib/cn.ts`).
  - Interactive primitives: `vaul` `^1.1.2` (bottom drawers/sheets), `@radix-ui/react-switch` `^1.4.1`, `sonner` `^2.0.8` (toasts with a custom error boundary & fallback banner in `App.tsx` / `Toast.tsx`), plus installed Radix packages (`react-dialog`, `react-checkbox`, `react-tabs`, `react-visually-hidden`).
  - Motion: `motion` `14.14.0` using lightweight `<LazyMotion features={domAnimation}>` + `<MotionConfig reducedMotion="user">` wrapping the app and short fade/slide route & step transitions (`m.div`).

### 2.2 CSS Architecture, Tokens & Theme System
- **Tokens ([src/styles/tokens.css](file:///c:/Users/Dell/Desktop/safzone/src/styles/tokens.css#L1-L123)):**
  - `"Morning Linen"` Light Mode: Warm off-white `--bg-canvas: #F7F6F2`, desk `#EFECE5`, pure white surface `#FFFFFF`, primary deep teal `--teal-700: #0E5A63`, ink `--text-primary: #132229`, restrained coral alert `--alert: #BD3B33`, amber warning `#734400`/`#FEF5E4`, subtle border `#E2DFD7`, soft elevation `--shadow-card`.
  - `"Deep Sea"` Dark Mode (`:root[data-theme='dark']`): Blue-slate `#0D151A` canvas, `#142028` surfaces, `#52C2CE` primary teal, `#080E12` desk, `#243540` borders, shadowless surfaces (`--shadow-card: none`).
  - Radii: `--radius-sm: 8px`, `--radius-md: 12px`, `--radius-lg: 16px`, `--radius-sheet: 24px`, `--radius-full: 9999px`.
- **Pre-paint Boot & React Context ([index.html](file:///c:/Users/Dell/Desktop/safzone/index.html#L14-L52), [src/context/ThemeContext.tsx](file:///c:/Users/Dell/Desktop/safzone/src/context/ThemeContext.tsx#L1-L57)):**
  - Synchronous inline script resolves `amin_theme` (`system`/`light`/`dark`) and `amin_language` (`fr`/`en`/`ar`) before first paint, setting `data-theme`, `style.colorScheme`, `<meta name="theme-color">`, `lang`, and `dir`.
  - `ThemeContext` synchronizes OS `prefers-color-scheme` changes dynamically.

### 2.3 Responsive Layout, i18n & Map Architecture
- **Shell & Breakpoints ([src/styles/global.css](file:///c:/Users/Dell/Desktop/safzone/src/styles/global.css#L66-L95)):**
  - Everything inside `AppShellRoutes` is constrained to `.app-shell` (`max-width: 430px; margin-inline: auto`). At `>= 480px`, `.app-shell` simply adds side borders (`border-inline: 1px solid var(--border-subtle)`) and floats over `--bg-desk`.
  - Fixed bottom bar `BottomNav` also locks to `max-w-[430px]`. Minor `sm:` (640 px) grids exist inside components, meaning **large screens render a 430 px mobile strip centered in empty space**.
- **i18n & RTL ([src/i18n/index.ts](file:///c:/Users/Dell/Desktop/safzone/src/i18n/index.ts#L1-L182)):**
  - Custom lightweight provider loads static JSON (`fr.json`, `en.json`, `ar.json` — `356` verified matching keys via `scripts/check-i18n.mjs`), formats numbers/timers/relative times with `Intl` (`fr-MA`, `en-US`, `ar-MA`), and flips layout with logical Tailwind utilities (`ms-*`, `ps-*`, `start-*`, `text-start`, `rtl:rotate-180`, `.rtl-mirror`) plus `html[dir='rtl'] * { letter-spacing: 0 !important; }`.
- **Cartography & Leaflet Styling:**
  - `leaflet` (`1.9.4`) + `react-leaflet` (`4.2.1`) + `leaflet.markercluster` (`1.5.3`) + self-hosted `/maps/casablanca-v1.pmtiles` rendered via `protomaps-leaflet`.
  - Map aesthetics split cleanly between [openMapTilesStyle.ts](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/heatmap/openMapTilesStyle.ts) (muted light/dark OpenMapTiles vector paint & label rules), [safety.ts](file:///c:/Users/Dell/Desktop/safzone/src/constants/safety.ts) (`d3-interpolate` / `d3-scale` 5-step choropleth ramp), [ThermalOverlay.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/heatmap/ThermalOverlay.tsx) (canvas heatmap LUT), and `.leaflet-*` CSS rules in [global.css](file:///c:/Users/Dell/Desktop/safzone/src/styles/global.css#L111-L143).

### 2.4 Existing UI Component Inventory (Decoupled vs. Logic-Coupled)

| Category | Component / File | Coupling | Notes for Editorial Redesign |
|---|---|---|---|
| **UI Primitive** | [Button.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/ui/Button.tsx), [Card.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/ui/Card.tsx), [Badge.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/ui/Badge.tsx), [Input.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/ui/Input.tsx), [Skeleton.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/ui/Skeleton.tsx) | **Zero business logic** | Core design system leverage points (`cva` variants, crisp hairline cards, square-ish ledger tags, editorial inputs). |
| **Overlay / Modal** | [BottomSheet.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/ui/BottomSheet.tsx), [ConfirmModal.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/ui/ConfirmModal.tsx), [AppToaster.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/ui/AppToaster.tsx) | **Zero business logic** | Wraps `vaul` and `sonner`. Preserves snap points (`160px`, `0.5`, `0.9`) while updating borders, backdrop, typography. |
| **Domain Display** | [ZoneBadge.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/ZoneBadge.tsx), [ReportCard.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/ReportCard.tsx), [EmptyState.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/EmptyState.tsx), [ConsentToggle.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/ConsentToggle.tsx), [EmergencyNumbers.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/EmergencyNumbers.tsx), [HeatLegend.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/heatmap/HeatLegend.tsx), [ThresholdNotice.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/heatmap/ThresholdNotice.tsx), [MapFilters.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/heatmap/MapFilters.tsx), [AreaSheet.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/heatmap/AreaSheet.tsx), [AreaListView.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/heatmap/AreaListView.tsx), [StationSheet.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/stations/StationSheet.tsx), [PrivacyPolicySheet.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/PrivacyPolicySheet.tsx), [LocationConsentPrompt.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/LocationConsentPrompt.tsx) | **Low coupling** (i18n/props only) | Can be fully redesigned into editorial tables/ledgers/annotations without touching data services. |
| **Shell & Nav** | [AppHeader.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/AppHeader.tsx), [BottomNav.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/BottomNav.tsx), [App.tsx](file:///c:/Users/Dell/Desktop/safzone/src/App.tsx) | **Router & fallback toast logic** | Can add responsive desktop rail + editorial masthead while keeping exact route paths and `UrgentToastFallbackBanner`. |
| **Logic-Coupled** | [SafetyStatusCard.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/SafetyStatusCard.tsx), [SafetyModePage.tsx](file:///c:/Users/Dell/Desktop/safzone/src/pages/SafetyModePage.tsx), [EmergencyContactsManager.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/EmergencyContactsManager.tsx), [EmergencyButton.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/EmergencyButton.tsx) (`EmergencyCard`), [InstallHintCard.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/InstallHintCard.tsx) | **High coupling** (800 ms hold timers, keyboard guards, `getUserMedia`, `navigator.share`, `AppContext`, GPS consent, Vitest assertions) | Restyle purely through classNames, layout, tokens, and sub-render markup. **Preserve** button roles, `aria-pressed`, hold timers, URL sync, stream cleanup, and phone validation. |
| **Map & Page Orchestrators** | [HomePage.tsx](file:///c:/Users/Dell/Desktop/safzone/src/pages/HomePage.tsx), [HeatMapScreen.tsx](file:///c:/Users/Dell/Desktop/safzone/src/pages/HeatMapScreen.tsx), [ReportIncidentPage.tsx](file:///c:/Users/Dell/Desktop/safzone/src/pages/ReportIncidentPage.tsx), [SettingsPage.tsx](file:///c:/Users/Dell/Desktop/safzone/src/pages/SettingsPage.tsx), [OnboardingPage.tsx](file:///c:/Users/Dell/Desktop/safzone/src/pages/OnboardingPage.tsx), [AreaLayer.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/heatmap/AreaLayer.tsx) | **High coupling** (async fetches, form state, Turf/Leaflet hooks) | Keep state hooks/effects/handlers intact; extract pure presentational sub-sections if needed for editorial layout composition. |

---

## 3. Screen-by-Screen UI Audit

### 3.1 Cross-Cutting Observations (Code & Live Netlify Inspection)
- **Card Monotony & Generic Borders:** Nearly every block uses `Card` (`rounded-[16px] border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]`), producing uniform stacked white/dark rectangles with weak vertical hierarchy.
- **Hardcoded Tailwind Colors in Safety UI:** [SafetyStatusCard.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/SafetyStatusCard.tsx#L14-L33) and [SafetyModePage.tsx](file:///c:/Users/Dell/Desktop/safzone/src/pages/SafetyModePage.tsx#L48-L70) hardcode `emerald-500`, `amber-400`, `red-500`, `red-600`, and `emerald-600` (`text-emerald-400` in light mode has poor legibility on subtle tinted pills!), bypassing semantic CSS tokens.
- **Typography Flatness:** Single humanist sans (`Inter`/`Tajawal`) across headlines, body copy, timestamps, badges, and buttons; visual weight relies heavily on bold/extrabold + background pills rather than typographic contrast and editorial rhythm.
- **Desktop Viewport Squeeze:** `.app-shell` caps width at `430 px` on `1280+ px` screens, wasting ~70% of desktop screen real estate, especially on the interactive `/routes` map.

---

### 3.2 Screen 1: Home (`/`)
- **Main Components:** `AppHeader` -> Greeting + quick report CTA -> `SafetyStatusCard` -> `EmergencyCard` (`EmergencyCallButton` `19` & `177`, nearest station pill, `Find Nearest Station` button) -> `InstallHintCard` (conditional) -> Route planner link card (`/routes` + `Phase 2` badge) -> Recent reports filter (`City` / `My paths`) + `ReportCard[]` -> `BottomNav`. *(Lazy sheets: `NearestStationsSheet`, `StationSheet`, `StationFlagForm`.)*
- **Layout & Hierarchy:** Vertical `gap-5` stack inside `px-4 py-5`. **Noticeable flaw:** Home has **no `<h1>` element** ([HomePage.tsx](file:///c:/Users/Dell/Desktop/safzone/src/pages/HomePage.tsx#L112-L130))—it opens with a muted `15 px` `<p>` greeting followed by an outline button, so the top of the app feels utilitarian and lacks a clear Amin editorial statement or visual focal point. Notice also `InstallHintCard`, quick report, safety card, and routes link all compete at similar card weights.
- **Colors & Controls:** Official `19`/`177` buttons pair muted `--bg-subtle` rows with bright red `19`/`177` pill badges (`EmergencyCallButton`); `EmergencyCard` places `Find nearest station` as a soft teal `secondary` button.
- **Mobile vs. Desktop:** Works cleanly on `375 px` width with zero overflow; on desktop remains narrow `430 px` column.
- **Accessibility:** Keyboard-accessible controls, `min-h-[44px]`/`52px` on primary emergency links, **but missing `<h1>` landmark heading**, and `SafetyStatusCard` hold buttons use `min-h-[36px]` (`< 44 px`), while segmented filter buttons (`City`/`Paths`) use `min-h-[38px]`.
- **Editorial Redesign Opportunities:** Give Home a distinctive **Masthead / Dispatch Header** (`<h1>`), elevate live Safety Status into a structured status ribbon, unify `19`/`177` + nearest station into a crisp **Emergency Dispatch Folio**, and turn recent incident cards into clean hairline-separated **Field Dispatches** with tabular metadata. *(Must keep `SafetyStatusCard` 800 ms hold behavior and `EmergencyCard` nearest-station trigger intact.)*

### 3.3 Screen 2: Safety Mode (`/safety`)
- **Main Components:** Title + level subtitle -> Mode Card (`Vert` / `Jaune` / `Rouge` 800 ms hold selector, contextual status panel: GPS consent/coordinates/retry UI, `tel:19` link in Red, WhatsApp per-contact `wa.me` links + copy-text fallback + honest draft disclaimers, Red camera capture interval status + `Share photos` Web Share button) -> `EmergencyContactsManager` (`CRUD` list + inline edit + add form).
- **Layout & Hierarchy:** Clean 2-block structure, but inside Yellow/Red mode, critical life-safety actions (`tel:19` at `min-h-[42px]` pill, small `38 px` WhatsApp pill links, text-only underline copy/retry/share links) share roughly equal visual emphasis with helper prose.
- **Typography & Colors:** Hardcoded `text-amber-300` / `text-emerald-400` / `bg-red-600` / `bg-emerald-600` create inconsistent contrast between Light ("Morning Linen") and Dark ("Deep Sea") modes.
- **Mobile & Accessibility:** At `375 × 812`, 3-column selector fits without overflow (`114.67 × 40 px`), **however** selector buttons (`40 px`), WhatsApp contact links (`38 px`), `tel:19` CTA (`42 px`), and contact edit/delete icon buttons (`36 px` in `EmergencyContactsManager.tsx:180,188`) fall under WCAG `44–48 px` emergency tap-target guidelines. High-stress users need unmistakable, large-target emergency controls.
- **Logic Coupling Safeguard:** **Highest sensitivity screen.** Do **not** alter `HOLD_DURATION_MS` (`800 ms`), pointer/touch/keyboard (`Enter`/`Space` `!e.repeat`) hold logic, `stopCaptureLoop`/`activeStreamsRef` cleanup, `buildWhatsAppUrl` validation, honest delivery disclaimers, or accessible `role="group"` / `aria-pressed` / `role="alert"` semantics covered by [SafetyModePage.test.tsx](file:///c:/Users/Dell/Desktop/safzone/src/pages/__tests__/SafetyModePage.test.tsx).
- **Editorial Redesign Opportunities:** Adopt a **High-Contrast Tactical Field Card**: strict semantic tokens (`--status-clear`, `--status-vigilant`, `--status-urgent`), full-width `>= 52 px` urgent `tel:19` and WhatsApp action rows, crisp tabular GPS coordinate readout band (`font-variant-numeric: tabular-nums`), explicit status LED indicator + clean camera capture log line, and zero visual clutter.

### 3.4 Screen 3: Routes & Heatmap (`/routes`)
- **Main Components:** Sticky 2-row frosted control header (`<h1>`, `Ville` `<select>`, `MapFilters` tray toggle + expandable time/recency pills) -> `AreaLayer` (400 px Leaflet + PMTiles vector basemap, choropleth GeoJSON, `ThermalOverlay` canvas, `IncidentIconsLayer`, `StationLayer` with top-start floating pill overlays `Stations`, `Incidents`, `Nearest`) -> Route Planner Card (`Planifier un itinéraire` CTA, horizontal preset route chips, warning disclaimer) -> `HeatLegend` (collapsible 5-bin ramp + station dot key) -> Lazy sheets (`AreaSheet`, `StationSheet`, `NearestStationsSheet`, `StationFlagForm`, Vaul 3-snap `Route Planner` sheet).
- **Layout, Live Bugs & Visual Friction:**
  1. `AreaLayer` fixes map height at `h-[400px]` inside a `430 px` column; on desktop and tablet this cramps cartographic exploration.
  2. In the sticky subheader ([HeatMapScreen.tsx](file:///c:/Users/Dell/Desktop/safzone/src/pages/HeatMapScreen.tsx#L322-L339)), the `Ville` `<select>` (`h-[34px]`) renders text top-aligned on Chromium (`375 × 812` live screenshot) and is `< 44 px` tall.
  3. Three map overlay pills (`topStartOverlay`) wrap/crowd over the top-left of the map beside the Leaflet ZoomControl.
  4. Horizontal route preset chips (`no-scrollbar overflow-x-auto`) visually slice `"Maârif → Hay..."` at the card edge with no scroll gradient/cue or clean grid layout.
  5. Both `HeatLegend` and Route Planner Card stack warning banners (`previewSyntheticNote`, `stagingNotPublicNote`, `unverifiedLabel`) creating text-heavy clutter below the map.
- **Accessibility:** `AreaListView` offers an alphabetical, non-ranked alternative view with color swatches, though filter pills (`36 px`) and map chips (`34 px`) are compact.
- **Editorial Redesign Opportunities:** **Cartographic Atlas Layout**—synchronizing OpenMapTiles basemap vector styles ([openMapTilesStyle.ts](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/heatmap/openMapTilesStyle.ts)) and choropleth bins ([safety.ts](file:///c:/Users/Dell/Desktop/safzone/src/constants/safety.ts)) with warm editorial paper/charcoal tones, replacing floating bloated pills with a sleek **Map Ledger Bar**, allowing taller/split-pane map canvas on desktop (`md+`), and presenting preset corridors as an indexed editorial table/list rather than clipped scrolling chips.

### 3.5 Screen 4: Report Incident (`/report`)
- **Main Components:** Step header (`<h1>` + `"Étape X sur 3"`) + 3-bar progress indicator -> Multi-step Animated Wizard (`Step 1`: 4 `role="radio"` incident-type cards with `TheftIcon`/`Lucide`; `Step 2`: `Use approx zone` button + `LocationConsentPrompt`, live search `<Input>`, autocomplete place suggestions, lazy 240 px Leaflet `ReportLocationMap` click-picker, `Use exact location` button, 2-col 5-day recent places grid; `Step 3`: 2-col `TimeBucket` selector; `Step 4`: confirmation card + 14-day retention note) -> `EmergencyBanner`.
- **Layout & Hierarchy:** Well-structured stepped progression. On mobile `375 px`, Step 2 stacks 7 stacked modules vertically (detect zone -> search input -> suggestions -> 240 px map -> exact location row -> recent places -> Back/Next), resulting in long scroll before reaching Next/Back. Also at the end of the flow, `EmergencyBanner` sits disconnected below the main card.
- **Live Observation:** Step-transition `AnimatePresence mode="wait"` caused brief overlap/persistence of Step 1 text during transition reading; `recentPlaces` uses 2-column truncation (`truncate`) that can cut Arabic/French street names sharply.
- **Accessibility:** Strong ARIA (`role="radiogroup"`, `role="radio"`, `aria-checked`, `role="alert"`, `dir="ltr"` on time ranges).
- **Editorial Redesign Opportunities:** Structured **Field Log Entry Form**—indexed step typography (`01 / Nature`, `02 / Sector`, `03 / Window`), framed 1 px map plate with crisp coordinate footer, clearer visual separation between coarse zone selection and optional map pin / GPS detection, and a concise grounded emergency footer. *(Note: UI redesign only; Stage 1 rules forbid altering underlying `submitReport` data behavior.)*

### 3.6 Screen 5: Settings (`/settings`)
- **Main Components:** `<h1>` Title -> Language selector (`fr`/`en`/`ar` stacked vertical list inside 1 `Card`) -> Theme toggle (3-col icon grid `System`/`Light`/`Dark`) -> `EmergencyContactsManager` -> Notifications `ConsentToggle` -> Privacy `ConsentToggle` + `PrivacyPolicySheet` + `Replay Onboarding` -> Data Export JSON & Delete All (`ConfirmModal`) -> Version caption.
- **Layout & Visual Friction:** Clean vertical stack, **though visually monotone**: every section uses identical spacing (`gap-5`) and boxed cards without editorial dividers or clear separation between benign preferences (theme/language), safety-critical setup (contacts), and legal/data controls (export & destructive delete). Navigating to `/settings` via [AppHeader.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/AppHeader.tsx#L32) leaves the previous `BottomNav` item active on live mobile inspection because `/settings` has no top-level bottom tab.
- **Editorial Redesign Opportunities:** **Colophon & Dossier Layout**—numbered or rule-delimited editorial sections, a crisp inline 3-up segmented language control (matching Theme row height rather than a tall 3-row box), clearer visual framing for Emergency Contacts vs. Privacy Policy & Law 09-08 Rights, and balanced mobile navigation active-state handling.

---

## 4. Proposed Editorial Brand Concept & Visual Identity

### 4.1 Brand Personality & Principles: *"Le Carnet Urbain / دليل المدينة"*
- **Character:** Think independent urban field guide + architectural civic atlas (calm, observant, dependable in distress, crafted rather than flashy). Not a newspaper (no multi-column newsprint, no serif body clutter, no retro sepia gimmick), and not a generic SaaS dashboard (no glowing glassmorphism, no bloated pill badges everywhere, no soft bubbly drop shadows).
- **Core Design Principles:**
  1. **Editorial Restraint, Emergency Clout:** Quiet warm paper/ink surfaces allow urgent safety controls (`19`, `177`, Yellow/Red alert states) to cut through immediately without visual fatigue.
  2. **Hairline Structure Over Card Boxes:** Divide sections primarily with deliberate whitespace and crisp `1 px` architectural rules (`--border-rule`), reserving framed panels for distinct interactive modules and maps.
  3. **Bilingual Typographic Parity:** French/English and Arabic headings carry equal graphic authority—never let Arabic fallback to generic system sans or break vertical rhythm.
  4. **Cartographic Precision:** Numeric telemetry (times, report counts, distances, coordinates, step indexes) strictly uses tabular numerals (`tabular-nums`) and crisp alignment.

### 4.2 Color Palette

| Role | Token Name | Light Mode (*Atelier Chalk*) | Dark Mode (*Nocturne Ink*) | Usage Rules |
|---|---|---|---|---|
| **Background Canvas** | `--bg-canvas` | `#F4F1EA` (Warm Limestone) | `#0E1316` (Charcoal Slate) | Primary app ground |
| **Desktop Outer Desk** | `--bg-desk` | `#EAE5DA` | `#090C0E` | Framing backdrop on `>= 768px` |
| **Elevated Surface** | `--bg-surface` | `#FCFBF8` (Crisp Paper) | `#151B20` | Interactive sheets, inputs, active cards |
| **Recessed Band** | `--bg-subtle` | `#E8E3D8` | `#1C242A` | Segmented wells, ledger alternating bands |
| **Primary Ink** | `--text-primary` | `#141A1E` (Harbor Ink) | `#F0ECE3` (Warm Ivory) | Headings, primary copy (`>= 12:1` contrast) |
| **Secondary Ink** | `--text-secondary` | `#465159` | `#A7B2BA` | Supporting labels, descriptions (`>= 6:1`) |
| **Muted / Meta Ink** | `--text-muted` | `#5E6972` | `#84919B` | Timestamps, indexes, footnotes (`>= 4.5:1`) |
| **Hairline Rule / Ink Rule** | `--border-subtle` / `--border-strong` | `#D7D0C3` / `#2A343B` | `#273138` / `#6F7E88` | Crisp `1 px` dividers & active input strokes |
| **Brand Primary** | `--primary` | `#0F4C54` (Deep Petrol) | `#5AC2CC` (Harbor Cyan) | Editorial accents, active map polygons, key actions |
| **Secondary Editorial Accent** | `--accent-ochre` | `#A85328` (Terracotta Ink) | `#D98559` | Index numerals, editorial callout markers (never urgent alarm) |
| **Safety Clear (Green)** | `--status-clear` | `#1C6A47` / soft `#E8F3EC` | `#5BC995` / soft `#12291E` | Normal Green safety status only |
| **Safety Vigilance (Yellow)** | `--status-vigilant` | `#8E5400` / soft `#FCF2DC` | `#F0B34D` / soft `#2B200E` | Yellow alert panel & unverified caution notices |
| **Emergency Alert (Red)** | `--alert` | `#BF2B26` (Signal Vermilion) / soft `#FCECEB` | `#DE4742` / soft `#301414` | Reserved strictly for Red Mode, `19`/`177` dialer, destructive delete |

*Note:* Separating **Safety Clear Green** (`#1C6A47`) from **Brand Primary Petrol** (`#0F4C54`) eliminates ambiguity between navigation state and live safety level.

### 4.3 Typography & Arabic Support
- **Latin Editorial Display (`--font-display-ltr`):** **Fraunces** (`@fontsource-variable/fraunces` or `@fontsource/fraunces` 600/700 — warm contemporary optical serif, used **strictly** for main page `<h1>` mastheads, onboarding titles, and feature section headers at `>= 20 px`, never for small labels or dense forms). *Fallback option if minimal bundle size is paramount:* `Instrument Serif` or `Newsreader` 500/600, or tight-tracked uppercase `Inter` + italic serif accents.
- **Latin UI & Cartography (`--font-ltr`):** Retain **Inter** (`400/500/600/700`, `tabular-nums`) for forms, navigation, map labels, buttons, and safety instructions—preserving unmatched crispness at `12–16 px`.
- **Arabic Display & UI (`--font-rtl` / `--font-display-rtl`):** Pair **IBM Plex Sans Arabic** (`400/500/600/700`, cleaner architectural stroke geometry and balanced diacritics vs. soft-rounded `Tajawal`, OR retain `Tajawal` if bundle size dictates) with **Amiri** / **Noto Naskh Arabic** *or* heavyweight `700` IBM Plex Sans Arabic for `<h1>` titles so Arabic headings match Latin editorial authority without impairing instant readability in emergencies.

### 4.4 Spatial Scale, Radii, Borders & Elevation
- **Zero decorative shadows:** Set `--shadow-card: none` in both light and dark themes; reserve subtle shadow + border only for floating map overlays and modals (`Vaul` drawer, `Toaster`).
- **Disciplined Radii:**
  - `--radius-xs: 4px` (editorial tags, swatch keys, ledger badges)
  - `--radius-sm: 6px` (buttons, inputs, segmented tabs — crisp architectural corners)
  - `--radius-md: 10px` (framed cards, map frame, emergency containers)
  - `--radius-sheet: 18px` (bottom sheets)
  - `--radius-full: 9999px` (reserved strictly for status dots, switch thumbs, and intentional map pin markers—stop turning every category badge and button into a bubble pill).
- **Spacing Rhythm:** `4 / 8 / 12 / 16 / 24 / 32 px`. Replace repetitive `16 px` padded boxes with horizontal `1 px` hairline dividers (`border-b border-[var(--border-subtle)] py-4`) inside dense lists (e.g., recent reports, contacts, settings groups).

### 4.5 Buttons, Navigation, Iconography & Graphic Details
- **Button Hierarchy:**
  - `primary`: Solid Harbor Ink (`#141A1E` text `#FCFBF8` in light; `#F0ECE3` text `#0E1316` in dark) OR Deep Petrol (`--primary`), `min-h-[48px]`, `rounded-[6px]`, sharp focus outline.
  - `outline`: Crisp `1 px` `--border-strong`, `bg-transparent`, crisp hover ink fill tint.
  - `alert`: High-contrast Signal Vermilion (`--alert`), `min-h-[48px]` (`52 px` in Red Mode), unmistakable iconography.
  - `editorial-link`: Underlined `underline-offset-4` inline action with directional `ArrowUpRight` / `ChevronRight` (`rtl:rotate-180`).
- **Navigation Concept (Mobile + Responsive Desktop):**
  - **Mobile (`< 768px`):** Clean un-frosted solid paper masthead header (`AppHeader` with crisp `1 px` bottom rule + localized section indicator) and grounded solid-surface `BottomNav` (`1 px` top rule, active indicator rendered as a crisp `2 px` top ink bar + Petrol label instead of pastel pill blobs).
  - **Tablet / Desktop (`>= 768px`):** Expand `.app-shell` cleanly up to `max-w-5xl` (`1024–1120px`) with a crisp left/start (`220px`) **Editorial Index Rail** (reusing the same route links + quick Safety Level indicator) and a spacious main reading/map canvas—ending the cramped `430 px` desktop letterbox while preserving exact single-column mobile behavior at `375 px`.
- **Iconography & Graphic Elements:**
  - `lucide-react` at uniform `strokeWidth={1.65}` for editorial calm (`2.0` on emergency action buttons); **remove decorative soft circular icon wrappers** except on map markers and status dots.
  - Editorial details: monospaced/tabular section index prefixes (`01`, `02`, `03`), `2 px` category accent rule bars (`border-s-2`), structured key-value coordinate strips, and custom-matched `openMapTilesStyle.ts` basemap palette (`#F4F1EA` ground / `#141A1E` ink roads in light; `#0E1316` ground in dark).

---

## 5. Screen Redesign Concepts

### 5.1 Home (`/`)
- **Structure:**
  1. **Editorial Masthead Block:** Proper `<h1>` (*"En route, en confiance."* / *"Safe passage across Casablanca."*) + subtle city/date dateline + direct compact **Report Incident** editorial CTA (`primary` or `outline` bar with directional arrow).
  2. **Safety Status Strip (`SafetyStatusCard`):** Architectural `1 px` bordered status instrument showing active state (`Green / Yellow / Red`), prominent current-state dot, and full `44 px+` 3-way hold selector with crisp fill progress indication (retaining all 800 ms hold semantics).
  3. **Emergency Dispatch Folio (`EmergencyCard`):** Crisp Vermilion-accented top rule + `48–52 px` two-column `19 Police` / `177 Gendarmerie` call blocks + clean inline nearest-station coordinate bar + full-width `Locate nearest station` action.
  4. **Routes & Atlas Feature Band:** Hairline-framed horizontal split card with subtle topographic rule accent, concise summary, and `-> Atlas` link.
  5. **Recent Field Dispatches:** Segmented `City / My Routes` ink-underline tabs + editorial list rows (`1 px` rule separators instead of heavy nested cards) displaying category, time window, zone stamp, and unverified status tag cleanly.

### 5.2 Safety Mode (`/safety`)
- **Design Priority:** Zero cognitive load under stress; clarity supersedes editorial ornament.
- **Structure:**
  - **Masthead:** `<h1>` Safety Mode title + crisp current status badge (`CLEAR` / `VIGILANT` / `URGENT`).
  - **Tactile 3-State Switcher:** `min-h-[48px]` tactile buttons (`Green` / `Yellow` / `Red`) using high-contrast semantic tokens and progressive hold fill bar.
  - **Yellow / Red Action Folio (when active):**
    - **Immediate Official Call (`tel:19`)** elevated to top full-width `52 px` Vermilion button (above descriptive copy).
    - **Telemetry & Consent Strip:** Crisp tabular coordinates (`33.58600, -7.63200`) or clean inline `Enable GPS` button / error + retry button (`min-h-[44px]`).
    - **Trusted Contact Dispatch Rows:** Full-width `>= 48 px` green/petrol action buttons per contact (`Open WhatsApp -> Name`) paired with clear `"Opens WhatsApp draft — does not auto-send"` hairline notice and a `44 px` `Copy Alert Text` button.
    - **Camera Evidence Strip (Red mode):** High-clarity inline status (`Idle` / `Capturing front & rear...` / `2 frames ready in memory — never auto-sent`) + `44 px` `Share Photos` action button.
  - **Emergency Contacts Section:** Indexed hairline list (`44 px` edit/delete hit targets) + crisp inline add form.

### 5.3 Routes (`/routes`)
- **Cartographic Atlas Layout:**
  - **Unified Control Header:** Clean masthead title + vertically centered `44 px` `Ville` `<select>` (`flex items-center`, explicit line-height fix) + compact `Layers & Filters` trigger bar.
  - **Map Frame (`AreaLayer`):** Full-bleed edge-to-edge width on mobile (or taller `440–620 px` side-by-side layout on `md+` desktop next to the Route Planner & Legend sidebar!), crisp `1 px` map border, **map controls moved into a neat horizontal dock bar directly above or below the map frame** so `Stations`, `Incidents`, and `Nearest` never collide with Leaflet `ZoomControl` or obscure Casablanca streets.
  - **Route Planner Folio:** Structured `Origin -> Destination` summary + 2-column stacked/grid **indexed preset corridors** (`01 Sidi Belyout -> Maârif`, etc.) instead of cropped horizontal scrolling chips.
  - **Cartographic Key (`HeatLegend`):** Stepped architectural swatch bar aligned to the refreshed Petrol/Teal choropleth scale (`HEAT_BINS`), explicit `>= 5 reports` dashed below-threshold key, and restrained `Unverified community data` footnote.

### 5.4 Report Incident (`/report`)
- **Field Entry Layout:**
  - **Editorial Stepper:** Indexed top bar (`01 Nature` · `02 Sector` · `03 Window`) with crisp `2 px` ink underline track.
  - **Step 1 (Category):** Clean `1 px`-bordered radio list rows with `2 px` left Petrol selection stripe instead of bubble padding.
  - **Step 2 (Location):** Grouped cleanly into **(a) Automatic / Search** (`Use approximate zone` + clean search box + `LocationConsentPrompt` inline card) and **(b) Interactive Map Plate** (240 px framed PMTiles map + `Use exact GPS` optional secondary action) and **(c) Recent Places** as a crisp 2-column index list without awkward ellipsis clipping where avoidable.
  - **Step 3 (Time Window) & Step 4 (Receipt):** Clean structured confirmation dossier (`Recorded locally · 14-day window`) + restrained emergency helpline footer (`44 px+` `tel:19` / `tel:177`).

### 5.5 Settings (`/settings`)
- **Dossier Layout:** Section numbers (`01 Preferences`, `02 Emergency Network`, `03 Privacy & Law 09-08`, `04 Your Data`) separated by `1 px` hairline dividers:
  - **01 Preferences:** Inline 3-column segmented switcher for Language (`FR` / `EN` / `ع`) matching the 3-column Theme bar (`System` / `Light` / `Dark`), cutting vertical bloat significantly.
  - **02 Emergency Network:** Seamless embedded `EmergencyContactsManager` with `44 px` action icons.
  - **03 Privacy & Alerts:** Clean `ConsentToggle` rows + full-width underlined `Read Privacy Policy` & `Replay Guide` links.
  - **04 Your Data:** Clear side-by-side or stacked `Export JSON` (`outline`) and `Delete All Data` (`alert`) buttons with grounded Law 09-08 copy + colophon footer. *(Note: BottomNav should also recognize `/settings` visually via the `More` indicator or header state without leaving stale tabs highlighted.)*

---

## 6. Component and Library Strategy

*Constraint reminder: Amin is a React web PWA — no React Native, Expo, or RN libraries apply.*

| Package / Tool | Current Status | Evaluation for Editorial Redesign | Verdict & Cost |
|---|---|---|---|
| **Tailwind CSS v4 (`@tailwindcss/vite`) + `@theme`** | Installed (`4.3.5`) | Handles all CSS-variable theming, logical RTL utilities (`ms-`, `ps-`, `rtl:`), `@custom-variant dark`, and responsive `md:`/`lg:` layout natively. | **Keep.** Zero new deps needed. |
| **`class-variance-authority` + `clsx` + `tailwind-merge`** | Installed (`0.7.1`, `2.1.1`, `3.7.0`) | Ideal for defining crisp editorial variants (`Button`, `Badge`, `Card`, ledger rows) in our internal UI kit. | **Keep.** Zero new deps needed. |
| **Radix UI (`dialog`, `switch`, `checkbox`, `tabs`, `visually-hidden`)** | Partially installed (only `switch` imported directly; `vaul` wraps `dialog`) | Already available in `package.json`; `@radix-ui/react-tabs` can cleanly power segmented tabs/filters if needed without adding dependencies. No need to add `@radix-ui/react-select` unless custom select dropdown styling proves insufficient on styled native `<select>`. | **Keep existing subset.** Do not bloat with unused primitives. |
| **shadcn/ui patterns** | Not initialized as CLI; bespoke `src/components/ui/*` exists | Adopting **copy-paste shadcn/CVA structural discipline** inside `src/components/ui/` fits well, but installing a full component suite is unnecessary and often brings generic SaaS styling we want to avoid. | **Use code pattern only** (no wholesale UI kit import). |
| **`vaul` & `sonner`** | Installed (`1.1.2`, `2.0.8`) | `vaul` bottom sheets and `sonner` toasts already integrate cleanly with RTL and `AppToaster`. Just update theme CSS styles/tokens. | **Keep.** |
| **`lucide-react`** | Installed (`1.73.0`) | Full coverage (`ArrowRight`, `ArrowUpRight`, `Compass`, `MapPin`, `Shield`, etc.) with clean stroke weight parameterization (`strokeWidth={1.65}`). Keep `TheftIcon.tsx` matched to same stroke metrics. | **Keep.** |
| **`motion`** | Installed (`14.14.0`, `LazyMotion` `domAnimation`) | Already lightweight and wired to `MotionConfig reducedMotion="user"`. Trim step-transition opacity dips for crisper editorial snapping (`duration: 0.14s` or subtle `opacity`). | **Keep.** |
| **Display & Arabic Typography (`@fontsource/*`)** | `inter` & `tajawal` installed (~`190 KB` WOFF2 precached) | Adding 1 Latin display font (e.g., `@fontsource/fraunces` or `@fontsource/newsreader` subsets 600/700, `~35–55 KB` WOFF2) and upgrading/pairing Arabic (`@fontsource/ibm-plex-sans-arabic` 400/500/600/700, replacing or complementing `tajawal`) delivers genuine editorial character offline in Workbox precache with low bundle cost. | **Optional curated addition** (only after verifying exact WOFF2 precache size stays `< 2.0 MiB` budget). |

**Bottom Line:** Existing dependencies already cover 95%+ of the redesign cleanly. Avoid heavy UI frameworks (MUI, Chakra, AntD, Tailwind UI templates). At most, evaluate 1–2 curated `@fontsource/*` packages for display typography.

---

## 7. Implementation Plan, Dependencies & Safeguards

### 7.1 Phased Implementation Sequence
1. **Stage 1 — Repository Protection & Branch Setup** *(No code edits)*
   - Preserve uncommitted Tasks 002–004 work + `netlify.toml` via clean verified commits on `staging` (keeping `coverage/` untracked/gitignored).
   - Create isolated branch `experiment/editorial-redesign` from committed `staging` HEAD.
2. **Stage 2 — Visual Design Spec & Token Contrast Verification** *(Depends on Stage 1)*
   - Lock exact hex tokens (`Atelier Chalk` light / `Nocturne Ink` dark), typography scale, and semantic safety ramp; update `scripts/contrast_check.ts` to assert WCAG `>= 4.5:1` across text, safety controls, and map bins.
3. **Stage 3 — Global Tokens, Typography & Map Palette Sync** *(Depends on Stage 2)*
   - Update `src/styles/tokens.css`, `src/styles/global.css`, `src/main.tsx` (font imports), `index.html` (`meta[name="theme-color"]`), `src/constants/safety.ts`, and `src/components/domain/heatmap/openMapTilesStyle.ts`.
   - Rebuild base primitives in `src/components/ui/` (`Button`, `Card`, `Badge`, `Input`, `BottomSheet`, `AppToaster`, `Skeleton`) and `ReportCard`, `EmptyState`, `ConsentToggle`.
4. **Stage 4 — Application Shell & Responsive Navigation** *(Depends on Stage 3)*
   - Redesign `AppHeader` (editorial masthead) and `BottomNav` (crisp bottom dock on mobile + responsive start-aligned desktop index rail at `md+`, fixing active highlight state when navigating to `/settings`).
5. **Stage 5 — Home Screen Redesign** *(Depends on Stages 3 & 4)*
   - Add semantic `<h1>` masthead dispatch, integrate `SafetyStatusCard`, `EmergencyCard`, route atlas teaser, and hairline-ruled recent field dispatches.
6. **Stage 6 — Safety Mode Redesign** *(Depends on Stages 3 & 4)*
   - Replace hardcoded Tailwind emerald/amber/red classes in `SafetyStatusCard.tsx` and `SafetyModePage.tsx` with semantic tokens; raise emergency interactive targets (`tel:19`, WhatsApp contact buttons, hold pills, `EmergencyContactsManager` edit/delete) to `>= 44–52 px` while keeping every hold guard, stream lifecycle, and test selector intact.
7. **Stage 7 — Routes & Cartographic Atlas Redesign** *(Depends on Stages 3 & 4)*
   - Dock map filter/layer controls cleanly above/outside Leaflet `ZoomControl`, fix `Ville` `<select>` alignment (`44 px`), expand desktop split-pane map/planner grid, replace horizontal clipped route preset chips with clean indexed rows, and align `HeatLegend` / `AreaSheet` / `StationSheet` to the editorial system.
8. **Stage 8 — Report Incident Redesign** *(Depends on Stages 3 & 4)*
   - Refine 3-step editorial index header, clean step transition timing (no ghostly double-step fade), framed `ReportLocationMap`, clearer location-consent callout, and structured confirmation dossier.
9. **Stage 9 — Settings & Onboarding Alignment** *(Depends on Stages 3 & 4)*
   - Organize Settings into numbered editorial dossier sections (`01`–`04`) with compact segmented language/theme selectors and update `OnboardingPage.tsx` illustrations/cards cleanly without step opacity stalls.
10. **Stage 10 — Responsive, Accessibility & Regression Verification** *(Depends on Stages 5–9)*
    - Run `npm test`, `npm run test:coverage`, `npm run check:i18n`, `npm run build`, contrast checks, and Playwright/browser QA across `375 × 812` & `1280 × 800`, Light & Dark, `fr`/`en`/`ar` (RTL), verifying zero broken tests and offline Workbox precache integrity.

### 7.2 Keeping the Redesign Separate from `staging`
- **Never commit redesign experiments onto `staging`.** Keep all visual work strictly on `experiment/editorial-redesign`.
- Do not mix backend/privacy remediation fixes (Task 005 findings like `AUD-P0-01` or `netlify.toml` headers) into visual commits—apply functional/deployment fixes on `staging` (or dedicated fix branches) and merge forward cleanly if desired.
- If the editorial experiment is approved after Stage 10, review via PR diff (`staging..experiment/editorial-redesign`); if rejected, delete/archive the branch cleanly with zero risk to the working baseline.

### 7.3 Key Risks & Regression Safeguards
1. **Emergency Control Usability Regression:** Redesigning `SafetyModePage` or `SafetyStatusCard` could accidentally drop `aria-pressed`, `onPointerLeave`/`onKeyDown`/`!e.repeat` handlers, or shrink touch targets.
   - *Safeguard:* Keep `SafetyModePage.test.tsx` green after Stage 3 and Stage 6; verify `>= 44 px` minimum bounds and `>= 4.5:1` contrast in both Light and Dark themes.
2. **Arabic RTL & Typographic Overflow:** Editorial display fonts can clip diacritics or stretch narrow `375 px` headers.
   - *Safeguard:* Test every changed screen in `ar` (`dir="rtl"`), keep logical properties (`ms-`, `pe-`, `text-start`, `rtl:rotate-180`), and verify zero horizontal overflow.
3. **Leaflet CSS & Z-Index Collisions:** Styling `.leaflet-*` or sticky headers alongside `Vaul` sheets can trap clicks or obscure map controls.
   - *Safeguard:* Preserve `isolate z-0` around map containers, maintain `z-30` header/nav vs. `z-40`/`z-50` drawer layers, and remove competing overlays from `ZoomControl` corners.
4. **Bundle / Offline PWA Precache Bloat:** Over-importing Fontsource weights increases SW install payload beyond `1.6 MiB`.
   - *Safeguard:* Import only required weights (`400`, `600`, `700`) and subsets (`latin`, `latin-ext`, `arabic`) and inspect `vite-plugin-pwa` build size after Stage 3.

---

## 8. Recommended Next Task

**Next Task:** **Stage 2 & 3 Readiness — Repository Preservation + Editorial Design Tokens & UI Primitive Foundation (on `experiment/editorial-redesign`)**

Before editing a single CSS or TSX line:
1. Verify and cleanly commit the pending `staging` baseline (Tasks 002–004 + `netlify.toml`, ignoring `coverage/`), then check out `experiment/editorial-redesign`.
2. Finalize the concrete CSS token values in `tokens.css` (plus Fraunces / Inter / IBM Plex Sans Arabic typography weights and updated `HEAT_BINS` + `openMapTilesStyle.ts`), refactor `src/components/ui/*` primitives (`Button`, `Card`, `Badge`, `Input`, `BottomSheet`), and establish the responsive editorial `AppHeader` + `BottomNav` shell—verifying `npm test`, `npm run check:i18n`, `npm run build`, and contrast ratios before touching individual feature pages.
