// The things of the pictures to come are made before the reader gets there (public/js/engine/ahead.js). One that is missed is made on
// the spot, and a slow phone stands still while that is done: only a small one may be missed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toCome } from '../public/js/engine/ahead.js';

const BIG = 12000; // corners: a slow phone makes that many in about a sixtieth of a second, the time of one picture
for (const slug of ['cannae', 'red-cliffs', 'midway']) {
  const from = (file) => import(`../public/js/${slug}/${file}.js`);
  test(`${slug}: whatever is big in a picture was foretold, and no later than the picture`, async () => {
    const { kit, picture } = await from('scene'), { eyeAt } = await from('stages'), { DURATION: until } = await from('battle'), { PROPS, prop } = await from('props');
    const others = slug === 'midway' ? [await from('ships'), await from('wings')] : slug === 'red-cliffs' ? [await from('boats')] : [];
    const shape = (name, near) => (PROPS.includes(name) ? prop : others.map((o) => (o.SHIPS?.includes?.(name) ? o.ship : o.PLANES?.includes(name) ? o.plane : o.BOATS?.includes(name) ? o.boat : null)).find(Boolean))(name, near);
    for (const small of [true, false]) {
      const known = new Map(); let looks = 0; for (const key of toCome({ kit, small, until, eyeAt, picture })) if (key) { assert.ok(!known.has(key), `${key} is named twice`); known.set(key, looks); } else looks++;
      const at = {}, missed = new Map();
      const k = kit({ small, send() {}, near: (x, y, z) => Math.max(0.01, Math.hypot(x - at.x, y - at.y, z - at.z)), put(name, ...rest) { const key = rest[10] === false ? `${name}-` : name; if (!known.has(key) || known.get(key) * (until / looks) > at.t + 2) missed.set(key, at.t); } });
      for (let t = 0; t < until; t += 0.5) { eyeAt(t, at); at.t = t; const { stage, now } = picture(t, [at.x, at.y, at.z]); k.clear(700, now); stage.draw(k); }
      for (const [key, t] of missed) assert.ok(shape(key.replace('-', ''), !key.endsWith('-')).count < BIG, `${key}, wanted at ${t} s, was not foretold`);
    }
  });
}
