# sites-hub

A one-page directory of small sites by Hate the Spurs, served at https://sites.hatethespurs.com by a Cloudflare Worker with static assets.

- `data/sites.json`: which sites are listed, in order, with the folder (`dir`), the 3D object (`thing`) and a fallback fact line. The first screen and the screens after it follow this order.
- `card.json` in each site's own folder: its name, its sentence, its colours, its lettering and its art, as pointers into that site's own files. `scripts/cards.mjs` reads them and `npm run build` writes `public/cards.css`, so a site that changes its look or its words changes its screen here at the next release. See "Add a site".
- Layout: a first screen that says how many sites there are and lists them all, each a band of its own colour with its picture, then one full screen per site: a 3D object made from that site's subject, the name, what it does, one fact line read from the site's own data, and a link. A row of marks at the foot says which one you are on ("2 of 7") and jumps to any. No cards or boxes. This site draws its own top bar and footer (`scripts/site-identity.json`): leaded glass (`public/glass.js`, `public/glass.css`) with a pane in each site's own colour, which `scripts/cards.mjs` writes into `cards.css` as `--panes`. Words sit only on the dark red pieces. Without WebGL they are plain dark red.
- Scrolling settles one screen at a time (CSS scroll snap, no script taking the scroll over). `test/e2e/scroll.spec.js` scrolls all the way down and back with finger, wheel and page keys.
- Type: Shrikhand for the page title, the list on the first screen and text-page headings, each site's own lettering for its name on its screen (weights 400, 700 or 900), Gabarito for everything else (owner approved 2026-12-21). Both are SIL OFL 1.1, served from `public/fonts/` and set at the top of `public/site.css`. Shrikhand has one weight, so those headings are 400. The footer sign-off stays in the design system's Instrument Serif.
- 3D scene: `tools/stage/src` holds one file per object, and `panel.js` for a site that shows its own art, laid straight on the panel's colour with no frame or card behind it. `tools/cards` bundles that art, moving, into each site's `public/art/card.js` (`node tools/cards/build.mjs`, then `stills.mjs`); `scripts/card-art.test.mjs` fails when a site changes its art and the copy is stale. `node tools/stage/build.mjs` (after `npm i` in `tools/stage`) writes `public/stage-3d.js`, and `node tools/stage/stills.mjs` renders the pictures in `public/art`. The pictures are what you see without JavaScript, without WebGL or with reduced motion; `public/stage.js` fetches the scene only otherwise.
- `npm run build`: writes `public/index.html` from the data. `npm test` builds first, then runs the checks.
- `public/ds/`: a pinned copy of the shared nk design system (see `public/ds/ds.lock`). Don't edit it here; change the design-system repo, tag it, then copy it in.
- `public/_headers`: the security headers (strict CSP: everything is self-hosted). No Worker code runs.
- Deploy: `npx wrangler deploy` (workers.dev and preview URLs are off; custom domain in `wrangler.jsonc`).

## Add a site

1. Put a `card.json` in the site's folder:

   ```json
   {
     "name": "Power",
     "desc": "How the power system works, from the plant to your plug.",
     "descFrom": "public/index.html",
     "css": "public/site.css",
     "colours": { "tint": "--brand", "ink": "--on-brand", "mark": "--on-brand-2" },
     "font": "--font-display",
     "art": { "still": "public/art/card.webp", "motion": "public/art/card.js", "alt": "What the picture shows, in a sentence." }
   }
   ```

   `desc` must be a sentence that `descFrom` really says. Colours and font are custom properties in `css` (a file or a list of files); a plain `#` colour works if the stylesheet uses it. Dark mode comes from the stylesheet's `:root[data-theme="dark"]`. `weight` is 700 unless you say 400 or 900. `still` may be `{ "light": ..., "dark": ... }`, about 960 by 640.
2. Add a line to `data/sites.json`: `{ "host": "power", "dir": "sites/power", "fact": "..." }`. Leave `thing` out and the site's art stands up as a panel in the 3D scene; name an object from `tools/stage/src` to use that instead (then describe it in `ART` in `scripts/build.mjs`, and run `node tools/stage/build.mjs` and `node tools/stage/stills.mjs`). Add the site to `SITES` in `packages/foundation/components.mjs` too, so every 404 page lists it, and run `npm run sync-ds`.
3. Run `node tools/names.mjs` (needs `pip install fonttools brotli`) to cut the lettering for the name, then `npm test`.

`motion` is optional: a file that exports `mount(canvas, { dark })` and returns `{ start, stop, size, destroy }`, or null to keep the still. It may import files from its own folder. A picture that plays out and then rests sets `done` to true on what it returned, so the page stops redrawing it. It only runs while its screen is in front.

`scripts/site-cards.test.mjs` at the root fails a pull request that breaks a card: a missing file or colour, words the site no longer says, or text too faint to read.

## Other languages

The front page and Help come in many languages (`i18n/`, built into `dist/` at deploy by `scripts/i18n/site.mjs`). Machine translated; each page says no native speaker has read it. A changed English line shows in English until translated again. The deploy on merge only rebuilds an app whose own folder changed, so a change that is only under `scripts/i18n/` reaches the site at its next change here.
