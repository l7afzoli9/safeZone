# Amin (Safzone) — Stage 1.5: Repository Preservation & Baseline Verification Report

**Date:** 2026-12-01  
**Scope:** Read-only inspection and baseline verification on branch `staging` ahead of preserving work and creating `experiment/editorial-redesign`.  
**Rules Compliance:** No files modified, no packages installed/removed, no Git commits/stages/branches/resets/stashes performed, and no deployment triggered.

---

## 1. Current Git State & Complete Working Tree Inventory

- **Current Branch:** `staging`
- **Current Commit Hash (`HEAD`):** `23fdab0d5f5ba26a5e8ef9641d0003f37b70183c` (`23fdab0`)
- **Staged Changes (`git diff --cached`):** None (`0` staged files)
- **Diff Summary (`git diff --stat`):** `13 files changed, 1895 insertions(+), 301 deletions(-)`

### Recent Commit History
| Hash | Subject |
|---|---|
| `23fdab0` | `feat: add English (en) language option` |
| `3a8fdd8` | `ui: remove language toggle from header` |
| `ddacca3` | `feat: heatmap, nearest station, report map, safety mode & contacts` |
| `7dc0114` | `trip removal d: state, storage, types, api` |
| `8066d77` | `trip removal c: menu, settings, i18n` |
| `10b2d77` | `style: neutral emergency card` |
| `b546fb6` | `trip removal b: home hero card, active-trip banner, header pill` |
| `04ef09b` | `trip removal a: routes and pages` |

### Exact `git status --short` Output (Prior to Writing This Report)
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
*(Plus Git-ignored paths observed via `git status --ignored --short`: `.netlify/`, `backend/.env.example`, `backend/import/__pycache__/`, `dist/`, `node_modules/`, `police-api/.venv/`, `police-api/__pycache__/`, `tsconfig.tsbuildinfo`. Git also emitted LF->CRLF working-copy warnings on 6 modified files: `EmergencyContactsManager.tsx`, `SafetyStatusCard.tsx`, `ar.json`, `en.json`, `fr.json`, and `SafetyModePage.tsx`.)*

### Complete File Inventory (Modified Tracked & Untracked)

#### Modified Tracked Files (13)
| File | Stat Summary | Task Origin | Notes |
|---|---|---|---|
| [.gitignore](file:///c:/Users/Dell/Desktop/safzone/.gitignore) | `+1` | Deploy | Adds `.netlify/` |
| [index.html](file:///c:/Users/Dell/Desktop/safzone/index.html) | `29 +-` | Task 002 | Boot theme/language script & `try/catch` guards |
| [package-lock.json](file:///c:/Users/Dell/Desktop/safzone/package-lock.json) | `987 +-` | Task 004 | Lockfile entries for Vitest / RTL / jsdom / v8 coverage |
| [package.json](file:///c:/Users/Dell/Desktop/safzone/package.json) | `14 +-` | Task 002 + Task 004 | Adds `check:i18n` (Task 002) and `test`/`test:watch`/`test:coverage` + devDeps (Task 004) |
| [src/components/domain/EmergencyContactsManager.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/EmergencyContactsManager.tsx) | `124 ++-` | Task 003 | Reactive `AppContext` contact list + `validateAndFormatWhatsAppPhone` errors |
| [src/components/domain/SafetyStatusCard.tsx](file:///c:/Users/Dell/Desktop/safzone/src/components/domain/SafetyStatusCard.tsx) | `89 +-` | Task 003 | Shared `AppContext` safety level + 800 ms pointer/keyboard hold guard |
| [src/context/AppContext.tsx](file:///c:/Users/Dell/Desktop/safzone/src/context/AppContext.tsx) | `24 +-` | Task 003 | Adds shared `safetyLevel`, `safetyContacts`, reset on `deleteAllData()` |
| [src/i18n/ar.json](file:///c:/Users/Dell/Desktop/safzone/src/i18n/ar.json) | `33 +-` | Task 002 + Task 003 | Adds `common.delete` (Task 002) + 27 `safetyStatus.*` keys (Task 003) |
| [src/i18n/en.json](file:///c:/Users/Dell/Desktop/safzone/src/i18n/en.json) | `30 +-` | Task 003 | Adds 27 `safetyStatus.*` keys (`common.delete` already existed on `HEAD`) |
| [src/i18n/fr.json](file:///c:/Users/Dell/Desktop/safzone/src/i18n/fr.json) | `33 +-` | Task 002 + Task 003 | Adds `common.delete` (Task 002) + 27 `safetyStatus.*` keys (Task 003) |
| [src/i18n/index.ts](file:///c:/Users/Dell/Desktop/safzone/src/i18n/index.ts) | `12 +-` | Task 002 | Locale fallback chain (`DICTS[language] -> fr -> en -> ''`) + DEV warning |
| [src/pages/SafetyModePage.tsx](file:///c:/Users/Dell/Desktop/safzone/src/pages/SafetyModePage.tsx) | `745 ++-` | Task 003 | Reactive contacts/state, consent-gated GPS, multi-contact `wa.me`, honest draft/copy/share UX, Red camera lifecycle & cleanup |
| [src/services/geo.ts](file:///c:/Users/Dell/Desktop/safzone/src/services/geo.ts) | `75 +-` | Task 003 + Task 004 | Adds `getConsentedPositionDetailed`; Task 004 fix `!navigator.geolocation?.getCurrentPosition` |

#### Untracked Files & Classification (31 files across 11 root entries)

| Path | Category | Keep in Git? | Explanation |
|---|---|---|---|
| [src/lib/emergency.ts](file:///c:/Users/Dell/Desktop/safzone/src/lib/emergency.ts) | **1. Required project source** | Yes | Phone validation & WhatsApp URL builder (Task 003) |
| [src/lib/\_\_tests\_\_/emergency.test.ts](file:///c:/Users/Dell/Desktop/safzone/src/lib/__tests__/emergency.test.ts) | **1. Required project source** | Yes | Permanent Vitest suite (Task 004) |
| [src/services/\_\_tests\_\_/geo.test.ts](file:///c:/Users/Dell/Desktop/safzone/src/services/__tests__/geo.test.ts) | **1. Required project source** | Yes | Permanent Vitest GPS consent/error suite (Task 004) |
| [src/pages/\_\_tests\_\_/SafetyModePage.test.tsx](file:///c:/Users/Dell/Desktop/safzone/src/pages/__tests__/SafetyModePage.test.tsx) | **1. Required project source** | Yes | Permanent RTL UI/camera/hold/contact tests (Task 004) |
| [src/test/setup.ts](file:///c:/Users/Dell/Desktop/safzone/src/test/setup.ts) | **1. Required project source** | Yes | Vitest DOM setup (`matchMedia`, cleanup, `localStorage.clear`) |
| [vitest.config.ts](file:///c:/Users/Dell/Desktop/safzone/vitest.config.ts) | **1. Required project source** | Yes | Permanent Vitest + V8 coverage config |
| [scripts/check-i18n.mjs](file:///c:/Users/Dell/Desktop/safzone/scripts/check-i18n.mjs) | **1. Required project source** | Yes | Translation parity script wired to `npm run check:i18n` |
| [netlify.toml](file:///c:/Users/Dell/Desktop/safzone/netlify.toml) | **1. Required project source** | Yes | Netlify build, SPA fallback, and `/sw.js` cache headers |
| [docs/AMIN_TECHNICAL_AUDIT.md](file:///c:/Users/Dell/Desktop/safzone/docs/AMIN_TECHNICAL_AUDIT.md) | **2. Required documentation** | Yes | Task 001 Technical Audit baseline report |
| [docs/AMIN_EDITORIAL_REDESIGN_PLAN.md](file:///c:/Users/Dell/Desktop/safzone/docs/AMIN_EDITORIAL_REDESIGN_PLAN.md) | **2. Required documentation** | Yes | Stage 1 Editorial Redesign Plan |
| [docs/AMIN_REPOSITORY_PRESERVATION_REPORT.md](file:///c:/Users/Dell/Desktop/safzone/docs/AMIN_REPOSITORY_PRESERVATION_REPORT.md) | **2. Required documentation** | Yes | Stage 1.5 Preservation Report (this file) |
| `coverage/` (`20` generated `.html`/`.css`/`.js`/`.woff2`/`.png` files) | **3. Generated output** | **No** | Generated by `npm run test:coverage`. **Recommend adding `coverage/` to `.gitignore`** (after user authorization; not modified now). |
| `Antigravity_Conversations_Detailed_Report.docx` (`482,690` bytes) | **4. Personal or temporary file** | **No** | Conversation report binary created `11/30/2026 4:29 AM`; should stay excluded from commits / moved out of repo. |
| [scripts/contrast_check.ts](file:///c:/Users/Dell/Desktop/safzone/scripts/contrast_check.ts) (`769` bytes) | **5. Uncertain ownership or purpose** | Optional | Modified/created `11/29/2026 8:18 PM` (pre-Task 001). Uses installed `culori` devDependency to verify heatmap contrast; not referenced in `package.json` scripts. Confirm with owner whether to commit as dev script or leave out. |

---

## 2. Verification of Tasks 002, 003, and 004

### Task 002 — Language Boot & i18n
- **Verified Implemented:**
  - [index.html](file:///c:/Users/Dell/Desktop/safzone/index.html#L14-L52) normalizes `urlLang || storedLang || cookieLang` cleanly into `'ar'`, `'en'`, or fallback `'fr'`; sets `dir="rtl"` strictly for `'ar'` and `'ltr'` for `'fr'`/`'en'`; wraps `localStorage` reads/writes for `amin_theme` and `amin_language` inside isolated `try/catch` blocks.
  - [src/i18n/index.ts](file:///c:/Users/Dell/Desktop/safzone/src/i18n/index.ts#L55-L62) registers `fr`, `en`, `ar`, updates `<html lang>`, `<html dir>`, and `document.title` on switch, and falls back `DICTS[language] -> fr -> en -> ''` (`t()` lines 127–136).
  - [scripts/check-i18n.mjs](file:///c:/Users/Dell/Desktop/safzone/scripts/check-i18n.mjs) validates identical nested key paths across all 3 locales (`356` keys).
- **Gaps / Notes vs. Previous Reports:**
  - `check-i18n.mjs` skips array-element length parity if an array existed inside JSON (`if (!Array.isArray(obj))`), only verifying object-key leaves. `fr.json` / `ar.json` had `common.delete` added (`en.json` already had it).
  - No permanent Vitest test exists yet for `index.html` boot script or `I18nProvider` language switching (previously checked via one-off Node/browser QA in Task 002).

### Task 003 — Emergency System Reliability
- **Verified Implemented:**
  - **Phone validation (`src/lib/emergency.ts`):** Converts Moroccan `05/06/07xxxxxxxx` numbers to `+212...`, accepts `+` / `00` international numbers (`8–15` digits), rejects letters, leading `0` international digits, and malformed numbers; `buildWhatsAppUrl` URL-encodes the alert message cleanly.
  - **GPS consent (`src/services/geo.ts`):** `getConsentedPositionDetailed` returns `consent_required` before touching `navigator.geolocation`; handles `denied`, `timeout`, `unavailable` (with Task 004 fix `!navigator.geolocation?.getCurrentPosition`), and `inaccurate` (`> 1500 m`); `SafetyModePage.tsx` clears prior `coords` when lookup fails (`lines 292–294`).
  - **Shared safety state (`src/context/AppContext.tsx`):** `safetyLevel` (`'green'` default) and `safetyContacts` sync immediately across `SafetyStatusCard`, `SafetyModePage`, `EmergencyContactsManager`, and `deleteAllData()`.
  - **WhatsApp drafts & honesty (`SafetyModePage.tsx:603-682`):** Renders per-contact `wa.me` links, handles `0` contacts with an alert banner, shows `"Opens WhatsApp draft only"` and post-tap confirmation hint `"confirm you pressed Send"`, plus clipboard copy fallback.
  - **Emergency calls (`SafetyModePage.tsx:588-600`):** Uses explicit `<a href="tel:19">` plus desktop fallback note (never mutates `window.location`).
  - **Camera capture lifecycle & cleanup (`SafetyModePage.tsx:105-351`):** `redSessionActiveRef`, `captureInFlightRef`, `activeStreamsRef`, `stopAllStreams()`, and `stopCaptureLoop()` stop all tracks in `finally`, on Green reset, and on unmount; `navigator.share({ files })` converts data URLs to `File[]` and ignores `AbortError`.
  - **Hold behavior (`SafetyStatusCard.tsx:62-141`, `SafetyModePage.tsx:355-478`):** `800 ms` hold for Yellow/Red across pointer & keyboard (`Enter`/`Space`), ignoring `e.repeat`, cancelling on release/blur/leave; instant reset on Green.
- **Discrepancies / Gaps Found During Direct Inspection:**
  1. **Deep-link / reload Red bypass ([SafetyModePage.tsx](file:///c:/Users/Dell/Desktop/safzone/src/pages/SafetyModePage.tsx#L322-L328)):** Because URL query `?level=red` triggers `activateLevel('red')` on mount, reloading `/safety?level=red` or opening that URL directly activates Red mode (starting GPS & camera capture) without an `800 ms` hold.
  2. **Frame retention cap nuance ([SafetyModePage.tsx](file:///c:/Users/Dell/Desktop/safzone/src/pages/SafetyModePage.tsx#L258)):** Up to **`6`** frames are kept in React state (`.slice(0, 6)`), while Web Share attaches `frames.slice(0, 2)` (`line 411`) — not `"max 4"` as casually assumed in summary notes.
  3. **Existing pre-Task-003 invalid contacts:** Adding/editing rejects invalid numbers, while any pre-existing invalid contact in `localStorage` still renders with an inline warning badge (`EmergencyContactsManager.tsx:167-171`, `SafetyModePage.tsx:624-633`).
  4. **Touch targets below `44 px`:** Hold buttons (`36 px` on Home card, `40 px` on Safety page), WhatsApp contact buttons (`38 px`), `tel:19` button (`42 px`), and contact edit/delete icon buttons (`36 px`).

### Task 004 — Permanent Testing Foundation
- **Verified Implemented:**
  - [vitest.config.ts](file:///c:/Users/Dell/Desktop/safzone/vitest.config.ts) configures `jsdom`, `setupFiles`, mock restore/clear, and V8 coverage targeting the 5 Task 003/004 files.
  - [emergency.test.ts](file:///c:/Users/Dell/Desktop/safzone/src/lib/__tests__/emergency.test.ts) (`6` tests), [geo.test.ts](file:///c:/Users/Dell/Desktop/safzone/src/services/__tests__/geo.test.ts) (`7` tests), and [SafetyModePage.test.tsx](file:///c:/Users/Dell/Desktop/safzone/src/pages/__tests__/SafetyModePage.test.tsx) (`6` tests) all run cleanly.
  - **Defect fix verified:** [geo.ts](file:///c:/Users/Dell/Desktop/safzone/src/services/geo.ts#L72) (`!navigator.geolocation?.getCurrentPosition`) handles `navigator.geolocation === undefined` cleanly.
- **Notes / Limitations:**
  - `tsconfig.json` includes `src/`, so `npm run build` type-checks all Vitest files; however, `vitest.config.ts` `coverage.include` covers only 5 files (`73.88%` across those 5 files), leaving `ReportIncidentPage`, `SettingsPage`, `HeatMapScreen`, `OnboardingPage`, and `api.ts` at `0%` automated coverage.
  - Running `npm run test:coverage` writes untracked files into `coverage/`, which is not yet in `.gitignore`.

---

## 3. Baseline Verification Results (Observed Current Run)

All four commands executed cleanly on `staging` and exited with code **`0`**:

- **`npm test`:** **Passed** — `3` test files passed, **`19 / 19` tests passed** (`geo.test.ts`: 7, `emergency.test.ts`: 6, `SafetyModePage.test.tsx`: 6; note stderr info `Not implemented: HTMLMediaElement's play() method`).
- **`npm run test:coverage`:** **Passed** — `3` test files passed, **`19 / 19` tests passed**:
  - `All files` (5 included targets): **73.88% Stmts | 62.71% Branch | 71.05% Funcs | 75.24% Lines**
  - `src/lib/emergency.ts`: `100%` Stmts / `100%` Branch / `100%` Funcs / `100%` Lines
  - `src/components/domain/EmergencyContactsManager.tsx`: `82.35%` Stmts / `66.66%` Branch / `87.5%` Funcs / `81.81%` Lines
  - `src/pages/SafetyModePage.tsx`: `76.98%` Stmts / `62.5%` Branch / `71.42%` Funcs / `78.85%` Lines
  - `src/components/domain/SafetyStatusCard.tsx`: `72.91%` Stmts / `42.85%` Branch / `72.72%` Funcs / `73.33%` Lines
  - `src/services/geo.ts`: `40.38%` Stmts / `59.37%` Branch / `41.66%` Funcs / `42.85%` Lines
- **`npm run check:i18n`:** **Passed** — `[check:i18n] OK: fr, en, ar all have 356 matching keys.`
- **`npm run build` (`tsc -b && vite build`):** **Passed** (`✓ built in 1.94s`, `3028 modules transformed`, Workbox `generateSW` precached `74` entries totaling `1620.02 KiB`).

---

## 4. Proposed Commit Structure (Do Not Execute Without Approval)

Notice two files span multiple tasks (`package.json` holds both `check:i18n` and Vitest dependencies/scripts; `src/i18n/fr.json` & `src/i18n/ar.json` hold both `common.delete` and `safetyStatus.*`). Using hunk staging (`git add -p`) keeps all three commits cleanly atomic:

### Commit A — Language Boot & i18n Improvements (`Task 002`)
**Files:**
- `index.html` (full file)
- `src/i18n/index.ts` (full file)
- `scripts/check-i18n.mjs` (full file)
- `package.json` *(hunk: `"check:i18n"` script only)*
- `src/i18n/fr.json` *(hunk: `"delete": "Supprimer"` in `common` only)*
- `src/i18n/ar.json` *(hunk: `"delete": "حذف"` in `common` only)*

### Commit B — Emergency Reliability & Testing Foundation (`Task 003` + `Task 004`)
**Files:**
- `src/lib/emergency.ts`
- `src/services/geo.ts`
- `src/context/AppContext.tsx`
- `src/components/domain/EmergencyContactsManager.tsx`
- `src/components/domain/SafetyStatusCard.tsx`
- `src/pages/SafetyModePage.tsx`
- `src/i18n/en.json`
- `src/i18n/fr.json` *(remaining `safetyStatus.*` hunk)*
- `src/i18n/ar.json` *(remaining `safetyStatus.*` hunk)*
- `package.json` *(remaining Vitest scripts & devDependencies hunks)*
- `package-lock.json`
- `vitest.config.ts`
- `src/test/setup.ts`
- `src/lib/__tests__/emergency.test.ts`
- `src/services/__tests__/geo.test.ts`
- `src/pages/__tests__/SafetyModePage.test.tsx`

### Commit C — Netlify Deployment Configuration & Project Documentation
**Files:**
- `.gitignore` *(adding `.netlify/` — and optionally `coverage/` once authorized)*
- `netlify.toml`
- `docs/AMIN_TECHNICAL_AUDIT.md`
- `docs/AMIN_EDITORIAL_REDESIGN_PLAN.md`
- `docs/AMIN_REPOSITORY_PRESERVATION_REPORT.md`

### Files to Exclude from Version Control
- **Exclude permanently:** `coverage/` (recommend adding `coverage/` to `.gitignore` in Commit C; regenerated anytime by `npm run test:coverage`), `Antigravity_Conversations_Detailed_Report.docx` (personal/session archive binary).
- **Decide separately:** `scripts/contrast_check.ts` (pre-Task-001 contrast utility — keep out or fold into Commit C / a dev-scripts commit after owner review).

---

## 5. Deployment & Baseline Implications

1. **Does Netlify (`https://amin-safzone.netlify.app`, deploy `6b0e1a3cc4302fdeec94b669`) include uncommitted changes?**
   - **Yes.** The deploy at `2026-11-30 16:52 PST` (`2026-12-01 00:52 UTC`) uploaded the **uncommitted** `staging` working tree (`netlify.toml` + Tasks 002–004). Git `HEAD` (`23fdab0`) lags behind production.
2. **Does the current working tree match the live Netlify deployment?**
   - **Runtime code matches, build output shifted slightly after Stage 1 docs were written.** Wait-time file timestamps show `src/`, `index.html`, and `netlify.toml` were untouched since the deploy, **but** adding `docs/AMIN_EDITORIAL_REDESIGN_PLAN.md` caused Tailwind CSS v4 (`@tailwindcss/vite`) to scan Markdown prose in `docs/` and emit extra utility CSS (`dist/assets/index-BXvT9qXU.css` `45.76 kB` -> `dist/assets/index-BOyzz23o.css` `46.52 kB`, `1619.27 KiB` -> `1620.02 KiB` precache). In future stages, excluding `docs/` via Tailwind `@source` or keeping prose free of unescaped arbitrary utility tokens keeps CSS lean.
3. **Risks When Preserving This Baseline:**
   - **CRLF/LF churn:** Six modified files trigger Git LF->CRLF normalization warnings; preserve clean line endings per `.gitattributes`/repo settings when committing.
   - **Coupled `Task 002/003` hunks in `package.json`, `fr.json`, `ar.json`:** Must be committed carefully so neither `check:i18n` nor emergency copy breaks mid-history.
4. **Will `experiment/editorial-redesign` Inherit Known Production Blockers?**
   - **Yes.** Because `experiment/editorial-redesign` branches from `staging`, it will inherit the Task 005 production-readiness gaps until remediated separately on `staging`:
     - Privacy policy vs. `exact_lat`/`exact_lng` persistence in `ReportIncidentPage` / `api.ts` / `storage.ts` / `IncidentIconsLayer`.
     - Local-only mock persistence (`localStorage` + `/mock/*.json`, no backend/sync).
     - Incomplete `exportMyData()` / `clearAllUserData()` key coverage.
     - `?level=red` URL reload bypassing the 800 ms hold guard (`SafetyModePage.tsx:322-328`).
     - Netlify security headers (`CSP`, `X-Frame-Options`, `X-Content-Type-Options`, etc.) and `/manifest.webmanifest` `application/manifest+json` header.

---

## 6. Exact Next Commands After Approval (Do Not Run Automatically)

```powershell
# 1. (Optional/Recommended after user OK) Add coverage/ to .gitignore so test runs stay clean
#    Verify baseline checks before committing:
npm test
npm run check:i18n
npm run build

# 2. Commit A — Task 002 (Language boot & i18n)
git add index.html src/i18n/index.ts scripts/check-i18n.mjs
git add -p package.json src/i18n/fr.json src/i18n/ar.json
git commit -m "fix(i18n): preserve EN/FR/AR boot locale, RTL dir, and i18n parity check"

# 3. Commit B — Task 003 & Task 004 (Emergency reliability & Vitest suite)
git add src/lib/emergency.ts src/services/geo.ts src/context/AppContext.tsx `
  src/components/domain/EmergencyContactsManager.tsx `
  src/components/domain/SafetyStatusCard.tsx src/pages/SafetyModePage.tsx `
  src/i18n/en.json src/i18n/fr.json src/i18n/ar.json `
  package.json package-lock.json vitest.config.ts src/test/setup.ts `
  src/lib/__tests__/emergency.test.ts src/services/__tests__/geo.test.ts `
  src/pages/__tests__/SafetyModePage.test.tsx
git commit -m "feat(safety): harden emergency workflow and add Vitest regression suite"

# 4. Commit C — Netlify configuration & audit/plan docs (exclude .docx, ignore coverage/)
git add .gitignore netlify.toml docs/AMIN_TECHNICAL_AUDIT.md `
  docs/AMIN_EDITORIAL_REDESIGN_PLAN.md docs/AMIN_REPOSITORY_PRESERVATION_REPORT.md
git commit -m "chore(deploy,docs): add Netlify config, .netlify ignore, and technical/redesign docs"

# 5. Verify clean status (aside from excluded/ignored items) and branch for redesign
git status --short
git checkout -b experiment/editorial-redesign
```

---

## 7. Final Recommendation

### **READY FOR USER AUTHORIZATION**

All prior Tasks 002–004 changes and Netlify deployment configs have been verified on `staging` (`19/19` tests passing, `356/356` i18n keys matched, clean `tsc -b && vite build`, `0` accidental staged changes). The repository is ready for your authorization to execute `.gitignore` update + Commits A, B, and C cleanly on `staging` and create the isolated `experiment/editorial-redesign` branch.
