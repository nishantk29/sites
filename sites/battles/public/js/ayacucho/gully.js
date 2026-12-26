// Chapter 5, "Monet in the gully", on the cloth: a woven picture drawn from the same units (cloth.js). The shuttle lays it in
// from the foot of the picture.
import { mountMoment } from '../engine/moment.js';
import { MOMENT } from './battle.js';
import { loom, viewFor } from './loom.js';

export function mountGully(player) {
  const edge = document.createElement('i'); edge.className = 'gully__edge';
  mountMoment({
    player, ...MOMENT,
    * art(canvas, { width, height, dpr }) {
      const cloth = yield* loom(canvas, viewFor(width, height), { width, height, dpr });
      return cloth && { frame: ({ t, clock }) => cloth.frame(t, clock), destroy: () => canvas.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext() };
    },
    reveal(box, k) {
      const top = `${((1 - k) * 100).toFixed(2)}%`;
      if (!edge.isConnected) box.append(edge);
      box.style.clipPath = `inset(${top} 0 0 0)`; edge.style.top = top;
    },
  });
}
