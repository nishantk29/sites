# First Panipat, 1526: working notes

The battle plays from start to end on the shared player (draft PR 358 against `battles`). This file keeps what a later
change would need: how the picture is made, why the choices were made, how to check it, and the research with sources.

## How it is made
- `public/js/panipat/battle.js`: 7 chapters, the units and their movements, and the fixed things the art paints
  (`CARTS`, `TOWN`, `DITCH`) and when the guns fire (`SHOTS`). One figure is 100 men.
- `public/js/panipat/sprites.js`: `paintSheet(rand)` paints every figure with Canvas 2D onto one 2048px sheet.
- `public/js/panipat/ground.js`: `paintGround(...)` paints the manuscript page (paper, ruled borders, plain, hills,
  gold sky, ditch, ropes, and the Persian lettering once its font has loaded).
- `public/js/panipat/miniature.js`: its own small WebGL2 renderer. One ground sheet, then every figure as a flat
  painting that faces the viewer, sorted far to near. Figures stay in profile however the page is tilted, which is the
  stacked view of the 1590s battle scenes. The fallen tip over, lose their colour and keep their ink line; they stay.
  Any failure to set up drawing returns null, and the shared player then tells the battle in words.
- `public/js/panipat/main.js`: two sets of camera shots. A wide picture (laptop, phone on its side) uses `wide`; a
  nearly square one (phone, tablet upright) uses `tall`, which swings further round so the cart line fits corner to
  corner. They swap in place when the picture changes shape.
- Fonts: Aref Ruqaa 700 for headings (OFL, from npm `@fontsource/aref-ruqaa`). Chosen over Mirza, Rozha One, Eczar and
  Gulzar after a side-by-side look: it reads as pen-written. Its Arabic is the Ottoman ruqaa hand, not Mughal
  nastaliq, so the page calls it only a pen-drawn face. The lettering in the picture is Noto Nastaliq Urdu (OFL),
  cut down with `pyftsubset` to the few words used (17.6 KB).

## How to check it
- `npm test` in `sites/battles` (the Panipat file checks positions, phases, numbers, and what the page must say).
- `PW_DIR=<folder with playwright> node test/e2e/panipat.mjs <folder> light` (then `dark`): plays the whole battle in
  Chromium with every control at laptop and phone size, then checks reduced motion and a browser without WebGL2.
  Passed in both schemes on 22 December 2026.
- After changing `pages/panipat.mjs`: `node pages.mjs` here, then `npm run sync-ds` at the repo root, or the shared
  header and footer come out empty.
- After changing `app.json`: `npm run build-registry` at the repo root.

## Not done or not checked
- Not seen on a real phone, in Safari or Firefox, or with a screen reader. Frame rate was not measured on a device.
- Ideas: a short sound of the guns (off by default), the night raid as an extra chapter, more varied horse poses.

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
