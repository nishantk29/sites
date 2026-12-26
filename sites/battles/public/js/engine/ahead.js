// Looks through a battle seen from among the men for the things its pictures will need, so that studio.js can have each of them made
// before the reader gets there. Made only when they came into view, a carrier or a marsh held the picture up for a fifth of a second.
const STEP = 2; // seconds of the battle between one look and the next

/**
 * The name of every thing, once, in the order the reader meets them: each picture is laid out on a list instead of the canvas.
 * `picture(t, eye)` gives a moment's `stage` and what its kit is told (`now`). A `null` in between is only a place to pause.
 */
export function* toCome({ kit, small, until, eyeAt, picture }) {
  const met = new Set(), found = [], at = {};
  const k = kit({
    small, send() {}, near: (x, y, z) => Math.max(0.01, Math.hypot(x - at.x, y - at.y, z - at.z)),
    put(name, x, y, z, size, turn, lean, roll, tall, tint, spare, nearly = true) { const key = nearly ? name : `${name}-`; if (!met.has(key)) { met.add(key); found.push(key); } },
  });
  for (let t = 0; t < until; t += STEP) {
    eyeAt(t, at); const { stage, now } = picture(t, [at.x, at.y, at.z]);
    k.clear(700, now); stage.draw(k); yield* found.splice(0); yield null;
  }
}
