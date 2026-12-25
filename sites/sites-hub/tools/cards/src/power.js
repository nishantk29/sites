// Power: the turning magnet and its ring of coils, in iron filings that follow the field.
import { plate } from '../../../../power/public/js/filings.js';
import { card, dress } from './kit.js';

const GROUND = { light: [0.09, 0.33, 0.27], dark: [0.055, 0.22, 0.18] }, TURN = 0.9;

export function mount(canvas, { dark }) {
  return card((w, h) => {
    dress(canvas, w, h);
    const art = plate(canvas, { only: 'magnet' });
    if (!art) return null;
    // The site lays the filings straight onto its page; here they need a ground of their own.
    const gl = canvas.getContext('webgl'), clear = gl.clearColor.bind(gl);
    gl.clearColor = () => clear(...(dark ? GROUND.dark : GROUND.light), 1);
    art.size(w, h, 1);
    return { draw(t) { art.draw({ time: t, angle: 0.5 + t * TURN }); }, destroy: () => gl.getExtension('WEBGL_lose_context')?.loseContext() };
  });
}
