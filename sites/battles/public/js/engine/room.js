// How wide and tall a thing is on the page, asked once and kept until it changes. Asking the page itself in the middle of a
// frame makes the browser lay the whole page out again there and then, which on a phone costs as much as a crowd of men.
const rooms = new WeakMap();
export function room(el) {
  let r = rooms.get(el); if (r) return r;
  r = { wide: 0, tall: 0 }; const ask = () => { r.wide = el.clientWidth; r.tall = el.clientHeight; };
  ask(); rooms.set(el, r); new ResizeObserver(ask).observe(el); return r;
}
