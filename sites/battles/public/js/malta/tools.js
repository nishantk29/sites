// Small sums used all over this picture.
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const set = (...list) => list.map(rgb);
export const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const ease = (n) => { const u = clamp(n); return u * u * (3 - 2 * u); };
export const chance = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
