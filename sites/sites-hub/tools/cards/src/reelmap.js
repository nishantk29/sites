// Reelmap: the cinema marquee, changing its letters the way the site's sign does while you look something up.
import { marquee } from '../../../../reelmap/src/client/marquee.ts';
import letters from '../fonts/big-shoulders-letters.woff2';
import { card, dress, face } from './kit.js';
import { sight } from './off-page.js';

const SIGNS = [['Now showing', 'worldwide'], ['Looking for', 'your show'], ['Now showing', 'in Japan'], ['Looking for', 'that film'], ['Now showing', 'in Iceland']];
const HOLD = 4.6, WIDE = 620;

export function mount(canvas, { dark }) {
  return card(async (w, h) => {
    await face('Big Shoulders', letters, '800');
    globalThis.cardDense = w / WIDE; // build.mjs gives this to the sign as its pixel ratio
    const sign = marquee(dress(canvas, WIDE, Math.round((WIDE * h) / w)), { night: dark, alone: true, lines: SIGNS[0], services: 4 });
    if (!sign) return null;
    let up = 0;
    return { draw(t) { const n = Math.floor(t / HOLD) % SIGNS.length; if (n !== up) sign.say(SIGNS[up = n]); }, destroy: sign.destroy, rest: () => sight(false), wake: () => sight(true) };
  });
}
