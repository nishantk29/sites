// All the sound, made by the page: a celesta, a plucked bass and a clock that keeps the time. Nothing is downloaded.
// The waltz is ours. It gains a part as the floor fills with shine, and hurries when the night is nearly over.
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
// sixteen bars of three: the bass, the chord above it
const BARS = [[45, [60, 64, 69]], [40, [59, 64, 68]], [43, [59, 62, 67]], [38, [57, 62, 66]], [41, [57, 60, 65]], [36, [55, 60, 64]], [35, [57, 62, 65]], [40, [56, 62, 64]],
  [45, [60, 64, 69]], [40, [59, 64, 68]], [43, [59, 62, 67]], [38, [57, 62, 66]], [41, [57, 60, 65]], [38, [57, 62, 65]], [40, [56, 59, 64]], [45, [60, 64, 69]]];
// the tune, in eighths: [when, note, how long]
const AIR = [[0, 76, 2], [2, 81, 1], [3, 80, 1], [4, 81, 2], [6, 83, 3], [9, 80, 1], [10, 76, 2], [12, 79, 2], [14, 83, 1], [15, 81, 1], [16, 79, 2], [18, 78, 4], [22, 74, 2], [24, 77, 2], [26, 81, 1], [27, 79, 1], [28, 77, 2], [30, 76, 3], [33, 79, 1], [34, 84, 2], [36, 83, 2], [38, 81, 1], [39, 77, 1], [40, 74, 2], [42, 76, 5],
  [48, 88, 2], [50, 85, 1], [51, 86, 1], [52, 84, 2], [54, 83, 3], [57, 88, 1], [58, 80, 2], [60, 86, 2], [62, 83, 1], [63, 84, 1], [64, 83, 2], [66, 81, 4], [70, 78, 2], [72, 81, 2], [74, 84, 2], [76, 77, 2], [78, 81, 2], [80, 77, 2], [82, 74, 2], [84, 76, 2], [86, 71, 2], [88, 68, 2], [90, 69, 6]];

export function makeSound(settings) {
  let ac = null, out, music, fx, room, timer = 0, beat = 0, next = 0, part = 0, late = false, hiss = null, run = 0, runAt = 0, glide = null;
  function open() { // browsers only allow sound after a touch or a key
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch { return; } // no sound, but the game still starts
    out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 4; out.connect(ac.destination);
    music = ac.createGain(); fx = ac.createGain(); music.connect(out); fx.connect(out); levels();
    const n = ac.sampleRate, b = ac.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; hiss = b;
    // a big stone room: noise that dies away over two seconds
    const tail = ac.createBuffer(2, n * 2, n); for (let c = 0; c < 2; c++) { const q = tail.getChannelData(c); let v = 0; for (let i = 0; i < q.length; i++) { v += ((Math.random() * 2 - 1) - v) * .35; q[i] = v * Math.pow(1 - i / q.length, 3.2); } }
    room = ac.createConvolver(); room.buffer = tail; const wet = ac.createGain(); wet.gain.value = .55; room.connect(wet); wet.connect(out);
    const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const band = ac.createBiquadFilter(); band.type = 'bandpass'; band.Q.value = 1.4; const g = ac.createGain(); g.gain.value = 0; s.connect(band); band.connect(g); g.connect(fx); s.start(); glide = { g, band };
  }
  function levels() { if (!ac) return; music.gain.value = settings.music ? .5 : 0; fx.gain.value = settings.sound ? .8 : 0; }
  function tone(type, f, at, len, vol, { to = fx, end = f, cut = 0, rise = .004, wet = .3 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (end !== f) o.frequency.exponentialRampToValueAtTime(end, at + len);
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + rise); g.gain.exponentialRampToValueAtTime(.0001, at + rise + len);
    let last = o; if (cut) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = cut; o.connect(l); last = l; }
    last.connect(g); g.connect(to); if (wet && (to === music ? settings.music : settings.sound)) { const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(room); } o.start(at); o.stop(at + rise + len + .05);
  }
  const bell = (n, at, vol, to = fx, len = 1.1) => { tone('sine', hz(n), at, len, vol, { to }); tone('sine', hz(n) * 3.01, at, len * .35, vol * .22, { to }); tone('sine', hz(n) * 6.2, at, .06, vol * .12, { to, wet: 0 }); };
  const pluck = (n, at, vol, to = music) => { tone('triangle', hz(n), at, .55, vol, { to, cut: 900 }); tone('sine', hz(n), at, .7, vol * .6, { to }); };
  function brush(at, len, f, vol, { to = fx, type = 'bandpass', end = f, wet = .25 } = {}) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; b.type = type; b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(end, at + len); b.Q.value = .8; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0001, at + len); s.connect(b); b.connect(g); g.connect(to); if (wet && settings.sound) { const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(room); } s.start(at, Math.random() * .5); s.stop(at + len + .02); }

  function eighth(i, at, e) {
    const k = i % 6, [root, chord] = BARS[Math.floor(i / 6) % 16], half = i % 96;
    if (k % 2 === 0) brush(at, .025, k ? 3800 : 2600, k ? .05 : .09, { to: music, wet: .1 }); // the clock
    if (k === 0) pluck(root, at, .42); if (part > 0 && (k === 2 || k === 4)) for (const n of chord) tone('triangle', hz(n), at, .22, .05, { to: music, cut: 1500 });
    if (part > 1 || (part === 1 && Math.floor(i / 96) % 2 === 0) || i < 48) for (const [w, n, l] of AIR) if (w === half) bell(n, at, .15, music, Math.max(.7, e * l * 1.5));
    if (part > 2 && k % 2 === 1) bell(chord[(i >> 1) % 3] + 12, at, .035, music, .4);
    if (late && k % 2 === 0) tone('sine', hz(root + 12), at, .12, .12, { to: music });
  }
  function tick() { if (!ac || ac.state !== 'running') return; const e = late ? .155 : .205; if (next < ac.currentTime) next = ac.currentTime + .05; while (next < ac.currentTime + .25) { eighth(beat++, next, e); next += e; } }

  const chimes = (t, list, gap, vol = .2) => list.forEach((n, i) => bell(n, t + i * gap, vol));
  const on = {
    polish: (t) => { if (t - runAt > .55) run = 0; runAt = t; brush(t, .09, 1700, .10, { end: 3600 }); if (run % 2 === 0) bell([76, 79, 81, 84, 86, 88, 91, 93][Math.min(7, run >> 1)], t, .045, fx, .35); run++; },
    sheet: (t) => { brush(t, .25, 700, .28, { end: 2000 }); chimes(t, [72, 79], .07); },
    lamp: (t) => { tone('square', 1800, t, .02, .08, { cut: 3000 }); chimes(t + .03, [69, 76], .05, .16); }, dark: (t) => tone('square', 900, t, .03, .08, { cut: 1600 }),
    doors: (t) => { brush(t, .35, 240, .4, { type: 'lowpass', end: 90 }); tone('sine', hz(57), t, .7, .16); tone('sine', hz(57) * 2.4, t, .4, .05); },
    wake: (t) => { for (let k = 0; k < 4; k++) brush(t + k * .06, .04, 2900 - k * 300, .2); tone('triangle', 130, t, .4, .16, { end: 95, cut: 600 }); },
    bone: (t) => { for (const d of [0, .07, .16]) tone('triangle', 900 - d * 900, t + d, .05, .22, { cut: 2400 }); },
    pounce: (t) => tone('sawtooth', 420, t, .32, .12, { end: 940, cut: 1800 }),
    caught: (t) => { tone('sine', hz(88), t, .9, .14); brush(t, .12, 4200, .3); [64, 60, 57].forEach((n, i) => pluck(n, t + .1 + i * .13, .35, fx)); },
    freed: (t) => chimes(t, [69, 73, 76, 81], .06, .2), key: (t) => { for (let k = 0; k < 5; k++) tone('sine', 2300 + (k * 733) % 900, t + k * .05, .12, .10); chimes(t + .3, [64, 69], .1); },
    cover: (t) => { brush(t, .4, 900, .5, { end: 220 }); pluck(52, t + .05, .5, fx); }, lid: (t) => { tone('sine', 620, t, .5, .2); tone('sine', 1540, t, .3, .1); },
    smash: (t) => { brush(t, .35, 5200, .5, { type: 'highpass', end: 2500 }); for (let k = 0; k < 9; k++) tone('sine', 1500 + (k * 917) % 2900, t + k * .035, .16, .09); },
    mirror: (t) => { tone('sine', 1240, t, .5, .14); tone('sine', 1860, t, .4, .08); }, lift: (t) => { tone('sine', 220, t, .42, .14, { end: 440 }); bell(81, t + .38, .16); },
    swept: (t) => { brush(t, .5, 260, .7, { type: 'lowpass', end: 60 }); tone('sine', 90, t, .5, .3, { end: 45 }); }, scuff: (t) => tone('sine', 190, t, .07, .10, { end: 120 }),
    found: (t) => chimes(t, [81, 85, 88], .09, .15), lost: (t) => chimes(t, [76, 81, 85, 88, 93], .07, .2),
    won: (t) => { [57, 61, 64, 69, 73, 76, 81, 85, 88].forEach((n, i) => bell(n, t + .1 + i * .07, .2, fx, 1.8)); pluck(45, t, .7, fx); }, late: (t) => { for (const d of [0, .7, 1.4]) { tone('sine', hz(50), t + d, 1.6, .3); tone('sine', hz(50) * 2.76, t + d, .9, .08); } }, shut: (t) => [57, 53, 50, 45].forEach((n, i) => pluck(n, t + i * .2, .5, fx)),
  };
  return {
    open, levels,
    hear(e) { if (ac && ac.state === 'running' && settings.sound) on[e.k]?.(ac.currentTime + .002, e); },
    slide(v) { if (glide) { const k = Math.max(0, v - 5.2); glide.g.gain.setTargetAtTime(k ? .02 + k * .016 : 0, ac.currentTime, .06); glide.band.frequency.setTargetAtTime(900 + k * 420, ac.currentTime, .06); } },
    start() { beat = 0; next = 0; part = 0; late = false; clearInterval(timer); timer = setInterval(tick, 60); }, stop() { clearInterval(timer); if (glide) glide.g.gain.setTargetAtTime(0, ac.currentTime, .02); },
    parts(n, hurry) { part = n; late = hurry; },
    rest() { ac?.suspend().catch(() => {}); }, wake() { ac?.resume().catch(() => {}); },
  };
}
