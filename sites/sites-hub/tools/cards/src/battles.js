// Battles: Cannae laid as a floor in cut stone. It plays the closing ring, then rests while a lamp moves over it.
import { floor } from '../../../../battles/public/js/plates/floor.js';
import { card } from './kit.js';

const PLAYS = 9, RESTS = 7;

export function mount(canvas) {
  return card((wide_, high, dense) => {
    const width = wide_ / dense, height = high / dense;
    const plate = floor(canvas, { width, height, dpr: dense, broken: true });
    if (!plate) return null;
    const wide = (width / height) * 100;
    return {
      draw(t) { const at = t % (PLAYS + RESTS); plate.light(wide * (0.5 + 0.34 * Math.sin(t * 0.42)), 42 + 26 * Math.cos(t * 0.31)); plate.frame(Math.min(at, PLAYS)); },
      destroy: plate.destroy,
    };
  });
}
