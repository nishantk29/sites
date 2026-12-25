// Battles: Cannae laid as a floor in cut stone. It plays the closing ring, then rests while a lamp moves over it.
import { floor } from '../../../../battles/public/js/plates/floor.js';
import { card } from './kit.js';

const PLAYS = 9, RESTS = 7;

export function mount(canvas) {
  return card((width, height) => {
    const plate = floor(canvas, { width, height });
    if (!plate) return null;
    // The floor fades out along its foot to meet the page. A panel has an edge there, so the fade falls below it.
    const gl = canvas.getContext('webgl'), view = gl.viewport.bind(gl), below = Math.ceil(height * 0.045);
    gl.viewport = () => view(0, -below, width, height + below);
    const wide = (width / height) * 100;
    return {
      draw(t) { const at = t % (PLAYS + RESTS); plate.light(wide * (0.5 + 0.34 * Math.sin(t * 0.42)), 42 + 26 * Math.cos(t * 0.31)); plate.frame(Math.min(at, PLAYS)); },
      destroy: plate.destroy,
    };
  });
}
