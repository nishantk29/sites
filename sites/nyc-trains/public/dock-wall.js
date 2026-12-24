// The tiled wall over a saved bike dock's counts: how many bikes, a bicycle, and one tile for each space.
// The card is redrawn every minute, so a wall that has not changed is moved into the new card rather than laid again.
const laid = new Map();
const dark = () => { const t = document.documentElement.getAttribute('data-theme'); return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };

/** box: where the wall goes, or null. dock: { id, b, e, free } as the feed counts them (b leaves out the electric ones). */
export async function dockWall(box, dock) {
  if (!box) return;
  const bikes = dock.b + dock.e, key = [bikes, dock.e, dock.free, box.clientWidth, dark()].join('|'), was = laid.get(dock.id);
  if (was?.key === key) { box.append(was.canvas); return; }
  const canvas = document.createElement('canvas');
  box.append(canvas);
  laid.set(dock.id, { key, canvas });
  try {
    const { tileWall } = await import('./wall/wall.js');
    await document.fonts.load('100px "Chau Philomene One"');
    const wall = await tileWall(canvas, { name: String(bikes), night: dark(), dock: { bikes, electric: dock.e, free: dock.free } });
    was?.wall?.destroy();
    if (!wall) { canvas.remove(); return; }
    laid.get(dock.id).wall = wall;
    const at = (e) => { const r = canvas.getBoundingClientRect(); wall.light(e.clientX - r.left, e.clientY - r.top); };
    canvas.addEventListener('pointermove', at, { passive: true });
    for (const n of ['pointerleave', 'pointercancel']) canvas.addEventListener(n, () => wall.light());
  } catch { canvas.remove(); }
}
