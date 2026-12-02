# nk design system

One small, shared look for sites by Hate the Spurs: system type (SF Pro on Apple devices, Inter elsewhere), quiet neutrals, one accent, light and dark, glass only on the floating nav, and a "Made by Hate the Spurs" footer.

Plain CSS. No build step, no JavaScript.

## Files
- `css/tokens.css`: every token. Type scale, neutrals, the accent, status colours, spacing, radii, motion. Light and dark through `prefers-color-scheme`, with `[data-theme="light"|"dark"]` overrides for a manual toggle. Loads Inter from `../fonts/`.
- `css/base.css`: reset, type classes (`.display`, `.title1`–`.title3`, `.sub`, `.foot`, `.num`), `.wrap`, `.section` / `.section.alt`, focus ring, `.reveal`, reduced motion.
- `css/components.css`: `.nk-nav` (glass), `.nk-footer` (signature), `.nk-btn--primary|--secondary`, `.nk-search`, `.nk-field`, `.nk-head`, `.nk-score`, `.nk-stat`, `.nk-status[data-s]`, `.nk-bar`, `.nk-legend`, `.nk-rows`/`.nk-row`, `.nk-more` (details disclosure), `.nk-media`/`.nk-credit`, `.nk-tile`, `.nk-links`.
- `fonts/`: Inter variable (latin), SIL Open Font License in `inter-OFL.txt`.

## Use it in a site
Copy the package into the site's static folder at a pinned tag, then link the three files in order:

```html
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/site.css"> <!-- site-only layout, uses the tokens -->
```

Each site keeps a `ds.lock` (tag + commit) next to its copy and a small sync script that re-copies from a checkout of this repo. Change the system here, tag it, then sync each site. Site CSS should use tokens (`var(--ink)`, `var(--space-6)`) rather than raw values.

## Rules
- Headings 500, body 400, numbers 600. Upright, never italic. Tracking tightens as type grows.
- One accent per page. Status colours appear only in charts, glyphs and short labels.
- No gradients on content, no pill badges, no emoji, no equal card grids for stats.
- Glass (`.nk-nav`) only for chrome that floats over content; solid fallback when `backdrop-filter` or transparency is unavailable.
- Motion 120/240/400 ms, one ease; everything is off under `prefers-reduced-motion`.
- Text contrast at least 4.5:1 in both themes; 13px floor; 44px touch targets.

Figma source: "Promise Tracker redesign" file, page "Design system" (variables "Color" Light/Dark and "Space & radius", text styles, components).
