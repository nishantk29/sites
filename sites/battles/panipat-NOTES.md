# First Panipat, 1526: working notes (paused 2026-12-22, about 11 PM ET, at the coordinator's request)

Nothing here has been run or looked at in a browser yet. The page is not built and `battles.mjs` still says not ready.

## Done so far
- `public/js/panipat/battle.js`: chapters (7), units and keyframes, plus `CARTS`, `TOWN`, `DITCH` and gun `SHOTS` for the art. Untested.
- `public/js/panipat/sprites.js`: `paintSheet(rand)` paints every figure onto one 2048px canvas (horse archers, Afghan
  horsemen, foot, elephants, Babur under a parasol, the Sultan's elephant, carts, screens, guns, trees, town, tents,
  rocks, smoke, arrows). Written blind: view the sheet and fix the drawing before anything else.

## Next steps, in order
1. `public/js/panipat/ground.js`: paint the page on a 2048px canvas covering the field plus margin (world ±92).
   Buff burnished paper, picture inside x ±78, z ±76 with ruled gold, blue and red lines (plain margins, as in the
   1590s Baburnama copies; floral borders are later). Sage and buff ground with tufts, flowers and stones, hills and a
   gold sky strip along the north edge, the ditch and cut branches on the east (from `DITCH`), a silver-grey stream
   across the south-east corner (Babur dismounted by "standing water" after the battle), a cream text panel top right
   with پانی پت and ۹۳۲, and red captions بابر and ابراهیم.
2. `public/js/panipat/miniature.js`: `create(canvas, army)`. Own WebGL2 renderer: one textured ground quad, then
   camera-facing sprites sorted far to near (no depth test), 13 floats each (pos 3, size 2, uv 4, turn, flip, alpha,
   wash). Figures stay in profile whatever the tilt, which is the miniature's stacked view. Flip by which way the unit
   heads across the screen; fallen figures tip over, fade and stay. Smoke at `SHOTS`, arrows from t 47 to 86.
   Return null without WebGL2.
3. `main.js` (keep every camera yaw between 0.3 and 0.9 so the armies face each other across the screen),
   `pages/panipat.mjs`, `css/panipat.css`, `test/panipat.test.mjs`, the line in `battles.mjs`, font credit in `app.json`.
4. Fonts. Headline: Aref Ruqaa 700 (OFL), from npm `@fontsource/aref-ruqaa` (`aref-ruqaa-latin-700-normal.woff2`).
   Chosen over Mirza, Rozha One, Eczar and Gulzar after a side-by-side look: it reads as pen-written. Its Arabic is the
   Ottoman ruqaa hand, not Mughal nastaliq, so say only that it is a pen-drawn face. For the nastaliq in the picture:
   Noto Nastaliq Urdu (OFL, `@fontsource/noto-nastaliq-urdu`, 159 KB), subset to the letters used, loaded with the
   FontFace API before the ground is painted; skip the lettering if it fails.
5. The check: play it through in Chromium with every control; screenshots of the opening, the turn and the end at
   phone and laptop size.

## History (checked 2026-12-22)
- Babur's memoir is nearly the only detailed account, and it is the winner's. Beveridge translation:
  https://www.gutenberg.org/ebooks/44608 (Hindustan section, 932 AH). Thackston's translation is the modern one.
- From Beveridge: army counted at the Indus as 12,000 "good and bad". Reached Panipat 12 April. 700 carts joined with
  rawhide ropes "in the Rumi manner", mantelets between, town and suburbs on the right, ditch and branches on the
  left, sally places for 100 to 200 horsemen an arrow's flight apart. 7 or 8 days of waiting; a night attack by 4,000
  to 5,000 men failed without loss. Battle on Friday 8 Rajab, which Beveridge gives as 20 April; most books say 21.
- Order: right Humayun; left Muhammad Sultan Mirza and Mahdi Khwaja; centre Babur, with Chin Timur on its right and
  Khalifa on its left; vanguard Khusrau Kukuldash; reserve Abdul Aziz; flanking parties at both ends (Wali Qizil and
  Malik Qasim on the right; Qara Quzi and others on the left).
- Battle: the enemy came on fast, checked on seeing the defences; flanking parties wheeled to the rear and shot;
  wings advanced; Mahdi Khwaja on the left drove back a troop with an elephant; Ali Quli fired from in front of the
  centre, Mustafa from the left of the centre; the enemy's wings were crowded into its centre. From sun "spear-high"
  to noon. Ibrahim's body found in a heap of dead that afternoon.
- Where translations differ: Beveridge has the enemy lean towards Babur's RIGHT and the reserve sent right; the
  Thackston text I saw reads LEFT. Beveridge: 5,000 to 6,000 dead near Ibrahim and 15,000 to 16,000 "other dead";
  Thackston: 15,000 to 16,000 "all told". Both: later reports in Agra of 40,000 to 50,000.
- Babur's figure for Ibrahim: 100,000 men and about 1,000 elephants. Modern writers: 30,000 to 50,000 fighting men,
  elephants from a few hundred to 1,000; Babur 12,000 to 15,000, some say up to 25,000 with allies; 15 to 24 guns is
  repeated but Babur gives no number. Britannica: https://www.britannica.com/event/First-Battle-of-Panipat-1526 ;
  Panipat district: https://panipat.gov.in/first-battle
- Babur does NOT say the guns stampeded the elephants. That is a later retelling; several writers argue the
  encirclement and arrows did most of the work. Say so on the page.
- To verify before writing it: that captured elephants were brought to Babur "in herds" after the battle.
- Guesses to own up to on the page: compass directions (Babur facing south, town to the west), every distance and
  timing, how Ibrahim's army was drawn up, the share of dead shown (about 19,000 of 43,000 drawn).

## Art (checked 2026-12-22)
- Mughal painting starts a generation after the battle: Humayun brought Mir Sayyid Ali and Abd al-Samad from Persia
  in 1555; Akbar's workshop grew from about 30 to over 100 artists. Babur's memoir was translated into Persian in
  1589 and illustrated copies made about 1590 to 1600 (British Library Or 3714, about 1590-93; National Museum, New
  Delhi, about 1598, which has a two-page Battle of Panipat; V&A, Walters, Moscow). So the manner is about 65 years
  later than the battle and shows the arms and dress of Akbar's day, painted for Babur's grandson.
- Sources: https://www.metmuseum.org/essays/the-art-of-the-mughals-before-1600 ,
  https://www.vam.ac.uk/articles/the-arts-of-the-mughal-empire ,
  https://searcharchives.bl.uk/catalog/032-002800042 ,
  https://asia.si.edu/explore-art-culture/collections/collections-areas/southasian-himalayan/discovering-babur/writing-my-truth-the-mughal-emperor-babur/making-the-baburnama ,
  https://smarthistory.org/the-mughal-painting-tradition-an-introduction
- Side colours (warm coats for Babur, cool for the Sultan) are ours, for telling the sides apart.

## Where this stands (22 December 2026, paused for the usage window)

Built and pushed: the battle plays from start to end on the shared player (draft PR 358). Unit tests pass (18 of 18).

Browser play-through, `test/e2e/panipat.mjs` (run: `PW_DIR=/opt/node-tools node test/e2e/panipat.mjs <folder> light`):
- Laptop 1280 x 800, light: every control passed and the battle played start to finish.
- Phone 390 x 844, light: passed up to the Ctrl and wheel zoom, which failed because the script used the picture's old
  position after the page scrolled. The script now finds the picture again. Not yet re-run.

Since that run: the fallen are drawn as uncoloured ink figures (clear from far away), and the line under the title is shorter.

Next steps, in order:
1. Re-run the play-through, light then dark, and open the phone screenshots (opening, turning point, end).
2. Check reduced motion and the no-WebGL fallback (`#stage.is-flat`).
3. Run the root checks touched (design-standard, logo-tiles, foundation-check, check-requirements) and see CI on PR 358.
4. Update the PR text (tests run, what was viewed, what was not), copy the proof screenshots to
   `/mnt/project-files/battles/panipat/` and report.
