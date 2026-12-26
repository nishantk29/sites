# Midway: seen from among the crews (second version, 25 December 2026)

Still a Japanese woodblock landscape of the 1920s to 1940s, but the reader now stands inside the sheet: on a flight deck, in a gun pit, beside a
squadron. The day is sixteen pictures, each a small world of its own in metres at true size. The old view of the whole sea from above is gone; a
small chart in the title band keeps the way.

- `battle.js` is the history: hours, steps, squadrons, losses, bombs. Everything else reads it.
- `stages.js`: the sixteen pictures. Each says where it is, who is in it, and the reader's path (`eye`). A break between pictures is a clean cut: a
  new sheet is wiped in, and Next sets the reader down instead of flying 250 miles.
- `scene.js`: the kit the pictures are arranged with (`near`, `put`, `hulls`, `trails`, `lamps`) and the order of printing.
- Things (a carrier) are made ahead, in the order the reader meets them: `engine/ahead.js` looks through the pictures and `studio.js`
  makes what it finds in idle moments. A new big thing needs nothing more than to stand in `stages.js`; `test/ahead.test.mjs` checks it is found in time.
- `ships.js`, `wings.js`, `props.js`, `crew.js`: what is carved, each thing in a close cut and a far one. On a small screen the far cut is used sooner.
- `drill.js`: what the crews do, as poses on the clock. `day.js`: the colours of the hour. `clouds.js`: the cloud strip.
- `woodblock.js`: the inks. A flat colour, one indigo block for the shade, a wiped sky and sea, and the key line last.
- `chart.js`: the clock, the line that says where the reader stands, and the chart.
- The close-up (`dive.js`, `glass.js`, 83.4 to 98) is the glass chart from the first version. Only it uses `flight.js` now.

Things to know before changing it:
- Next lands one second before each step (0, 31, 49, 63, 80, 97, 113, 129, 148, 172). Judge those pictures first, then the seconds between.
- Judge a picture at the page's own shape: nearly square on a laptop, 390 by 343 on a phone.
- Never more aircraft than `battle.js` says are flying, and a loss in the picture on the same second as in `battle.js`. `test/midway-stages.test.mjs`
  counts them, and also holds the eye height, the men on the deck, no popping in, bombs and torpedo hits, and the names.
- Smoke and thrown water are the heavy things, not the men. The busiest picture on a phone (147 s) is about 600,000 corners.
- Names are cut out in ink, because they stand on white cloud as often as on black smoke.
- The no-WebGL still is one picture that does not follow the steps, so the place line is hidden there.
