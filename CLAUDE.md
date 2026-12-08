# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 🚀 Core Architecture & Structure
Amin is a mobile-first PWA built with React, TypeScript, Vite, and Tailwind CSS, designed for community safety in Morocco. It operates on a dual-theme (Icy Precision/Midnight Indigo) and trilingual (fr, en, ar, RTL/LTR) system, strictly adhering to Moroccan Law 09-08 for data minimization and privacy-by-design.

The core logic resides in `src/services/api.ts`, which defines all data interactions. The application currently uses static mock data (`public/mock/`) but is architected for a self-hosted PHP/MySQL REST API (`backend/api/`).

**Key Modules:**
*   `src/services/geo.ts`: Handles consent-gated location fetching (`session.location_consent`).
*   `src/i18n/`: Contains language files (`fr.json`, `en.json`, `ar.json`).
*   `src/styles/tokens.css`: Defines all semantic tokens for the dual-theme system.
*   `public/maps/casablanca-v1.pmtiles`: Self-hosted vector tiles for the map.
*   `capacitor.config.ts`: Configuration for Capacitor 9 native mobile builds (Android/iOS).
*   `backend/`: Contains the PHP endpoints, MySQL schema (`backend/schema.sql`), and the Overpass data importer (`backend/import/import_stations.py`).

## 🏗️ Development Commands
To develop, lint, test, and build the PWA:
- `npm install`
- `npm run dev` (Start local dev server)
- `npm test` (Run Vitest unit & integration suite)
- `npm run check:i18n` (Verify fr/en/ar translation parity)
- `npm run test:e2e` (Playwright browser journeys: builds, serves dist/, runs e2e/ on a mobile viewport)
- `npm run build` (Type-check + production PWA build)
- `npm run preview` (Preview production build locally)

For Native (Capacitor):
- `npm run build:native`
- `npm run cap:android` (Open Android project in Android Studio)
- `npm run cap:ios` (Open iOS project in Xcode)

## ⚙️ Backend & Data Workflow
1.  **Setup:** Copy `.env.example` to `.env`, and run `mysql -u root -p < backend/schema.sql`.
2.  **Initial Data:** Run `python backend/import/import_stations.py` (using Overpass to populate station/area data).
3.  **Maintenance:** Schedule a weekly cron job (e.g., `0 3 * * 0`) to run the import script to keep data fresh.
4.  **Status:** Currently, `/routes` uses synthetic statistics until production data for Rabat and Marrakech is verified and the backend is fully implemented.

## ✨ Design Language (Icy Precision & Midnight Indigo)
The design is defined by a strict 8px spatial rhythm and specific radii (e.g., `lg: 18px`, `sheet: 26px`). Never use generic shadows; use subtle elevation (`--bg-surface`) or frosted `backdrop-filter` (limited to sticky chrome). All semantic status colors (Safe Green, Caution Amber, Danger Crimson) must override brand colors. Typography uses **Space Grotesk** (Display) and **Plus Jakarta Sans** (Body), with **Tajawal** for Arabic/RTL.

## 🛡️ Key Guardrails
*   **Privacy First:** All location lookups are strictly consent-gated (`src/services/geo.ts`). No free-text incident notes are allowed in `/report`.
*   **Anti-Slop:** No generic purple-on-white SaaS templates, no decorative emojis as UI icons, and no translucent glass over body copy or emergency alerts.
*   **Threshold Gating:** Areas with less than **5** reports (`MIN_REPORTS = 5`) are rendered neutrally, never with danger grades.