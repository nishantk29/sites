// What every card's moving picture shares: a canvas that is not on the page, and a clock that runs only while its screen is up.

/** Gives a canvas that is not on a page the size the site's own code asks it for, and keeps its last frame readable. */
export function dress(canvas, wide, high) {
  Object.defineProperties(canvas, { clientWidth: { configurable: true, value: wide }, clientHeight: { configurable: true, value: high } });
  const get = canvas.getContext.bind(canvas);
  canvas.getContext = (kind, options) => get(kind, { ...options, preserveDrawingBuffer: true });
  return canvas;
}

/**
 * The card's side of the bargain with the homepage. `make(w, h, dense)` builds the picture, the first time its screen is in front,
 * w by h real pixels with `dense` of them to one on the page, and returns { draw(seconds), destroy }, or null to keep the still. A picture with a clock of its own adds wake() and rest(). Seconds count only while it plays.
 */
export function card(make) {
  let size = [1024, 683, 1], made = null, raf = 0, last = 0, clock = 0, gone = false;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    clock += Math.min(0.06, (now - (last || now)) / 1000); last = now;
    if (now - frame.drawn < 30) return; // thirty a second is plenty for a picture this size
    frame.drawn = now; frame.show.draw(clock);
  };
  frame.drawn = 0;
  let want = false;
  return {
    size(w, h, dense = 1) { size = [Math.round(w * dense), Math.round(h * dense), dense]; },
    /** Builds the picture ahead of its turn, so that arriving at it does not stop the page. */
    make() { return made ??= Promise.resolve().then(() => make(...size)).catch(() => null); },
    /** Resolves true once there is something to look at, and false when the still should stay. */
    async start() {
      want = true;
      const show = await this.make();
      if (gone) { show?.destroy(); return false; }
      if (!show || !want) return false;
      frame.show = show;
      if (!raf) { last = 0; show.wake?.(); show.draw(clock); raf = requestAnimationFrame(frame); }
      return true;
    },
    stop() { want = false; if (!raf) return; frame.show.rest?.(); cancelAnimationFrame(raf); raf = 0; },
    destroy() { this.stop(); gone = true; made?.then((show) => show?.destroy()); },
  };
}

/** Adds a typeface that travels inside the file, since the homepage does not serve the site's fonts. */
export async function face(name, bytes, weight = '400') {
  const font = new FontFace(name, bytes, { weight });
  await font.load();
  document.fonts.add(font);
}
