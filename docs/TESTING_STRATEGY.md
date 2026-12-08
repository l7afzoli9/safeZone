# Testing Strategy — Amin

Goal: prove the shipped experience, not just that it compiles. **Never weaken or delete a
test to get green; if a test encodes wrong behaviour, fix the test and say so.**

## 1. Layers and commands

| Layer | Command | Runs | Status (2026-12-08) |
|---|---|---|---|
| Type check | `npx tsc --noEmit` (also part of `npm run build`) | all of `src/` + `vite.config.ts` | PASS |
| Unit / component | `npm test` | 12 files, 50 tests (Vitest + Testing Library, jsdom) | PASS |
| Coverage | `npm run test:coverage` | statements 60.6 %, branches 50.4 %, lines 62.1 % | PASS |
| i18n parity | `npm run check:i18n` | fr/en/ar keys, array lengths, placeholders | PASS (376 keys) |
| Production build | `npm run build` | tsc + Vite + Workbox SW (82 entries) | PASS |
| Browser E2E | `npm run test:e2e` | 6 journeys on a Pixel-7 viewport against `vite preview` | PASS (6/6) |
| Backend | `php -l` per file + live HTTP smoke against MySQL 8 | see §4 | PASS |
| Android | `./gradlew assembleDebug` / `bundleRelease` | APK + AAB | PASS (release AAB unsigned) |
| iOS | `.github/workflows/*` | compile / signed IPA | NOT TESTED (no macOS here) |
| Physical device | manual | see §5 | NOT TESTED |

CI (`.github/workflows/native-builds.yml`) runs unit tests, i18n, web build, Playwright
journeys, and the Android debug APK on every push to `main`/`staging` and on PRs.
`android-release` (signed AAB + APK) runs only on manual dispatch with secrets present.

## 2. Critical journeys covered by E2E (`e2e/journeys.spec.ts`)

| Journey | Assertion |
|---|---|
| A First launch | language gate → onboarding (5 steps) → home; `html[lang]`/`dir` correct |
| B Home | report CTA + bottom navigation (Home / Routes / Report / More) |
| C Safety Mode | direct `?level=red` deep link is stripped (hold guard intact) |
| D Incident report | wizard renders with **no free-text field** and performs no GPS read without consent |
| E Map | city selector and filter controls present |
| F Settings | language switch applies RTL immediately and survives reload |

Add a journey here whenever a user-facing flow is added or changed.

## 3. Unit-test coverage map (and its gaps)

Covered: i18n key parity and RTL, emergency number/WhatsApp URL normalisation, consent-gated
geolocation and its denial/timeout paths, report privacy (note stripping), storage locale
handling and 5-day pruning, Safety Mode hold and camera lifecycle, report consent flow,
settings persistence/export/delete, heatmap corridor and filter stability.

**Known gaps (highest value first):**
1. `HomePage` — no test file at all (report filters, emergency card, empty/error states).
2. `App.tsx` routing guards (onboarding redirect, legacy `/zones` `/map` redirects).
3. Real map stack (`AreaLayer`, `PmtilesBasemapLayer`, thermal overlay, incident markers).
4. Mutation failure paths (export/delete/onboarding finish rejections).
5. Backend: no automated PHP tests — only the manual smoke script below.

## 4. Backend smoke procedure (manual, repeatable)

```bash
# MySQL + API
/c/xampp/mysql/bin/mysqld.exe --defaults-file=./my.ini   # from /c/xampp/mysql/bin
/c/xampp/mysql/bin/mysql.exe -u root < backend/schema.sql
/c/xampp/mysql/bin/mysql.exe -u root amin_safety < backend/seed.sql
/c/xampp/php/php.exe -S 127.0.0.1:8899 -t backend/api
```
Assert: `health.php` reports warnings until salt/CORS/HTTPS are configured; a POST with
exact coordinates returns `null` fields; a GET never exposes coordinates; below 5 reports or
5 reporters the area bucket is `below_threshold: true` with null counts/timestamps; the 6th
write from one install returns 429; votes work per install.

## 5. Manual device matrix (still open)

| Surface | Checks |
|---|---|
| Android 15/16 device | edge-to-edge insets (status bar/header overlap), permission flows (first/denied/permanently-denied/revoked), back button, background/resume, offline |
| iOS Safari / PWA | camera capture after hold, keyboard overlap in sheets, share sheet |
| WhatsApp / Instagram in-app browser | storage isolation, install hint, location prompts |
| RTL (`ar`) | layout mirroring, hold-progress bar direction, mixed Arabic/Latin text |

## 6. Rules

- Mock at the service boundary (`src/services/api.ts`), not deep inside components.
- Playwright blocks the service worker so tests never read a stale precache.
- Report every check as PASS / FAIL / BLOCKED / NOT TESTED with the exact command and count.
