# Design Language: Icy Precision & Midnight Indigo

> **Reusable Visual System & Engineering Spec**  
> A dual-theme, neo-futuristic minimalist design language combining crisp icy-white daytime clarity, deep midnight-indigo dark mode, electric-violet brand energy, oversized geometric display typography, and tactile iridescent/halftone accents.

---

## 1. Core Design Philosophy

- **Editorial Authority + Calm Utility:** Pair bold, tightly tracked geometric headlines with calm, scannable hairline bento cards. Every screen gets **one** signature bold moment (e.g., a deep-indigo hero card or 3D/iridescent focal mark); everything else stays structured and quiet.
- **Dual-Theme Native:** Light Mode (*Icy Precision*) is cool, airy, and crisp—never muddy beige or flat gray. Dark Mode (*Midnight Indigo*) uses stepped deep-indigo luminance—never pure `#000000` black or flat charcoal.
- **Safety & Semantic First:** Brand accents (Deep Indigo / Electric Violet) must never compete with or dilute semantic status colors (Safe Green, Caution Amber, Danger Crimson).
- **Zero-Regression Ergonomics:** High-craft aesthetics never compromise touch targets, contrast, RTL mirroring, or 60fps mobile performance.

---

## 2. Color System & Semantic Tokens

### Light Mode — "Icy Precision" (`[data-theme="light"]`)
| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F5F7FC` | Base screen background (cool icy alabaster) |
| `--bg-desk` | `#E9EEF9` | Outer desktop backdrop framing mobile shells |
| `--bg-surface` | `#FFFFFF` | Primary cards, modals, and list containers |
| `--bg-subtle` | `#ECF0FA` | Bento metric tints, secondary pill buttons, inactive tracks |
| `--border-subtle` | `#E2E7F4` | Default `1px` hairline card & row borders |
| `--border-strong` | `#C7D1EB` | Hover borders, inputs, active outlines |
| `--brand-primary` | `#231A7A` | Primary CTAs, display headlines, active brand icons |
| `--brand-hover` | `#1A1260` | Primary button hover/active state |
| `--brand-accent` | `#5B4CF5` | Electric violet pills, badges, focus rings, active tabs |
| `--brand-soft` | `#EEECFE` | Soft violet icon wells and active pill backgrounds |
| `--text-primary` | `#0F1226` | Primary headings and body copy (`>= 4.5:1` AA) |
| `--text-secondary` | `#4A516E` | Subtitles, metadata, helper text (`>= 4.5:1` AA) |
| `--hero-gradient` | `linear-gradient(135deg, #0F0A2A 0%, #231A7A 60%, #3729B8 100%)` | Signature hero cards & brand focal panels |

### Dark Mode — "Midnight Indigo" (`[data-theme="dark"]`)
| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#0B0820` | Base dark screen background (deep midnight indigo) |
| `--bg-desk` | `#060414` | Outer desktop backdrop |
| `--bg-surface` | `#141033` | Level-1 elevated cards (replaces drop shadows) |
| `--bg-elevated` | `#1E184A` | Level-2 modals, bottom sheets, active controls |
| `--bg-subtle` | `#1A153E` | Secondary pills, nested containers, inactive tracks |
| `--border-subtle` | `rgba(180, 174, 255, 0.15)` | Subtle luminous hairline borders |
| `--border-strong` | `rgba(180, 174, 255, 0.28)` | Focus states, active card outlines |
| `--brand-primary` | `#7C6BFF` | OKLCH-calibrated violet CTA & active states |
| `--brand-hover` | `#9183FF` | Hover/active violet state |
| `--brand-soft` | `rgba(124, 107, 255, 0.16)` | Tinted dark icon wells and active tab capsules |
| `--text-primary` | `#F2F4FF` | Soft off-white primary text (prevents halation) |
| `--text-secondary` | `#A8AED1` | Muted indigo-slate secondary copy |

### Locked Semantic Status Tokens (Both Modes)
- **Safe / Success:** `#059669` (Light) / `#34D399` (Dark)
- **Caution / Warning:** `#B45309` on `#FEF3C7` (Light) / `#FBBF24` on `#2D220B` (Dark)
- **Danger / Emergency:** `#DC2626` (Light) / `#EF4444` (Dark) with `#FFFFFF` text (`>= 4.5:1` contrast)

---

## 3. Typography System

### Font Stack
- **Display & Headlines (LTR):** `Space Grotesk` (weights `600–700`, tight `-0.025em` tracking).
- **UI & Body Copy (LTR):** `Plus Jakarta Sans` (weights `400–700`, crisp geometric legibility with full diacritic support).
- **Metrics, Numbers & Timestamps:** `JetBrains Mono` (or `font-variant-numeric: tabular-nums` so numbers align cleanly).
- **Arabic / RTL (`[dir="rtl"]`):** `Tajawal` with `letter-spacing: 0 !important` to preserve natural Arabic ligatures.

### Type Scale
| Role | Size / Line-Height | Weight & Tracking | Usage |
| :--- | :--- | :--- | :--- |
| **Display Hero** | `28–36px` / `1.08` | `700` / `-0.025em` | Hero card titles, onboarding headlines |
| **Screen Title (H1)** | `22–26px` / `1.15` | `700` / `-0.02em` | Top-of-screen page titles |
| **Metric Figure** | `24–32px` / `1.10` | `600` / `-0.02em` | KPIs, counts, emergency numbers (`tabular-nums`) |
| **Section Header (H2)** | `16–18px` / `1.25` | `600` / `-0.01em` | Card titles and feed section headings |
| **Body Copy** | `14–16px` / `1.45` | `400–500` / `0em` | Paragraphs, list descriptions, inputs (`>= 16px` on mobile inputs) |
| **Pill / Badge Label** | `11–12px` / `1.0` | `700` / `+0.06em` | Category chips, status pills, uppercase tags |

---

## 4. Layout, Spacing & Surface Hierarchy

### Spatial Grid & Radii
- **Grid:** Strict `8px` spatial rhythm (`4px` micro-adjustments for icon/text alignment).
- **Mobile Shell:** `max-width: 430px`, `16px` horizontal screen padding, `12px–14px` vertical gap between cards.
- **Border Radii:**
  - `sm`: `10px` (inner tags, small buttons)
  - `md`: `14px` (inputs, nested rows)
  - `lg`: `18px` (standard bento cards)
  - `hero`: `24px` (signature hero cards, map frames)
  - `sheet`: `26px` (bottom sheets & floating drawers)
  - `full`: `9999px` (primary CTA pills, badges, segmented toggles)

### Card Differentiation (Never Make All Cards Identical)
1. **Hero Surface:** Deep-indigo gradient (`--hero-gradient`) with subtle micro-halftone dot pattern and iridescent geometric SVG/3D accent.
2. **Primary Bento Card:** `--bg-surface` with `1px solid var(--border-subtle)` and subtle cool elevation.
3. **Tinted Utility Surface:** `--bg-subtle` fill with zero shadow for nested rows, secondary actions, and metadata chips.
4. **Floating Chrome (Glassmorphism):** Frosted `backdrop-filter: blur(16px)` **strictly limited** to sticky headers, floating bottom tab bars, and map overlay pill rails. Never place body copy or forms on translucent glass. Always provide an opaque fallback for `@media (prefers-reduced-transparency: reduce)`.

---

## 5. Tactile 3D, Halftone & Iconography Rules

- **Iridescent Geometric Focal Marks:** Use lightweight GPU-composited SVG prisms/shields/rings with crisp cyan-to-violet rim highlights (or pre-rendered transparent WebP assets) instead of heavy WebGL canvases.
- **Micro-Halftone Texture:** Apply subtle radial dot-matrix patterns at `6–10%` opacity in the bottom-start corner of dark hero cards for tactile depth without visual noise.
- **Iconography:** Unified geometric stroke weight (`1.75px` Lucide or Phosphor Regular/Fill). Use diagonal northeast arrows (`↗`) on bento teaser cards to signal navigation/expansion.

---

## 6. Motion & Micro-Interaction Guidelines

- **Speed:** Standard UI transitions `< 300ms`; exits faster than entrances.
- **Easing:** Never use `ease-in` on entrances. Use crisp spring physics or `cubic-bezier(0.22, 1, 0.36, 1)`.
- **Tactile Feedback:**
  - Buttons & interactive cards: `active:scale-[0.97]` press compression.
  - Segmented controls & active tabs: Smooth spring `layoutId` pill glide.
  - Press-and-hold critical actions: Smooth linear/radial progress fill matching the hold duration.
- **Accessibility:** Always honor `prefers-reduced-motion: reduce` by replacing spatial slides with instant opacity fades.

---

## 7. Accessibility, RTL & Anti-Slop Guardrails

### Accessibility & Internationalization
- **Contrast:** Pass WCAG 2.2 Level AA (`4.5:1` normal text, `3:1` large text/UI) and APCA (`Lc >= 75` body, `Lc >= 60` headings).
- **Touch Targets:** Minimum `44×44px` for all interactive icons/buttons; `>= 48px` height for primary CTAs and critical actions.
- **RTL Parity:** Always use CSS logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`) and mirror directional icons in `dir="rtl"`.
- **Zero Text Truncation on Critical Actions:** Never ellipsis-clip emergency, safety, or primary action labels.

### Anti-Slop Ban List
- No generic purple-on-white SaaS templates with identical drop shadows on every card.
- No decorative emojis used as UI icons.
- No pure `#000000` dark mode backgrounds or pure `#FFFFFF` text on dark cards.
- No translucent glass behind long-form body text or emergency alerts.
- No heavy WebGL/Spline embeds that drop mobile frame rates below 60fps.