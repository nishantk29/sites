// Sticker shapes as SVG path strings, drawn on the 0..1000 board. Pure, so tests can check them without a browser.
export const BOARD = 1000;
export const SHAPES = ['circle', 'square', 'triangle', 'star', 'heart', 'cross'];
export const SIZES = { small: 90, medium: 150, large: 240 }; // sticker diameter in board units
const f = (n) => Math.round(n * 10) / 10;
const poly = (pts) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;

export function shapePath(shape, cx, cy, size) {
  const r = size / 2;
  switch (shape) {
    case 'circle': return `M${f(cx - r)} ${f(cy)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
    case 'square': return poly([[cx - r, cy - r], [cx + r, cy - r], [cx + r, cy + r], [cx - r, cy + r]]);
    case 'triangle': return poly([[cx, cy - r], [cx + r, cy + r * 0.8], [cx - r, cy + r * 0.8]]);
    case 'star': return poly(Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.42 : r;
      return [cx + d * Math.cos(a), cy + d * Math.sin(a)];
    }));
    case 'heart': {
      const k = r / 1.1, p = (x, y) => `${f(cx + x * k)} ${f(cy + y * k)}`;
      return `M${p(0, 1)}C${p(-1.4, 0)} ${p(-1, -1)} ${p(0, -0.4)}C${p(1, -1)} ${p(1.4, 0)} ${p(0, 1)}Z`;
    }
    case 'cross': {
      const t = r / 3;
      return poly([[cx - t, cy - r], [cx + t, cy - r], [cx + t, cy - t], [cx + r, cy - t], [cx + r, cy + t], [cx + t, cy + t],
        [cx + t, cy + r], [cx - t, cy + r], [cx - t, cy + t], [cx - r, cy + t], [cx - r, cy - t], [cx - t, cy - t]]);
    }
    default: return '';
  }
}

export const SHAPE_NAMES = { circle: 'circle', square: 'square', triangle: 'triangle', star: 'star', heart: 'heart', cross: 'cross' };
