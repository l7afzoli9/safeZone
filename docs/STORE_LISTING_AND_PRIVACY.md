# Amin — Store Listing, Data Safety & App Privacy Guide

Use this document when filling out **Google Play Console** and **Apple App Store Connect** for `ma.amin.safety` (`Amin`).

---

## 1. Public Privacy Policy URL

A standalone privacy page is included at [`public/privacy.html`](../public/privacy.html) and builds to `dist/privacy.html`.
Once your web app is deployed (Netlify / Vercel), your public Privacy Policy URL is:

- `https://<your-deployed-domain>/privacy.html`

> **Before submitting:** Update the contact email `privacy@amin.ma` in `public/privacy.html` if you use a different support email.

---

## 2. Store Listing Copy

### App Name & Identifiers
- **App Name:** `Amin`
- **Bundle ID / Package Name:** `ma.amin.safety`
- **Category:** `Navigation` / `Lifestyle` or `Utilities` (avoid restricted medical/government impersonation claims; Amin provides community safety tools and official `19` / `177` dial shortcuts)

### Short Description (Google Play, <= 80 chars)
- **EN (76 chars):** `Community safety map, anonymous incident reports & emergency alert shortcuts.`
- **FR (78 chars):** `Carte de sécurité communautaire, signalements anonymes et raccourcis d'urgence.`

### Full Description (English)
```text
Amin is a privacy-first community safety app for Morocco designed to help you stay informed, plan safer routes, and reach help quickly without creating an account.

KEY FEATURES
• Route & Neighborhood Heat Map: Explore aggregated neighborhood and street safety trends with offline-ready vector maps and nearby police/gendarmerie station lookup.
• Anonymous Incident Reporting: Report theft, harassment, or suspicious activity in 3 quick taps by approximate neighborhood and time window—no names, no free-text notes, and automatic expiration.
• Safety Mode (Yellow & Red): Press and hold for 0.8 seconds to prevent accidental triggers. Prepare an alert with your location for your trusted WhatsApp contacts, dial official emergency numbers (19 Police / 177 Gendarmerie Royale), or capture local camera frames to share manually via your system share sheet.
• Privacy by Design (Law 09-08): No user accounts, no advertising trackers, local-only emergency contacts, and one-tap JSON export or complete data deletion in Settings.

Disclaimer: Amin is a community safety assistance tool and does not replace official emergency services. In immediate danger, call 19 (Police) or 177 (Gendarmerie Royale).
```

### Full Description (French)
```text
Amin est une application de sécurité communautaire axée sur la confidentialité au Maroc, conçue pour vous informer, planifier vos trajets et contacter vos proches rapidement, sans créer de compte.

FONCTIONNALITÉS PRINCIPALES
• Carte & Itinéraires : Consultez les tendances agrégées par quartier et rue avec carte vectorielle hors ligne et recherche des postes de police / gendarmerie les plus proches.
• Signalement anonyme : Signalez un incident en 3 étapes par quartier approximatif et créneau horaire — sans nom, sans texte libre et avec expiration automatique.
• Mode Sécurité (Jaune & Rouge) : Maintenez 0,8 seconde pour éviter tout déclenchement accidentel. Préparez un message WhatsApp avec votre position pour vos contacts de confiance, appelez les numéros officiels (19 Police / 177 Gendarmerie Royale) ou capturez des images locales à partager manuellement.
• Confidentialité dès la conception (Loi 09-08) : Aucun compte requis, aucun traceur publicitaire, contacts enregistrés uniquement sur l'appareil, export JSON et suppression en un geste dans les Paramètres.
```

---

## 3. Permission Justifications (For App Review & OS Prompts)

### Location (`NSLocationWhenInUseUsageDescription`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`)
- **Purpose:** Only accessed after explicit in-app consent for:
  1. On-device neighborhood quantization during incident reporting (raw coordinates discarded unless user explicitly pins a map point).
  2. Finding the nearest police/gendarmerie stations.
  3. Pre-filling a location link in user-initiated Yellow/Red Safety Mode WhatsApp/share drafts.
- **Background Location:** **Not used** (`ACCESS_BACKGROUND_LOCATION` is NOT declared).

### Camera (`NSCameraUsageDescription`, `android.permission.CAMERA`)
- **Purpose:** Only accessed when the user deliberately holds and activates **Red Safety Mode**. Captures front/rear frames locally in memory so the user can manually share them via the OS share sheet (`UIActivityViewController` / Android `Sharesheet`). Never uploaded automatically and never active in the background.

---

## 4. Google Play Data Safety Form Answers

- **Does your app collect or share any of the required user data types?**
  - **No** (while running in local-only/on-device mode where contacts, frames, and GPS stay on-device and are only sent when the user explicitly opens WhatsApp / system Share).
  - *If/when you connect the live PHP/MySQL backend (`backend/`) for community incident reports:*
    - Mark **Location -> Approximate location**: **Collected** (optional, user-initiated when submitting a report — stored only as a neighborhood/street identifier, never as coordinates), **Ephemeral / expires after 14 days**, **Encrypted in transit (HTTPS)**.
    - Report data itself is **not shared** with third parties. Do disclose separately that the app can send map-tile requests to Esri and place searches/reverse geocoding to OpenStreetMap Nominatim (see `public/privacy.html` §7); those are the only location-related third-party transfers.
    - **Account / Name / Contacts / Photos:** **Not collected** (contacts & Red-mode photos remain strictly on-device).
- **Is all user data encrypted in transit?** Yes for everything Amin sends to its own API and hosting (HTTPS, HSTS enforced). Messages the user deliberately sends through WhatsApp or Google Maps are transmitted by those services under their own policies.
- **Do you provide a way for users to request that their data is deleted?** Yes (one-tap deletion in Settings).

---

## 5. Apple App Store Privacy ("Privacy Nutrition Labels")

- **Data Not Linked to You** *(if connected to live backend for anonymous reports)*:
  - **Location -> Coarse Location**: Product Personalization / App Functionality (only when user submits an optional report).
- **Data Not Collected**:
  - Name, Email, Phone Number, Contacts, Photos/Videos (Red-mode frames stay on-device unless manually shared via iOS Share Sheet), Precise Location (not stored on servers), Identifiers, Diagnostics, Advertising Data.

### App Store Review Notes (Copy-Paste into App Store Connect)
```text
1. No login or account is required to use Amin.
2. Location permission is optional and gated by an in-app consent prompt before the iOS system prompt appears. You can test both consent-allowed and manual neighborhood selection in the Report tab and Nearest Stations sheet.
3. Camera permission is only requested when the user presses and holds "Red" for 0.8 seconds in the Safety tab. Captured frames remain local and are only shared if the user taps the manual Share button.
4. Emergency shortcuts (19 / 177) use standard tel: URLs and WhatsApp drafts use https://wa.me/ links.
```
