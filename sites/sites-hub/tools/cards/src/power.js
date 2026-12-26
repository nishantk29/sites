// Power: the turning magnet and its ring of coils, in iron filings that follow the field.
import { plate } from '../../../../power/public/js/filings.js';
import { card, dress } from './kit.js';

const TURN = 0.9;

export const fixed = true; // the filings lie wide, so a taller space would only add emptiness round them

export function mount(canvas) {
  return card((w, h) => {
    dress(canvas, w, h);
    const art = plate(canvas, { only: 'magnet', loose: true });
    if (!art) return null;
    art.size(w, h, 1);
    return { draw(t) { art.draw({ time: t, angle: 0.5 + t * TURN }); }, destroy: () => canvas.getContext('webgl').getExtension('WEBGL_lose_context')?.loseContext() };
  });
}
