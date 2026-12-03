# AMIN (`amin-pwa`) — Product Truth

## Mission
AMIN is a privacy-first, mobile-first community safety and situational awareness Progressive Web App (PWA) for Morocco (with Casablanca as the primary live dataset and Rabat/Marrakech as preview cities). It empowers residents and commuters to:
1. Check anonymized neighborhood-level incident density (`>= 5` independent reports threshold before any area displays counts or shading).
2. Submit anonymous, non-punitive incident reports quantized to neighborhood/time buckets.
3. Access official emergency numbers (`19` Police DGSN, `177` Gendarmerie Royale) and locate nearby police stations offline-first.
4. Activate a 3-tier personal Safety Mode (**Green** Calm, **Yellow** Vigilant, **Red** Immediate Danger) with 0.8-second intentional hold protection, WhatsApp location drafting, and local-only dual-camera evidence capture.

## Stress-State Model
- **Calm (Green):** Everyday navigation, map exploration, and passive community reporting. Deep Indigo (`#231A7A`) & Electric Violet (`#5B4CF5` / `#7C6BFF`) carry brand confidence.
- **Vigilant (Yellow):** Heightened caution (`0.8s` press-and-hold). Warm Amber (`#B45309` / `#FBBF24`) signals attention without panic; surfaces GPS coordinates and trusted contact WhatsApp drafts.
- **Danger (Red):** Immediate distress (`0.8s` press-and-hold). High-contrast Crimson (`#DC2626` / `#EF4444` with `#FFFFFF` ink) isolates **Call Police (`19`)**, contact alerts, and local camera capture with zero decorative animation.

## Trilingual & RTL Contract
- **Languages:** French (`fr`, default), English (`en`), Arabic (`ar`).
- **Direction:** Full logical mirroring (`dir="rtl"` for `ar`, `dir="ltr"` for `fr`/`en`). `Tajawal` handles Arabic typography with `letter-spacing: 0 !important`.
- **Copy Integrity:** Every UI string lives in `src/i18n/{fr,en,ar}.json`. Legal notices, synthetic-preview banners, emergency disclaimers, and privacy commitments must remain verbatim across redesigns.
