# AMIN Design System (`Icy Precision` & `Midnight Indigo`)

## 1. Visual World & Polarity
- **Light Mode — "Icy Precision":** Crisp `#F5F7FC` cool icy canvas, pure `#FFFFFF` surface cards bounded by `1px solid #E2E7F4` hairlines, `#ECF0FA` silver-blue secondary pills, `#231A7A` Deep Indigo primary actions, and `#5B4CF5` Electric Violet accent cues.
- **Dark Mode — "Midnight Indigo":** `#0B0820` midnight-indigo canvas (zero pure `#000000`), `#141033` elevated cards with `rgba(180, 174, 255, 0.15)` borders, `#7C6BFF` OKLCH-calibrated violet accent, and `#F2F4FF` crisp foreground text.

## 2. Typography & Tabular Telemetry
- **Headlines (`Space Grotesk Variable`):** Tight `-0.025em` tracking, weights `600–700`, `text-wrap: balance`.
- **UI & Body (`Plus Jakarta Sans Variable`):** Weights `400–700`, unitless line-height `1.5`. Inputs `>= 16px` to prevent iOS Safari zoom.
- **Telemetry (`JetBrains Mono Variable`):** Strictly reserved for emergency numbers (`19`, `177`), time ranges (`06:00 – 12:00`), heatmap counts (`5–7`, `25+`), and coordinates (`tabular-nums`).
- **Arabic RTL (`Tajawal`):** Enforced when `dir="rtl"` with `letter-spacing: 0 !important` and CSS logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`).

## 3. Signature Surfaces & Motion
- **Signature Hero Card:** `#0F0A2A → #231A7A → #3729B8` gradient (`rounded-[24px]`), CSS micro-halftone dot fade from the bottom-start corner, and a crisp cyan/electric-violet iridescent geometric prism-shield SVG in the top-end corner.
- **Glassmorphism Boundary:** Frosted glass (`backdrop-blur-md`) applies ONLY to floating navigation/control chrome (`AppHeader`, `BottomNav`, map overlay pills), backed by opaque fallbacks under `@media (prefers-reduced-transparency: reduce)`. Body copy, forms, and alerts stay on solid surfaces.
- **Motion:** `< 300ms` UI transitions, `scale(0.97)` active press, spring `layoutId` segmented pills, `MotionConfig reducedMotion="user"`, and zero decorative animation in Red danger mode.

## 4. Anti-Slop Ban List
- No generic SaaS card uniformity (`rounded-[18px]` hairlines vs `rounded-[24px]` hero vs `rounded-full` primary CTAs).
- No indigo/violet bleeding into safety semantic states (`Green` / `Yellow` / `Red` stay strictly locked).
- No truncated emergency labels (`Police (DGSN)` and `Gendarmerie Royale` never elide).
- No WebGL/Three.js embeds.
