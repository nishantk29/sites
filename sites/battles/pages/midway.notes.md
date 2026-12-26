# Midway: working notes (first build 2026-12-22, second version 2026-12-25)

## State
- Built and playable from start to finish; open on the home page (`ready` in `battles.mjs`).
- How the pictures are built: `notes/midway.md`.
- `test/midway.test.mjs` checks the history, `test/midway-stages.test.mjs` the pictures; `test/e2e/play-midway.mjs` plays it in Chromium with every control.
- `public/midway/still.jpg` is the scene at 42 s, shown where WebGL is missing. Take it again if the art changes.
- The admirals' names leave the tags of Akagi (10:46) and Yorktown (about 1:15 pm) when they changed ship.
- Not checked: frame rate on a real phone, Safari.

## Decisions
- Art: a shin-hanga colour woodblock print (Japanese landscape prints of the 1920s to 1940s), whose colours follow the
  real hour from before sunrise to night. The style belongs to the time, but this is not a print from the time.
- One aircraft drawn is one aircraft, and ships, aircraft and people are at true size. Minutes near 10:20 are stretched. Only the glass
  chart and the small chart enlarge the ships.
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
  many Marine fighters flew (25 is used here, 15 lost; 14 to 16 in the sources).
- Torpedo planes: 41 flew, 35 lost and six back is the usual count (H-Gram 006); two more of VT-3 never landed aboard.
- Marine fighters: https://www.usni.org/magazines/naval-history/2024/june/marine-airs-dark-day-midway
- Flag changes: Nagumo 10:46, https://www.usni.org/magazines/proceedings/1955/june/five-fateful-minutes-midway ; Fletcher about 13:13 (Bates).
- Tracks: Bates 1948, http://midway1942.ru/docs/usn_doc_25.shtml. From Midway: Nagumo 314° 240 nm at 4:30, 315° 170 nm at
  7:00. US force 013° 202 nm at 4:30; TF 16 bore 065° 175 nm from Nagumo at 7:05. Positions after 9:17 are estimates,
  using Hiryū's reported place at 14:30 (31°15'N 179°05'W, from the ONI combat narrative).
- Dead by ship (Parshall and Tully): Kaga 811, Sōryū 711, Hiryū 392, Akagi 267, Mikuma 700. About 110 Japanese aircrew.
  Sōryū sank about 19:13, Kaga 19:25; Akagi about 5:00 and Hiryū about 9:00 on 5 June; Yorktown on 7 June.
- Three captured US airmen (Osmus, O'Flaherty, Gaido) were killed: https://www.history.navy.mil/about-us/leadership/director/directors-corner/h-grams/h-gram-068/h-068-2.html
- Art: Hasui made four war prints in 1937, https://www.emprivategallery.com/en/guide/hasui-life ; print stages and bokashi,
  http://mercury.lcs.mit.edu/~jnc/prints/process.html ; naval battle prints of 1894,
  https://www.history.navy.mil/browse-by-topic/exploration-and-innovation/steam-navy/sino-japanese-war/sino-japanese-prints.html
