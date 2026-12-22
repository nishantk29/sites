# Midway: handoff notes (paused 2026-12-21, about 11 PM ET, half built)

## State
- Written: history (`public/js/midway/battle.js`), models, flight paths, shaders, renderer, camera, stylesheet, headline font.
- First screenshots at 0, 9 and 22 seconds were taken: the page loads and the shaders compile with no page errors in
  Chromium with software drawing. Only the one at 0 seconds has been looked at. Nothing else is checked: not later
  moments, phone, frame rate, controls, playing through, or tests.
- `pages/midway.mjs` has the player but not the prose. The line in `battles.mjs` is not `ready`.

## Next steps, in order
1. Look at 0, 9, 22, 36, 46, 56, 68, 76, 86, 90, 110, 126, 143, 155 and 172 seconds, then fix the art, sizes and camera.
2. Write the page prose: reading the picture, numbers, what is uncertain, about the art, sources. Keep `id="scale"`.
3. `test/midway.test.mjs`: on the field every second, clock and chapters in order, losses equal `lost`, three carriers
   burning by 10:30, Hiryū burning after 5 pm, no strike planes on deck at 10:20.
4. Font credit in `app.json`. Literata's file may lack the macron letters (ō, ū): check, and add a small subset if so.
5. `ready: true`, `node pages.mjs`, `npm run sync-ds`, play through at phone and laptop size, screenshots.

## Decisions
- Art: a shin-hanga colour woodblock print (Japanese landscape prints of the 1920s to 1940s), whose colours follow the
  real hour from before sunrise to night. The style belongs to the time, but this is not a print from the time.
- One aircraft drawn is one aircraft. Minutes near 10:20 are stretched. Ships are enlarged and spread out.
- Japanese decks: only the dawn strike is ranged on deck. At 10:20 the strike planes are in the hangars.
- Left out of the picture: Hornet's second strike, the later B-17 raids, Yorktown's scouts, Enterprise's fighters.

## Research (checked 2026-12-21, 4 June local time)
- Decks: Parshall, Dickson and Tully, https://digital-commons.usnwc.edu/cgi/viewcontent.cgi?article=2464&context=nwc-review
  Akagi landed patrol fighters at 9:51 and 10:10; the Japanese official history says attack planes were in the hangars.
- Fuchida's account is unreliable: https://digital-commons.usnwc.edu/cgi/viewcontent.cgi?article=1601&context=nwc-review
- Parshall 2022, https://www.usni.org/magazines/naval-history/2022/june/timeless-battle-evolving-interpretations
  Rearming was slower than Shattered Sword said. 20 Japanese warships and 264 aircraft met 25 US warships and 306.
  3,057 Japanese and 307 Americans dead; 248 carrier aircraft against about 150. He disputes that the torpedo
  squadrons' sacrifice is what cleared the way for the dive bombers.
- Isom's view on rearming: https://digital-commons.usnwc.edu/cgi/viewcontent.cgi?article=2466&context=nwc-review
- Strike sizes, losses, hits: https://www.usni.org/magazines/naval-history-magazine/2017/june/sinking-carriers
- Narrative and squadron losses: https://www.history.navy.mil/content/dam/nhhc/about-us/leadership/hgram_pdfs/H-Gram_006.pdf
  Disputed there: the course of Hornet's air group, McClusky's or Best's target mix-up, whose bomb hit Akagi, and how
  many Marine fighters flew (25 is used here, 16 lost).
- Tracks: Bates 1948, http://midway1942.ru/docs/usn_doc_25.shtml. From Midway: Nagumo 314° 240 nm at 4:30, 315° 170 nm at
  7:00. US force 013° 202 nm at 4:30; TF 16 bore 065° 175 nm from Nagumo at 7:05. Positions after 9:17 are estimates,
  using Hiryū's reported place at 14:30 (31°15'N 179°05'W, from the ONI combat narrative).
- Dead by ship (Parshall and Tully): Kaga 811, Sōryū 711, Hiryū 392, Akagi 267, Mikuma 700. About 110 Japanese aircrew.
  Sōryū sank about 19:13, Kaga 19:25; Akagi about 5:00 and Hiryū about 9:00 on 5 June; Yorktown on 7 June.
- Three captured US airmen (Osmus, O'Flaherty, Gaido) were killed: https://www.history.navy.mil/about-us/leadership/director/directors-corner/h-grams/h-gram-068/h-068-2.html
- Art: Hasui made four war prints in 1937, https://www.emprivategallery.com/en/guide/hasui-life ; print stages and bokashi,
  http://mercury.lcs.mit.edu/~jnc/prints/process.html ; naval battle prints of 1894,
  https://www.history.navy.mil/browse-by-topic/exploration-and-innovation/steam-navy/sino-japanese-war/sino-japanese-prints.html

## Checks on PR 354 (looked at 2026-12-21)
Two root checks fail, and both already fail on the base branch: the dark favicon link (`build.mjs`, shared, for the Cannae
thread) and the design standard
(own fonts, and spacing in `site.css`). `css/midway.css` adds four own-font entries to the second, the same kind as Cannae's;
they clear when the owner's one-font rule is limited to games (PR 331).
