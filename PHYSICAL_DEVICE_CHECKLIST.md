# Amin PWA — Physical-Device Test Checklist

This checklist covers real-phone validation required **before merging `staging` to `main`**. Headless Chromium and WebKit emulation tests cannot verify real OS share sheets, WebView clipboard restrictions, or capacitive touch behavior.

> **WARNING — Internal QA Only (Do Not Share `staging` Publicly):**
> While synthetic statistics (`/public/mock/area-stats.json`, `routes.json`, `reports.json`) appear on real Casablanca street and arrondissement names (`neighborhoods.geojson`, `streets.geojson`), the **`staging` build must not be shared publicly**—distribute test URLs strictly to trusted internal QA testers on real devices.

**Allowed Result Values:** `PASS` | `FAIL` | `NOT TESTED`

---

## Pre-Test Setup (All Devices)

1. Open the deployed **HTTPS** `staging` URL (`navigator.share` and `navigator.clipboard` require a Secure Context).
2. Complete onboarding once and switch language cleanly (`FR` or `AR`) as needed.
3. Navigate to `/trip/new`, choose a duration (`30 min`), optionally add a short note, and tap **Démarrer et obtenir le lien** (`بدء الرحلة وإنشاء الرابط`) to land on `/trip/active`.
4. Confirm a second phone or secondary app (SMS, Notes, WhatsApp) is available to receive/paste shared output.

---

## Device Matrix & Overall Sign-Off

| Flow Under Test | Android Chrome | iOS Safari (iPhone) | WhatsApp WebView (Android) | WhatsApp WebView (iOS) | Instagram WebView (Android) | Instagram WebView (iOS) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **1. System Share Sheet** | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` |
| **2. Copy-Link & Fallbacks** | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` |
| **3. Alert During Active Trip (`1.2 s` Hold)** | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` |
| **4. Sharing Inside WebView (End-to-End)** | — | — | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` |
| **5. Location Denied & Consent Prompt** | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` |

*(Update each cell above to `PASS` or `FAIL` with device model & OS version in Section 6 once tested on hardware.)*

---

## 1. System Share Sheet (`Partager le trajet` / `مشاركة الرحلة`)

| ID | Test Case & Expected Behavior | Android Chrome | iOS Safari | WhatsApp IAB | Instagram IAB | Notes |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| `SH-01` | Primary share button renders with share icon when `navigator.share` is available; tapping opens the native OS share sheet (`Sharesheet` / `UIActivityViewController`). | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | |
| `SH-02` | Native share sheet contains remaining duration + active `/t/<token>` link (note preview matches expectation). | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | |
| `SH-03` | Cancelling/dismissing the OS share sheet (`AbortError`) returns cleanly to `/trip/active` with **no** error toast and **no** unintended clipboard overwrite. | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | |
| `SH-04` | Completing share to a messaging app inserts the formatted message and clickable link accurately. | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | |

---

## 2. Copy-Link & Fallbacks (`Copier le lien` / `نسخ الرابط`)

| ID | Test Case & Expected Behavior | Android Chrome | iOS Safari | WhatsApp IAB | Instagram IAB | Notes |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| `CP-01` | Tapping **Copier le lien** copies text + `/t/<token>` URL via `navigator.clipboard.writeText` and displays the toast (`Lien copié dans le presse-papiers.`). | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | |
| `CP-02` | Pasting into another app (Notes, SMS, WhatsApp) produces the exact expected text and URL. | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | |
| `CP-03` | If the environment disables `navigator.share`, the primary hero button switches automatically to **Copier le lien** (`Copy` icon). | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | |
| `CP-04` | When Clipboard API fails inside a restricted WebView, `execCommand('copy')` succeeds without jumping viewport scroll, OR renders the read-only selectable `<input>` box on `/trip/active` that selects full text on tap. | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | |

---

## 3. Alert During Active Trip (`Partager une alerte maintenant` / `مشاركة تنبيه الآن`)

| ID | Test Case & Expected Behavior | Android Chrome | iOS Safari | WhatsApp IAB | Instagram IAB | Notes |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| `AL-01` | **Short tap (`< 1.2 s`) rejection:** Quick tap or releasing early cancels the fill bar immediately and does **not** open the alert sheet. | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | |
| `AL-02` | **Touch interference guard:** Holding the red/coral alert button for `1.2 s` does **not** open browser text selection, image save sheet, or long-press context menu (`touch-none`, `select-none`, `onContextMenu` prevented). | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | |
| `AL-03` | **Scroll/cancel guard:** Touching the alert button and dragging finger away cancels hold without firing alert. | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | |
| `AL-04` | **Hold completion (`>= 1.2 s`):** Visual progress bar fills smoothly to 100%, triggers brief vibration (if device supports it), and opens **Alerte prête à être partagée** sheet. | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | |
| `AL-05` | **Emergency dialer actions:** Inside alert confirmation sheet, **19** (`tel:19`) and **177** (`tel:177`) buttons are visible, tappable, and open the OS phone dialer pre-filled. | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | |
| `AL-06` | **Confirm & share activation timing (critical for iOS Safari):** Tapping **Continuer vers le partage** sets trip status to `alerted` AND still opens the OS share sheet cleanly without user-gesture timeout (`NotAllowedError`). | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | |
| `AL-07` | **Alert fallback delivery:** Where Web Share is unsupported/blocked, alert copies message (`19` / `177` + `/t/<token>`) via clipboard or selectable input fallback AND triggers urgent feedback (`Message d'alerte copié...`) + fallback banner if toaster is unavailable. | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | |
| `AL-08` | **Safe arrival cleanup:** Tapping **Je suis bien arrivée · Terminer** clears the active trip locally, shows confirmation toast, and navigates home cleanly. | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | `NOT TESTED` | |

---

## 4. Sharing Inside WhatsApp & Instagram In-App Browsers

> **Note on static mock mode vs backend mode:** While `src/services/api.ts` runs against `localStorage` + `/mock/`, opening a shared `/t/<token>` URL on a *second* phone or in a *different* browser app shows ended/unavailable because trip state is stored locally. Once the PHP/MySQL backend is connected, re-run `IAB-05` across two distinct devices.

| ID | Test Case & Expected Behavior | WhatsApp WebView | Instagram WebView | Notes |
| :---: | :--- | :---: | :---: | :--- |
| `IAB-01` | Open staging link directly from a WhatsApp message / Instagram link; app loads without blank screen or script error and starts a trip cleanly (`/trip/new` -> `/trip/active`). | `NOT TESTED` | `NOT TESTED` | |
| `IAB-02` | Tap **Partager le trajet** inside the WebView: either native share sheet opens cleanly (allowing send to another chat/SMS) OR copy fallback (`Copier le lien` / read-only `<input>`) delivers the `/t/<token>` link without errors. | `NOT TESTED` | `NOT TESTED` | |
| `IAB-03` | Tap **Copier le lien** inside the WebView and paste into the parent app (WhatsApp chat / Instagram DM / device Notes) to verify clipboard access wasn't silently swallowed. | `NOT TESTED` | `NOT TESTED` | |
| `IAB-04` | Trigger the `1.2 s` **Partager une alerte maintenant** flow inside the WebView: verify confirmation sheet opens, `tel:19` / `tel:177` launches native phone dialer out of the WebView, and alert share/copy succeeds. | `NOT TESTED` | `NOT TESTED` | |
| `IAB-05` | *(Backend Phase Only)* Recipient opens shared `/t/<token>` link from WhatsApp/Instagram and sees live `active` / `paused` / `alerted` countdown and coarse area (`approx_lat`, `approx_lng` rounded to `2` decimals), switching to `Ce trajet est terminé` once ended. | `NOT TESTED` | `NOT TESTED` | |

---

## 5. Location Denied & Consent Prompt (`/report` & `Postes proches`)

Verify on both a real Android phone and a real iPhone that denying location consent (both in-app and at the OS permission prompt) keeps incident reporting and station lookup functional without calling geolocation prematurely.

| ID | Test Case & Expected Behavior | Android (Chrome / WebViews) | iPhone (Safari / WKWebView) | Notes |
| :---: | :--- | :---: | :---: | :--- |
| `LOC-01` | **In-app consent `false` on `/report` Step 2:** Tap **Estimer mon quartier actuel**. OS geolocation prompt does **not** appear; inline consent prompt (**Autorisation de localisation requise**) displays cleanly; user can dismiss with **Annuler**, select a neighborhood manually, and complete Step 3 submission. | `NOT TESTED` | `NOT TESTED` | |
| `LOC-02` | **In-app consent `false` on `Postes proches`:** Open `/routes` -> **Postes proches** -> tap **Utiliser ma position (une fois)**. OS geolocation prompt does **not** appear; inline consent prompt displays cleanly; user can pick a city/neighborhood manually to view top-3 stations. | `NOT TESTED` | `NOT TESTED` | |
| `LOC-03` | **OS location permission denied on `/report` Step 2:** Enable consent (**Autoriser sur cet appareil** or via `/settings`), then choose **Don't Allow / Deny** on the native Android/iOS OS location dialog. Verify fallback notice (**Position indisponible. Sélectionnez votre quartier dans la liste.**), search/neighborhood picker remains responsive, and report submits to Step 4. | `NOT TESTED` | `NOT TESTED` | |
| `LOC-04` | **OS location permission denied on `Postes proches`:** With in-app consent enabled, choose **Don't Allow / Deny** on the native Android/iOS OS location dialog when tapping **Utiliser ma position (une fois)**. Verify warning message (**Position refusée ou indisponible…**), manual city/neighborhood dropdown ranks top-3 stations cleanly, and `19` / `177` remain visible. | `NOT TESTED` | `NOT TESTED` | |

---

## 6. Hardware Test Log (Fill During Real-Phone Run)

| Date | Tester | Device & OS | Browser / App Version | Result Summary (`PASS`/`FAIL`) | Defects / Follow-Up Notes |
| :--- | :--- | :--- | :--- | :---: | :--- |
| — | — | e.g., Samsung Galaxy A54 (Android 14) | Chrome / WhatsApp / Instagram | `NOT TESTED` | |
| — | — | e.g., iPhone 13 (iOS 17/18) | Safari / WhatsApp / Instagram | `NOT TESTED` | |

---

## Reference: Automated Headless Emulation Runs (Already Executed — Not Hardware Proof)

- Headless Chromium (`375×812`) & Playwright WebKit `27.2` (`iPhone 13` profile) passed emulated `1350 ms` hold, `< 650 ms` cancel, `AbortError` dismissal, and `execCommand` / read-only `<input>` fallback paths. These **do not** substitute for any `NOT TESTED` physical-device row above.
