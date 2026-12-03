# AMIN Design System Rules (v2 Flagship)

1. **Sources of Truth:** Read `tokens.json`, `DESIGN.md`, and `PRODUCT.md` before styling UI. Never introduce raw ad-hoc hex colors in components when a CSS token in `src/styles/tokens.css` exists.
2. **Safety Semantic Lock:** Never style Clear (`--status-clear`), Vigilant (`--status-vigilant`), or Emergency/Alert (`--alert` / `19` / `177`) with brand indigo/violet.
3. **Zero Truncation on Critical Labels:** Emergency buttons (`Police (DGSN)`, `Gendarmerie Royale`) and safety statuses must render completely without `...` ellipsis across `fr`, `en`, and `ar`.
4. **RTL First:** Use CSS logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`) instead of `ml-*`, `mr-*`, `left-*`, `right-*`.
5. **Tour & i18n Preservation:** Never rename or drop `[data-tour="..."]` attributes or `src/i18n/*.json` keys.
6. **Touch & Contrast Floor:** Minimum `44x44px` hit targets (`>= 48px` on primary/emergency CTAs), `>= 4.5:1` WCAG AA body text contrast, `>= 3:1` UI boundary/large text contrast.
