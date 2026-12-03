# AMIN PWA — App Layout & UX Brief for External Redesign

> **Purpose:** This document provides a complete structural, functional, and visual inventory of the **AMIN** (`amin-pwa`) codebase so an external UI/UX designer can create a tailored visual redesign blueprint without reading raw source code.

---

## 1. App Overview & Technical Constraints

- **App Purpose & Target Users:**  
  AMIN is a privacy-first, mobile-first community safety and situational awareness Progressive Web App (PWA) built for residents and commuters in Morocco (with Casablanca as the primary map dataset and Casablanca, Rabat, and Marrakech as preview cities). Users can check neighborhood safety heatmaps, view nearby police stations and essential POIs, submit anonymous incident reports (with quantized/approximate location), and activate a 3-tier personal Safety Mode (Green / Yellow / Red) with quick emergency contact sharing and dual-camera capture.

- **Platform & Framework:**  
  - **Web / PWA:** React 18 (`^18.3.1`), TypeScript (`^7.0.2`), Vite (`^8.3.8`) with `vite-plugin-pwa` (`^2.0.0`) and `react-router-dom` (`^7.18.7`).
  - **Viewport Shell:** Mobile-first single-column shell (`max-width: 430px`, centered on desktop with `1px` side borders and elevated shadow at `>= 480px`).

- **Current Styling & UI Stack:**  
  - **CSS Framework:** Tailwind CSS v4 (`@tailwindcss/vite` `^4.3.5`, `tailwindcss` `^4.3.5`), `tw-animate-css` (`1.4.0`), `clsx` (`^2.1.1`), `tailwind-merge` (`3.7.0`), `class-variance-authority` (`0.7.1`).
  - **Component Primitives:** Radix UI (`@radix-ui/react-dialog`, `@radix-ui/react-tabs`, `@radix-ui/react-checkbox`, `@radix-ui/react-switch`, `@radix-ui/react-visually-hidden`), `vaul` (`^1.1.2` for bottom sheets/drawers), `sonner` (`^2.0.8` for toasts).
  - **Icon Pack:** `lucide-react` (`1.73.0`) + 1 custom SVG icon (`TheftIcon.tsx`).
  - **Animation:** `motion` (`14.14.0`, using `LazyMotion` + `domAnimation` and `MotionConfig reducedMotion="user"`).
  - **Mapping & Geospatial:** `leaflet` (`1.9.4`), `react-leaflet` (`4.2.1`), `leaflet.markercluster` (`1.5.3`), `pmtiles` (`4.5.0`), `protomaps-leaflet` (`5.1.0`), `@turf/turf` (`7.4.0`), `d3-scale` (`4.0.3`), `d3-interpolate` (`3.0.2`).

- **Localization & Theme Support:**  
  - **Languages:** French (`fr`, default/reference), English (`en`), and Arabic (`ar`). On very first launch before any explicit choice is stored, a dedicated **First-Launch Language Gate** (`FirstLaunchLanguageGate`) pre-selects from `navigator.languages` and lets the user preview and confirm their language before entering onboarding/dashboard.
  - **RTL Support:** Full RTL layout mirroring when `language === 'ar'` (`dir="rtl"`, `letter-spacing: 0 !important`, `.rtl-mirror` utility, `Tajawal` font for RTL vs. `Inter` for LTR).
  - **Theme Support:** 3-way theme selector (`system`, `light`, `dark`) persisted in local storage and applied via `data-theme="light" | "dark"` on `<html>`, plus dynamic `<meta name="theme-color">` (`#0E5A63` light / `#0D151A` dark).

---

## 2. Navigation & Information Architecture

### Entry Gates & Route Map
- **Gate 0 (Pre-Route):** If `!languageChosen`, `AppShellRoutes` renders `FirstLaunchLanguageGate` full-screen (no `AppHeader`, no `BottomNav`).
- `/onboarding` → **Onboarding & Consent Flow** (5-step flow; renders `AppHeader` without the tour button, hides `BottomNav`; first-time users on `/` are redirected here until `onboarding_completed` is true).
- `/` → **Home Dashboard** (`HomePage`).
- `/routes` → **Safety Heat Map & Itineraries** (`HeatMapScreen`).
  - `/zones` and `/map` → Redirect to `/routes`.
- `/report` → **Report an Incident** (`ReportIncidentPage`, supports optional query params `?areaType=street|neighborhood&areaId=...&zoneId=...`).
- `/safety` → **Safety Mode** (`SafetyModePage`, supports optional `?level=green|yellow|red` and navigation state).
- `/settings` → **Settings & Privacy** (`SettingsPage`).
- `*` → Redirects to `/`.

### Primary Navigation Pattern
- **Persistent Top App Bar (`AppHeader`):** Sticky glassmorphic header (`min-h-[58px]`) with:
  - Left: Brand mark (teal rounded square with `Shield` icon) + App Name (`AMIN`), tapping navigates to `/`.
  - Right: Two circular `44x44px` icon buttons:
    1. **Guided Tour Trigger (`HelpCircle`):** Starts the interactive 8-step `SpotlightTour` (hidden on `/onboarding`).
    2. **Settings (`Settings`):** Toggles between `/settings` and `/` (`data-tour="user-settings"`).
- **Persistent Bottom Navigation (`BottomNav`):** Fixed bottom bar (`max-w-[430px]`, rounded top corners `20px`, glassmorphic background, hidden on `/onboarding`) with a **5-column grid**:
  1. **Home** (`/`, `Home` icon)
  2. **Map / Routes** (`/routes`, `Compass` icon)
  3. **Report** (`/report`, `Flag` icon)
  4. **Safety** (`/safety`, `ShieldAlert` icon)
  5. **More Menu** (`Menu` icon button) → Opens a `BottomSheet` drawer containing 3 secondary actions: **Settings** (`/settings`), **Replay Onboarding** (`/onboarding`), and **Take a tour** (`tour.startTour()`).

### Global Overlays
- **Interactive Spotlight Tour (`SpotlightTour` + `TourContext`):** Portal overlay mounted globally. Auto-launches once on first arrival at `/` after onboarding completes, or on demand from `AppHeader`, `BottomNav` ("More"), or `SettingsPage`. Renders a dark SVG backdrop (`rgba(7, 20, 26, 0.72)`) with a rounded spotlight cutout + glowing teal ring around `[data-tour="..."]` targets and a positioned popover (`max-width: 360px`) that walks users across 8 cross-route steps (`/`, `/routes`, `/report`, `/safety`).
- **Toast System (`AppToaster` + `UrgentToastFallbackBanner`):** Lazy-loaded `sonner` toaster with an accessible `role="alert"` fallback banner pinned below the header if urgent toasts fire before `sonner` mounts.
- **Bottom Sheets (`vaul` / `BottomSheet`):** Used across screens for Privacy Policy, Nearest Police Stations, Station Details, Station Flagging, Area/Neighborhood Details, Route Planner, POI Details, POI Layer Drawer, and the `BottomNav` "More" menu.
- **Confirmation Modals (`ConfirmModal`):** Radix Dialog modal for destructive actions (e.g., Delete All Data in Settings).

---

## 3. Screen-by-Screen Layout Breakdown

### 0. First-Launch Language Gate (Pre-route when `!languageChosen`)
- **Primary Goal:** Let first-time users pick French, English, or Arabic with live UI/direction preview before entering onboarding.
- **Visual Hierarchy (Top to Bottom):**
  1. **Brand & Locale Pill Header:** `Shield` logo + `AMIN` wordmark on the left; `Globe` badge (`FR · EN · ع`) on the right.
  2. **Prompt Header:** Large title (`Choose your language`) + subtitle.
  3. **Language Radio Stack (`role="radiogroup"`):** 3 full-width `68px`-tall cards (`Français` / `Continuer en français` / `FR`, `English` / `Continue in English` / `EN`, `العربية` / `المتابعة بالعربية` / `ع` with per-card `dir`), each showing a short-code square badge, native title + caption, and check circle. Tapping immediately previews the language & RTL/LTR direction.
  4. **Primary Bottom CTA:** Full-width `Continue` button (`ChevronRight`, mirrored in RTL).
- **UI States:** Active selection ring/elevation; submitting disabled state.

### 1. Onboarding & Consent Flow (`/onboarding`)
- **Primary Goal:** Introduce AMIN's privacy-first community safety model, obtain optional location consent, and let the user optionally add emergency contacts before entering the app.
- **Shell Note:** `AppHeader` remains visible (without the tour button); `BottomNav` is hidden on this route.
- **Visual Hierarchy (Top to Bottom):**
  1. Top bar: Step indicator (`Step X of 5`) + `Skip to consent` button (visible on steps 1–3, jumps to Step 4).
  2. Progress dots bar (5 pill/dot indicators).
  3. Animated slide card (`AnimatePresence` horizontal slide):
     - Geometric SVG brand illustration (`h-32`) with centered `ActiveIcon` (`MapPin`, `Compass`, `EyeOff`, `ShieldCheck`, `Users`).
     - Steps 1–2: Title, body copy, and teal-soft highlight `Card`.
     - Step 3: Title, body copy, and "What AMIN is NOT" bulleted `Card`.
     - Step 4: `ConsentToggle` card for approximate location, conditional note when off, and "Read Privacy Policy" link (opens `PrivacyPolicySheet`).
     - Step 5: `EmergencyContactsManager` (`compact` mode) to add/remove trusted contacts.
  4. Bottom action bar: `Back` button (Steps 2–5) + `Next` / `Start` primary CTA.
- **UI States:** Saving/disabled state on final CTA; animated directional slide transitions (`rtl`/`ltr`).

### 2. Home Dashboard (`/`)
- **Primary Goal:** Give users immediate access to incident reporting, personal safety status, emergency numbers, nearest police stations, and recent local reports.
- **Visual Hierarchy (Top to Bottom):**
  1. Time-of-day greeting (`Good morning / afternoon / evening`).
  2. **Hero Quick-Report Card (`data-tour="quick-report"`):** Teal gradient (`--hero-gradient`) card with title, short description, `Flag` icon badge, and full-width white CTA button (`Report an incident` → `/report`).
  3. **Safety Status Card (`SafetyStatusCard`):** Compact card with active status dot + link to `/safety` (when Yellow/Red), 3-column press-and-hold selector (`Green` / `Yellow` / `Red`) with animated pulse hold fill, and hold-to-activate hint.
  4. **Emergency Card (`EmergencyCard`, `data-tour="emergency-help"`):** Header with `ShieldAlert` icon, stacked one-tap `tel:` call rows (`19` Police, `177` Gendarmerie), live nearest-police-station distance chip (when location consent is active), and full-width `Find nearest station` button (opens `NearestStationsSheet`).
  5. **PWA Install Hint (`InstallHintCard`):** Conditional, dismissible banner shown only when `beforeinstallprompt` fires and the user hasn't dismissed it.
  6. **Map & Itineraries Quick Link Card:** Full-width card linking to `/routes` with `Compass` icon, title, `Phase 2` badge, subtitle, and chevron.
  7. **Recent Reports Near You Section:**
     - Section header + `View map` link (`/routes`).
     - Segmented 2-tab filter (`data-tour="reports-filter"`): `City` (showing detected city name) vs. `My Paths` (based on recently planned route zones).
     - Vertical list of up to 3 `ReportCard` items (incident type icon & title, time bucket, relative timestamp, and `ZoneBadge`).
- **UI States:** Loading skeleton (`LoadingListSkeleton`), error state with retry (`ErrorState`), empty state (`EmptyState` — distinct copy for empty paths with `Plan a route` CTA vs. empty city reports), and lazy-loaded station sheets (`NearestStationsSheet`, `StationSheet`, `StationFlagForm`).

### 3. Safety Heat Map & Itineraries (`/routes`)
- **Primary Goal:** Explore neighborhood-level safety density on an interactive map or ranked list, inspect police stations and nearby POIs, and preview traversed zones along planned routes.
- **Visual Hierarchy (Top to Bottom):**
  1. **Sticky 2-Row Frosted Header (~98px, `data-tour="routes-controls"`, pinned below `AppHeader`):**
     - **Row 1:** Screen title (`Routes`), City dropdown `<select>` (`Casablanca`, `Rabat`, `Marrakech`), and `Map` / `List` segmented pill toggle (Casablanca only).
     - **Row 2 (`MapFilters`, Casablanca only):** Neighborhoods layer toggle pill + expandable Filters summary pill (`window` + `time`) that toggles an inline tray with Time-of-day pills (`All`, `Morning`, `Afternoon`, `Evening`, `Night`) and Recency window pills (`7d`, `30d`, `90d`).
  2. **Main Canvas (Map or List):**
     - **Non-Casablanca Cities:** Shows a `casablanca-only-empty` `EmptyState` with a `Back to Casablanca` CTA.
     - **Offline Warning Banner:** Conditional `WifiOff` warning card if tiles fail or device is offline without cached basemap.
     - **Map View (`AreaLayer`):** Interactive Leaflet + PMTiles basemap (`PmtilesBasemapLayer`) with choropleth neighborhoods, `ThermalOverlay`, optional `IncidentIconsLayer`, clustered `StationLayer`, optional `PoiMarkersLayer`, and **4 floating top-start pill buttons** (`POI layers`, `Stations`, `Incidents`, `Nearest stations`).
     - **List View (`AreaListView`):** `Nearest stations` pill button + scrollable list of neighborhoods with report counts/badges.
  3. **Below Map/List Stack:**
     - **Route Planner Card (`data-tour="routes-planner"`):** Full-width primary `Plan route` button (opens 3-snap-point route planner `BottomSheet`), conditional clear `X` button when a route is active, and wrap-list of frequent preset route pills (`Origin → Destination`).
     - **Cached Stations Offline Banner:** Conditional warning card (when Stations layer is on & loaded from cache) embedding compact `EmergencyNumbers` (`19` & `177`).
     - **Collapsible Heat Legend (`HeatLegend`):** Synthetic-preview & busy-streets notes, expandable 5-step color scale (`HEAT_BINS`), below-threshold dashed swatch, station type color dots (`DGSN`, `Gendarmerie`, `Unknown`), and OSM disclaimers.
     - **Missing Station Link:** Centered `Report missing station` link (visible when Stations layer is active).
- **Interactive Sheets & Drawers:**
  - `AreaSheet` (tapped neighborhood): Parent badge, `ThresholdNotice` (if below minimum reports) OR report count + relative time, 2x2 time-of-day progress bars, incident-type horizontal bars, user's own local reports in that area, and `Report here` CTA (navigates to `/report` pre-filled).
  - **Route Planner `BottomSheet`** (`snapPoints: ['160px', 0.5, 0.9]`): Warning disclaimer, 2-column Origin/Destination `<select>` form, `Plan` / `Clear` buttons, and `Traversed Zones` numbered cards with estimated walk-time badge, advisory note, and report count or below-threshold badge.
  - `NearestStationsSheet`, `StationSheet` (type/city badges, opening hours, `tel:` call button, Google Maps directions link, `Report problem` CTA), `StationFlagForm`, `PoiDrawer` (hospital/mosque/church toggles + list), and `PoiSheet`.
- **UI States:** Loading skeletons (`Skeleton` grid + `370px` map placeholder), offline/cached data banners, `ErrorState` with retry, and `EmptyState` for non-Casablanca preview cities.

### 4. Report an Incident (`/report`)
- **Primary Goal:** Submit an anonymous, privacy-preserving incident report in 3 guided input steps followed by a confirmation view.
- **Visual Hierarchy (Top to Bottom, wrapped in `data-tour="report-wizard"`):**
  1. **Header & Progress (Steps 1–3):** Page title (`Report an incident`), `Step X of 3` pill badge, and 3-segment progress bar.
  2. **Step 1 — Incident Type:** Heading/subtitle, 4 full-width radio cards (`Theft` with `TheftIcon`, `Harassment` with `ShieldAlert`, `Suspicious Activity` with `Eye`, `Other` with `AlertCircle` — each with icon, bold title, and description), and `Next` CTA.
  3. **Step 2 — Location:**
     - Conditional pre-selected street banner (when navigated from `/routes`).
     - `Use approximate area` secondary button (triggers inline `LocationConsentPrompt` card if consent is not yet granted).
     - Search `Input` (`Search` icon) + live place suggestions dropdown.
     - Dynamic `ReportLocationMap` (`240px` height) supporting tap-to-pick coordinates.
     - `Use exact location` outline button + conditional `Cancel` exact location link.
     - `Recent places passed in the last 5 days` 2-column radio grid (or empty info card).
     - `Back` + `Next` buttons.
  4. **Step 3 — Time Bucket:** Heading/subtitle, `Time` label with `Clock` icon, 2x2 radio grid (`Morning`, `Afternoon`, `Evening`, `Night` with LTR time ranges — no free-text note field), and `Back` + `Submit` buttons.
  5. **Step 4 (Post-Submit Confirmation):** Success `Card` (`CheckCircle2`, confirmation title, body, and data retention note) + `Done` (`/`) and `Report another` CTAs.
  6. **Persistent Footer (`EmergencyBanner`):** Alert-tinted reminder card with one-tap `19` and `177` call buttons.
- **UI States:** Inline validation alerts, GPS detecting states, `RateLimitError` toast handling, loading skeleton, and pre-filled area/street state via URL params.

### 5. Safety Mode (`/safety`)
- **Primary Goal:** Activate and manage the 3-tier personal safety state (`Green`, `Yellow`, `Red`), share live/last-known GPS coordinates with trusted contacts via WhatsApp, and capture periodic dual-camera evidence frames in `Red` mode.
- **Visual Hierarchy (Top to Bottom):**
  1. **Header:** Screen title (`Safety Status`) + active level subtitle.
  2. **Unified Status & Action `Card` (`data-tour="safety-controls"`):**
     - 3-column `green` / `yellow` / `red` selector using **press-and-hold** activation (`useSafetyHold`) with pulsing progress fill and hint caption.
     - **Green State:** Short reassurance description text.
     - **Yellow / Red Active Panel:**
       - Level description with `ShieldAlert` icon.
       - **GPS Status Box:** Shows pending text, `consent_required` inline `Allow` button, error message with `Retry` button, or lat/lng coordinates + inaccuracy warning.
       - **Call Police (`Red` mode only):** Pill `tel:19` link button + desktop fallback note.
       - **WhatsApp Draft Workflow:** Explanatory note, warning alert if 0 contacts exist, or per-contact green WhatsApp pill links (`Open WhatsApp for [Name]`) with "opened" confirmation hint, plus `Copy message` / `Copied` button.
       - **Camera Capture Status (`Red` mode only):** Capturing/90-second-interval status row, `Share photos (N)` button (uses Web Share API when frames are captured; no photo thumbnail grid is displayed), `cameraNoAutoSendNote`, and permission/unsupported/partial/unavailable alerts.
  3. **Emergency Contacts Section:** Section heading + `EmergencyContactsManager` card to add, edit, or delete trusted contacts.
- **UI States:** Press-and-hold visual feedback, GPS consent/error/inaccurate states, WhatsApp link-opened state, copied-to-clipboard state, and camera `idle`/`capturing`/`ready`/`partial`/`denied`/`unsupported`/`failed` states.

### 6. Settings & Privacy (`/settings`)
- **Primary Goal:** Configure language, theme, emergency contacts, notification preferences, privacy/location consent, launch the guided tour, and export or delete personal data.
- **Visual Hierarchy (Top to Bottom):**
  1. Page Title (`Settings`).
  2. **Language Selector:** Heading (`Globe` icon) + 3-column `Card` (`Français` / `FR`, `English` / `EN`, `العربية` / `AR`).
  3. **Theme Selector:** Heading + 3-column `Card` (`System`, `Light`, `Dark` with `Monitor`/`Sun`/`Moon` icons).
  4. **Emergency Contacts:** Heading (`Users` icon) + `EmergencyContactsManager`.
  5. **Notification Preferences:** Heading + `ConsentToggle` for `zone_updates`.
  6. **Privacy & Consent:** Heading (`ShieldCheck` icon) + `location_consent` `ConsentToggle` + 3 stacked action buttons:
     - `View Privacy Policy` (outline → `PrivacyPolicySheet`)
     - `Take a tour` (secondary, `HelpCircle` icon → launches `SpotlightTour`)
     - `Replay Onboarding` (ghost → `/onboarding`)
  7. **Data Export & Delete:** Heading + `Card` with `Export My Data` secondary button (downloads JSON) + description, divider, and `Delete All Data` alert button (opens `ConfirmModal`) + description.
  8. **Footer:** Centered app version label.
- **UI States:** Active language/theme highlight, `ConfirmModal` busy/loading state, and success toasts on export/deletion.

---

## 4. Reusable Component Inventory

### UI Primitives (`src/components/ui/`)
- `Button`: `cva`-styled button (`primary`, `secondary`, `outline`, `ghost`, `alert`; sizes `sm`, `md`, `lg`, `40px`–`52px` min height; `fullWidth`). Used across all 6 screens, `FirstLaunchLanguageGate`, `SpotlightTour`, and sheets.
- `Card`: Surface container with `--bg-surface`, `--border-subtle`, `--radius-lg`, `18px` padding, and optional `elevated` shadow. Used in `OnboardingPage`, `HomePage`, `HeatMapScreen`, `ReportIncidentPage`, `SafetyModePage`, `SettingsPage`, and domain cards.
- `Badge`: Pill label (`neutral`, `primary`, `warning`, `alert`, `success`). Used in `HomePage`, `HeatMapScreen` (route sheet), `ZoneBadge`, `AreaSheet`, `AreaListView`, `StationSheet`, `NearestStationsSheet`, and `PoiSheet`.
- `Input`: Styled text/search input with optional label and error message. Used in `ReportIncidentPage` (location search) and `EmergencyContactsManager`.
- `BottomSheet`: `vaul`-based drawer/sheet with drag handle, optional snap points, and accessible title/description. Used in `BottomNav` ("More" menu), `HeatMapScreen` (Route Planner), `PrivacyPolicySheet`, `AreaSheet`, `PoiDrawer`, `PoiSheet`, `StationSheet`, `NearestStationsSheet`, and `StationFlagForm`.
- `ConfirmModal`: Radix Dialog confirmation modal. Used in `SettingsPage` (Delete All Data).
- `Skeleton`: Animated loading placeholder blocks. Used in `LoadingListSkeleton` and `HeatMapScreen`.
- `Toast` / `AppToaster`: Lazy-loaded `sonner` toaster + `UrgentToastFallbackBanner`. Mounted globally in `App.tsx`; triggered in `ReportIncidentPage` and `SettingsPage`.
- `TheftIcon`: Custom SVG icon for theft incidents. Used in `ReportIncidentPage` and `ReportCard`.

### Domain Components (`src/components/domain/`)
- **Navigation, Onboarding & Guided Tour:**
  - `AppHeader`: Global sticky top bar (`App.tsx`).
  - `BottomNav`: Global bottom tab bar + "More" drawer (`App.tsx`, hidden on `/onboarding`).
  - `FirstLaunchLanguageGate`: Full-screen initial language picker (`App.tsx` when `!languageChosen`).
  - `SpotlightTour`: 8-step cross-route SVG spotlight + popover overlay (`App.tsx` via `TourContext`).
- **Safety & Emergency:**
  - `SafetyStatusCard`: Compact 3-tier hold-to-activate status selector (`HomePage`).
  - `EmergencyButton.tsx`: Exports `EmergencyCallButton` (used in `EmergencyCard` & `EmergencyNumbers`), `EmergencyCard` (`HomePage`), and `EmergencyBanner` (`ReportIncidentPage`).
  - `EmergencyNumbers`: Compact `19`/`177` call strip (`HeatMapScreen` offline banner, `StationSheet`, `NearestStationsSheet`).
  - `EmergencyContactsManager`: Add/edit/delete trusted WhatsApp contacts (`OnboardingPage`, `SafetyModePage`, `SettingsPage`).
- **Reports & Zones:**
  - `ReportCard`: Incident summary card (`HomePage`).
  - `ReportLocationMap`: Interactive Leaflet pin-picker (`ReportIncidentPage` Step 2).
  - `ZoneBadge`: Neighborhood/city pill (`ReportCard`).
- **Consent & PWA:**
  - `ConsentToggle`: Accessible Radix switch card (`OnboardingPage`, `SettingsPage`).
  - `LocationConsentPrompt`: Inline location-consent prompt card (`ReportIncidentPage`).
  - `PrivacyPolicySheet`: Privacy policy `BottomSheet` (`OnboardingPage`, `SettingsPage`).
  - `InstallHintCard`: Dismissible PWA install prompt (`HomePage`).
- **Feedback States (`EmptyState.tsx`):** `EmptyState` (`HomePage`, `HeatMapScreen`), `ErrorState` (`HomePage`, `HeatMapScreen`, `ReportIncidentPage`), `LoadingListSkeleton` (`App.tsx`, `HomePage`, `ReportIncidentPage`).
- **Heatmap & Stations (`heatmap/`, `stations/`):**
  - `AreaLayer` (Leaflet map + `PmtilesBasemapLayer`, `ThermalOverlay`, `IncidentIconsLayer`, `StationLayer`), `AreaListView`, `AreaSheet` (includes `ThresholdNotice`), `HeatLegend`, `MapFilters` (`HeatMapScreen`).
  - `PoiDrawer`, `PoiMarkersLayer`, `PoiSheet` (`HeatMapScreen` Casablanca POIs).
  - `NearestStationsSheet`, `StationSheet`, `StationFlagForm` (`HomePage`, `HeatMapScreen`), plus `StationMarker` (used inside `StationLayer`).

---

## 5. Existing Visual Assets & Pain Points

### Color Tokens & Typography (`src/styles/tokens.css`, `src/styles/global.css`)
- **Fonts:** `Inter` (LTR) and `Tajawal` (RTL), loaded via `@fontsource/inter` and `@fontsource/tajawal`.
- **Light Mode ("Morning Linen"):**
  - Canvas: `#F3F6F7`, Desk: `#E8F4F5`, Surface: `#FFFFFF`, Subtle: `#EAE7DF`
  - Primary Teal: `#0E5A63` (`--teal-700`), Hover: `#0A434A` (`--teal-800`), Soft: `#E8F4F5`
  - Semantic Statuses: Clear (`#047857`), Vigilant (`#B45309`), Alert/Emergency (`#BD3B33`)
- **Dark Mode ("Deep Sea"):**
  - Canvas: `#0D151A`, Desk: `#080E12`, Surface: `#142028`, Elevated: `#1A2933`
  - Primary Teal: `#52C2CE` (`--teal-400`), Clear: `#34D399`, Vigilant: `#FBBF24`, Alert: `#C7433A`
- **Radii:** `10px` (`sm`), `14px` (`md`), `20px` (`lg`), `24px` (`sheet`), `9999px` (`full`).

### Existing Media & Icons (`public/`)
- PWA icons & favicons: `favicon.ico`, `favicon.svg`, `apple-touch-icon-180x180.png`, `pwa-64x64.png`, `pwa-192x192.png`, `pwa-512x512.png`, `maskable-icon-512x512.png`.
- Offline basemap & POI data: `casablanca-v1.pmtiles`, `pois.json`.
- Inline geometric SVG illustration in `OnboardingPage.tsx` (no external 3D or raster illustrations).

### Layout Bottlenecks & Redesign Opportunities
1. **Home Dashboard Density:** `HomePage` stacks 6+ distinct vertical sections (Greeting, Hero Report Card, Safety Status Card, Emergency Card, Install Hint, Map Quick Link, and Recent Reports with segmented filter), which pushes recent local reports below the fold on mobile viewports.
2. **Heatmap Control Crowding (`HeatMapScreen`):** Combining the 2-row sticky header (city `<select>`, Map/List toggle, neighborhood toggle, expandable time/window filters) with 4 floating map overlay pills (`POI layers`, `Stations`, `Incidents`, `Nearest stations`) and a stacked Route Planner + Legend below the `430px`-wide map creates tight vertical space and competing control tiers.
3. **Settings & Safety Mode Length:** Both `SafetyModePage` and `SettingsPage` rely on long vertical card stacks; grouping secondary actions or using collapsible/tabbed sections could improve scannability.
4. **First-Run Multi-Stage Flow:** New users now pass through `FirstLaunchLanguageGate` → 5-step `OnboardingPage` → 8-step `SpotlightTour` on `/`; streamlining transitions and visual continuity across these three introductory phases is a key UX opportunity.
5. **Visual Differentiation:** Currently, all cards share similar border/radius/padding treatments (`--bg-surface`, `--border-subtle`, `--radius-lg`). Stronger typographic hierarchy and clearer visual separation between primary safety actions and secondary utility cards would elevate the experience.
