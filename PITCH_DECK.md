# Amin (أمين) — Product & Technical Report for Pitch Deck Preparation

This report compiles verified product capabilities, technical architecture, privacy guarantees, market positioning, and readiness metrics from the `safeZone` (`Amin`) repository to help you build your pitch deck.

---

## 1. Executive Summary
- **Product Name:** Amin (أمين)
- **Category:** Civic Safety / Community Street-Awareness Progressive Web App (PWA)
- **Primary Beachhead:** Casablanca, Morocco (multi-city selector ready for additional Moroccan cities)
- **Core Mission:** Give pedestrians, commuters, students, women, and travelers fast, privacy-preserving visibility into neighborhood safety conditions and one-tap access to emergency assistance (`19`, `177`, nearest stations, and WhatsApp contacts).

---

## 2. Key Problems Addressed
1. **Information Gap:** Citizens lack localized, time-of-day street safety context before walking or commuting through unfamiliar neighborhoods.
2. **High-Stress Friction:** During an incident, searching for the nearest Police (`DGSN`) or Gendarmerie station, dialing `19` / `177`, or notifying trusted contacts takes too many steps.
3. **Trust & Privacy Barriers:** Conventional reporting apps often require accounts, phone numbers, or free-text descriptions — creating fear of retaliation, defamation risks, and Law 09-08 compliance concerns.

---

## 3. Core Product Capabilities (Implemented & Verified)

| Feature | Route | What It Does |
| :--- | :--- | :--- |
| **Home & Quick Triage** | `/` | Displays `SafetyStatusCard` (quick hold-to-activate), official emergency numbers (`19` Police, `177` Gendarmerie), nearest station finder, and recent local activity. |
| **Interactive Safety Map** | `/routes` | Neighborhood-level safety heatmap for Casablanca with time-of-day filters (`all`, `morning`, `afternoon`, `evening`, `night`), recency windows (`7d`, `30d`, `90d`), Map/List toggle, offline `PMTiles` basemap, Police/Gendarmerie markers, and Nearby POIs (Hospitals, Mosques, Churches). |
| **Anonymous Incident Reporting** | `/report` | 3-step, **note-free** flow: (1) Incident Category → (2) Approximate Neighborhood/Street/Station/Optional Pin → (3) Time Slot. Zero free-text PII. |
| **Safety Mode** | `/safety` | **800 ms hold-to-activate** guard (prevents accidental triggers or URL deep-link bypasses) with **Yellow (Vigilance)** and **Red (Emergency)** states, one-tap WhatsApp alert to saved contacts, and direct emergency dialing. |
| **Privacy & Settings** | `/settings` | `FR` / `EN` / `AR` language switcher (with automatic RTL layout), Light/Dark/System theme, explicit GPS consent toggle, emergency contact manager, Law 09-08 **JSON Data Export**, and **Complete Local Data Deletion**. |

---

## 4. Competitive Differentiators & Privacy Architecture (Law 09-08)
- **Zero-Account Onboarding:** Users start immediately with an anonymous local session — no sign-up, email, or phone number required.
- **Note-Free Reporting:** Removing free-text notes eliminates personal data leaks and defamation risks while keeping reporting under 15 seconds.
- **Consent-Gated GPS:** Location is never tracked in the background; GPS is only accessed on explicit opt-in and discarded after on-device distance calculation.
- **Full Data Sovereignty:** Built-in Law 09-08 export (`schema_version: 1.4.0`) and one-tap wipe of all local reports, votes, contacts, cached stations, and preferences.
- **Offline-First PWA:** Pre-caches app shell, fonts, and Casablanca `PMTiles` vector basemap so critical map and emergency tools work even with poor connectivity.

---

## 5. Verified Technical & Quality Metrics (Proof Points for Investors/Judges)
- **Frontend Stack:** React, TypeScript (strict mode), Vite, Tailwind CSS, `vite-plugin-pwa` (Workbox).
- **Mapping & Data:** MapLibre GL / Leaflet, `PMTiles` Casablanca vector basemap, GeoJSON neighborhoods & streets, `222`+ Casablanca POIs (`public/data/pois.json`).
- **Localization:** `363` verified translation keys with placeholder & array parity across **French (`fr`)**, **English (`en`)**, and **Arabic (`ar`, RTL)**.
- **Backend Readiness:**
  - PHP REST API (`backend/api/cities.php`, `stations.php`, `station-flags.php`) with file-locked (`flock`) rate limiting and CORS headers.
  - Python/FastAPI station explorer (`police-api/main.py`) with XSS-escaped HTML explorer and verified `200 OK` responses across `/health`, `/stations`, `/stations/nearby`, `/stations.geojson`, and `/`.
- **Automated Quality:** `9` Vitest test files (`36` passing tests), clean `tsc -b && vite build` (`78` SW precache entries, `1654.74 KiB`), and `0` console/HTTP errors in live mobile (`390x844`) browser verification.

---

## 6. Readiness & Roadmap Metrics
- **PWA / Web Readiness:** **~99% complete** (remaining ~1%: live PHP staging host smoke test + physical-device field check).
- **Native Mobile (Android & iOS via Capacitor):** **~75–80% ready** (UI, i18n, maps, and logic are reusable; ~20–25% remaining for Capacitor plugin wiring, native permissions/icons, HTTPS backend deployment, and App Store / Google Play submission).

---

## 7. Suggested Angles for Your Deck
- **Impact Angle:** Safer urban mobility for women, students, and daily commuters in Casablanca; faster emergency response via `19`/`177` and nearest-station routing.
- **Tech/Privacy Angle:** Offline-capable PWA + Law 09-08 compliance by design (no accounts, no free-text PII, full export/delete).
- **Go-to-Market Angle:** Zero-friction PWA launch in Casablanca first, followed by Capacitor-wrapped Android/iOS apps and expansion to Rabat, Marrakech, Tangier, and Agadir.
- **Sustainability Options:** Keep core citizen safety features 100% free; explore anonymized urban-safety analytics for municipalities/transit operators, hospitality partnerships, or civic-tech grants.
