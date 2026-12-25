
## Movement pass (the usual picture)

- Figures are flat paintings, so movement is a choice of painted pose, made in `public/js/panipat/moves.js` from the ground a unit has covered: a horse stands, walks (two steps) or gallops (flung out, gathered); foot soldiers and elephants take two steps; each figure has its own beat. A unit that stands does not walk (`test/panipat-moves.test.mjs`).
- Matchlock men wait (some blowing on the match), then load, blow and fire each in his own turn from clock 33 to 78. Elephants throw up their trunks and some turn back as `wild` rises. A third of each flanking party shoots over the horse's tail while it gallops.
- The fallen are swapped for a horse on its side and a man on his back (`more.js`), where they fell, washed but still in their side's colour.
- Side colour is carried by coats and horse housings: Babur warm, the Sultan cool. Tents follow.
- Outside the armies (`extras.js`): both camps, baggage oxen, a well, cut branches by the ditch, grass clumps, kites that gather after clock 80, townspeople on the roofs. The ground has a stream, a road, ploughed plots, and earth trodden pale behind the Sultan's advance. The light goes from early morning to noon by clock 76.
- Cameras stand at 40 to 62 and glide; the last pulls back to about 104.
- The elephants come on in two loose ranks, 6.4 apart, in sizes from 0.84 to 1.14 (`miniature.js`, `ranked`): in one line at one size they read as a staircase. Their number and path are still `UNITS`.
