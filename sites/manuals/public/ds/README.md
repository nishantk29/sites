# nk design system

One small, shared look for the Hate the Spurs sites, matching the Game Night hub: Geist type (self-hosted, SF Pro as the Apple fallback), warm paper, ink outlines, one accent per site, light and dark, and a Credits-style footer.

Plain CSS. No build step, no JavaScript. Current version: **3.0.0**. See `CHANGELOG.md`.

## Files
- `css/tokens.css`: every token. Type scale, neutrals, the accent, status colours, spacing, the one grid, radii, motion. Light and dark through `prefers-color-scheme`, with `[data-theme="light"|"dark"]` overrides for a manual toggle. Loads Geist from `../fonts/`.
- `css/base.css`: reset, type classes (`.display`, `.title1`–`.title3`, `.lead`, `.sub`, `.foot`, `.num`), `.wrap`, `.grid`, `.section` / `.section.alt`, focus ring, `.reveal`, reduced motion.
- `css/components.css`: `.nk-nav` (glass, accent brand dot), `.nk-footer` (signature), `.nk-btn--primary|--secondary`, `.nk-search`, `.nk-field`, `.nk-field-row`, `.nk-head`, `.nk-score`, `.nk-ring`, `.nk-stat`, `.nk-status[data-s]`, `.nk-bar`, `.nk-legend`, `.nk-rows`/`.nk-row`, `.nk-official`, `.nk-pager`, `.nk-filters`, `.nk-cz-*` (carousel controls; no autoplay), `.nk-more` (details disclosure), `.nk-media`/`.nk-credit`, `.nk-tile`, `.nk-links`.
- `fonts/`: Geist variable (latin), SIL Open Font License in `geist-OFL.txt`.

## Use it in a site
Copy the package into the site's static folder at a pinned tag, then link the three files in order:

```html
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/site.css"> <!-- site-only layout, uses the tokens -->
```

Each site keeps a `ds.lock` (tag + commit) next to its copy and a small sync script that re-copies from a checkout of this repo. Change the system here, tag it, then sync each site. Site CSS should use tokens (`var(--ink)`, `var(--s6)`, `var(--margin)`) rather than raw values.

## Rules
- Headings 700 (`--w-heavy`), labels 500, body 400, numbers 500 tabular. Upright, never italic. Tracking tightens as type grows. Body is 17px; 13px is for credits and legal lines only.
- Outlines are 3px ink (`--line`). Corners are 4px. Shadows are hard offsets with no blur.
- One accent per page. Status colours appear only in charts, glyphs and short labels. Use `--st-*-text` for label colour (fills are not always 4.5:1).
- One container and one grid: every section uses `.wrap` (and `.grid` when a column layout is needed) so they share a left edge.
- No gradients on content, no pill badges, no emoji, no equal card grids for stats.
- The nav is solid paper (no glass).
- Motion 120/240/400 ms, one ease; everything is off under `prefers-reduced-motion`.
- Text contrast at least 4.5:1 in both themes; 44px touch targets.

Figma source (v2 era; not updated for v3): "Promise Tracker redesign" file. v2 mocks live in the run folder (`forge/runs/promises-1122/mock-v2` and `figma/v2`); placing frames in the Figma file is pending MCP quota.
