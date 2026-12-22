# Agincourt: where it stands (paused 2026-12-21, about 11 PM ET)

Work in progress. Loads in Chromium with no script errors. Looked at once at laptop size, seven moments (0, 20, 35, 55, 74, 97, 120):
the look works. Not yet looked at: phone, dark mode, the page under the picture.

## Built
- `public/js/agincourt/battle.js`: seven chapters, 120 seconds, 40 men per figure. `ESTIMATES` and each unit's `counts`
  give three army sizes (12,000 v 9,000; 15,000 v 8,000; 24,000 v 6,000). The totals add up; the split is our estimate.
- `figures.js`: jointed people and horses painted from five directions (looked at on a test sheet, before the last slimming pass).
- `page.js`: vellum, ivy border, field, sky panel that stands up at the back, trees, castle, banners.
- `illumination.js`: WebGL2 renderer, sorted far to near with no depth buffer; gold has its own mask and glints.
- `main.js`, `css/agincourt.css`, `pages/agincourt.mjs` (text and sources), Grenze Gotisch font, registry line.

## Next step
1. Fix what the first look showed: units that have left keep their name tags (move them far off the page at the end); woods hide part of
   "Azincourt" and "Tramecourt"; arrows at t = 55 clump into a dark tangle; too many mallets in the air at t = 74; tags overlap at t = 35;
   the raid at t = 97 hides behind the houses. Then check the whole-page view.
2. `test/agincourt.test.mjs`, modelled on `battle.test.mjs`. French units end near z = -62 and fade out by design.
3. Font credit and art note in `app.json`; run the battles tests, then `npm run precheck`.
4. CI: `design-standard` (own fonts) and `logo-tiles` (dark favicon link in the shared page head) are red on the base branch too;
   those files belong to the Cannae thread.
5. Play it all in Chromium with every control, at phone and laptop size, light, dark and reduced motion. Check speed on a phone:
   there are three large textures. Opening, turning point (t about 74) and end screenshots go to the owner.

## To check in the text
- Vendome, Bar and others: only arms drawn in `page.js` ARMS exist. The arms were drawn from memory; check them.
- Wavrin "with the French army as a boy", the Boucicaut Hours link and the 112 English dead need a last look at the source.
- "Monstrelet: about 1,600" is from the Johnes translation; the British Heritage page gives him 600.
- "Some historians now look elsewhere": Sutherland 2005 (Journal of Conflict Archaeology 1.1), Livingston 2023
  (Journal of Medieval Military History XXI). Add both to the sources.

Sources read in full: the Gesta translation and Monstrelet's battle chapters. The rest were read as search excerpts; links are on the page.
