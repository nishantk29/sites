// Shared arcade engine: virtual playfield size, seeded random, local saves, tiny synthesized sound, and a fixed-timestep loop.
// Nothing here touches the network. Everything a player earns (best scores, settings, last played) lives in localStorage only.
export const W = 360;
export const H = 540;
export const PAL = { ink: '#10122E', paper: '#ECEEFF', clay: '#E39A78', pine: '#9CCB8F', sky: '#8FB5E0', lilac: '#B9A6E0', barley: '#EFCB6A', iron: '#B9C2CC' };

export function rng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rectsOverlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// localStorage, or an in-memory stand-in where the browser refuses it (private mode, tests).
export function makeDb(storage) {
  let ls = storage;
  if (ls === undefined) { try { ls = globalThis.localStorage; ls.setItem('arcade:probe', '1'); ls.removeItem('arcade:probe'); } catch { ls = null; } }
  const mem = new Map();
  const get = (k, d = null) => {
    try { const raw = ls ? ls.getItem('arcade:' + k) : mem.get(k); return raw == null ? d : JSON.parse(raw); } catch { return d; }
  };
  const set = (k, v) => { const raw = JSON.stringify(v); try { if (ls) ls.setItem('arcade:' + k, raw); else mem.set(k, raw); } catch { mem.set(k, raw); } };
  return {
    get, set,
    best: (key) => get('best:' + key, 0),
    // Records a finished run; true when it is a new best.
    submit(key, score) { if (score > get('best:' + key, 0)) { set('best:' + key, score); return true; } return false; },
  };
}
export const db = makeDb();

// Sound is a handful of synthesized blips. Off until the player turns it on; a mute toggle sits in every game's bar.
export function makeAudio(store = db) {
  let ac = null;
  let on = store.get('sound', false) === true;
  const ctx = () => {
    if (!ac) { const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (A) ac = new A(); }
    if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  };
  return {
    get on() { return on; },
    toggle() { on = !on; store.set('sound', on); if (on) this.blip(660, 0.06); return on; },
    blip(freq = 440, dur = 0.05, type = 'square', vol = 0.035) {
      if (!on) return;
      const c = ctx();
      if (!c) return;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      o.connect(g); g.connect(c.destination);
      o.start(); o.stop(c.currentTime + dur + 0.02);
    },
  };
}

// A 60 Hz fixed-timestep loop: step() runs in whole 1/60 s ticks whatever the display rate, draw(part) once per frame, where
// part (0 to 1) is how far the screen is into the next tick, for games that place fast things between ticks.
// It only runs while started, so a paused or finished game costs nothing.
export function createLoop({ step, draw, raf = (f) => requestAnimationFrame(f), caf = (i) => cancelAnimationFrame(i), now = () => performance.now() }) {
  const dt = 1000 / 60;
  let id = 0, last = 0, acc = 0, running = false;
  const frame = (t) => {
    if (!running) return;
    // a 60 Hz screen's frames wobble by a fraction of a millisecond; counting each as exactly one step keeps motion even
    const gap = Math.min(t - last, 100);
    acc += Math.abs(gap - dt) < 2 ? dt : gap;
    last = t;
    let n = 0;
    while (acc >= dt - 0.01 && n < 5) { step(); acc = Math.max(0, acc - dt); n++; }
    if (n === 5) acc = 0;
    draw(acc / dt);
    id = raf(frame);
  };
  return {
    start() { if (running) return; running = true; last = now(); acc = 0; id = raf(frame); },
    stop() { running = false; caf(id); },
    get running() { return running; },
  };
}

export const calmMotion = () => !!(globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

// Text helper used inside playfields.
export function label(c, text, x, y, { size = 15, color = PAL.paper, align = 'left', weight = 700 } = {}) {
  c.font = `${weight} ${size}px Geist, system-ui, sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color;
  c.fillText(text, x, y);
}

// Level progress per game, saved locally: stars and best score per cleared level; the next level opens when one is cleared.
export const LEVELS = 300;
export function levelProgress(store, id) {
  const k = 'lv:' + id;
  const get = () => store.get(k, { stars: {}, best: {}, last: 1 });
  return {
    get,
    // the first level not yet cleared (at most LEVELS)
    unlocked() { const p = get(); let n = 1; while (p.stars[n] && n < LEVELS) n++; return n; },
    last() { return Math.min(get().last || 1, this.unlocked()); },
    setLast(n) { const p = get(); p.last = n; store.set(k, p); },
    record(n, stars, score) {
      const p = get();
      p.stars[n] = Math.max(p.stars[n] || 0, stars);
      p.best[n] = Math.max(p.best[n] || 0, score);
      p.last = Math.min(n + 1, LEVELS);
      store.set(k, p);
    },
  };
}
// A stable seed for level n of a game.
export const levelSeed = (id, n) => { let h = 2166136261; for (const c of `${id}:${n}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
