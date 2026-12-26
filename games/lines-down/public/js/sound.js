// All the sound, made by the page: plucked wire, a low string, a reed and brushes. Nothing is downloaded.
// The tune is ours. It starts as one plucked line and gains a part at every junction post Ines reaches.
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);

// D minor, eight bars. Each bar: the bass note, then the chord the plucked line walks over.
const BARS = [[38, [62, 65, 69, 76]], [34, [58, 65, 69, 74]], [41, [60, 65, 69, 72]], [36, [60, 64, 67, 74]], [31, [58, 62, 67, 70]], [38, [57, 62, 65, 69]], [34, [58, 62, 65, 72]], [33, [57, 62, 64, 69]]];
const WALK = [0, 2, 1, 3, 2, 1, 3, 2];
// the reed's melody over sixteen bars: [eighth, note, length in eighths]
const AIR = [[2, 77, 3], [5, 76, 1], [6, 74, 4], [12, 69, 3], [15, 70, 1], [16, 72, 6], [23, 69, 1], [24, 67, 6], [34, 70, 3], [37, 72, 1], [38, 74, 4], [43, 76, 1], [44, 77, 3], [47, 76, 1], [48, 74, 5], [54, 72, 2], [56, 69, 7],
  [66, 81, 3], [69, 79, 1], [70, 77, 4], [76, 74, 3], [79, 76, 1], [80, 77, 5], [86, 72, 2], [88, 76, 6], [98, 74, 2], [100, 77, 2], [102, 79, 3], [106, 77, 2], [108, 74, 4], [112, 70, 4], [116, 72, 3], [120, 73, 6]];
// the Bailiff's march: a low, limping figure
const MARCH = [38, 0, 38, 41, 0, 38, 44, 43, 38, 0, 38, 41, 0, 46, 45, 41];

// The Gorge: G major with a flat seventh, in six, so it rocks like something hanging from a rope.
const GORGE = {
  beat: 0.235, walk: [0, 1, 2, 3, 2, 1],
  bars: [[43, [59, 62, 67, 71]], [41, [57, 60, 65, 69]], [36, [55, 60, 64, 67]], [43, [59, 62, 67, 74]], [40, [59, 64, 67, 71]], [41, [57, 60, 65, 72]], [38, [57, 62, 66, 69]], [38, [57, 62, 65, 72]]],
  // sixteen bars of six
  air: [[0, 74, 3], [3, 71, 2], [5, 72, 1], [6, 69, 5], [12, 67, 2], [14, 69, 1], [15, 72, 2], [17, 74, 1], [18, 71, 5], [24, 76, 3], [27, 74, 2], [29, 71, 1], [30, 72, 3], [33, 69, 3], [36, 66, 2], [38, 69, 1], [39, 74, 3], [42, 72, 5],
    [48, 79, 3], [51, 78, 2], [53, 74, 1], [54, 77, 5], [60, 76, 2], [62, 74, 1], [63, 72, 2], [65, 71, 1], [66, 74, 5], [72, 71, 2], [74, 74, 1], [75, 79, 3], [78, 77, 3], [81, 72, 3], [84, 74, 5], [90, 69, 2], [92, 66, 1], [93, 69, 3]],
  // the heron's walk: one slow foot, then the other
  march: [31, 0, 0, 43, 0, 38, 32, 0, 0, 44, 41, 0], fight: 0.21,
};
// The Pass: E minor, slow, high and mostly empty, like something heard across snow.
const PASS = {
  beat: 0.36, walk: [0, 2, 3, 1, 2, 3, 2, 1],
  bars: [[40, [64, 67, 71, 78]], [36, [60, 67, 71, 76]], [43, [62, 67, 71, 74]], [38, [62, 66, 69, 78]], [45, [60, 64, 69, 76]], [40, [59, 64, 67, 74]], [36, [60, 64, 67, 71]], [47, [59, 63, 66, 71]]],
  air: [[4, 83, 4], [10, 81, 2], [12, 79, 6], [20, 78, 2], [22, 79, 2], [24, 74, 7], [36, 76, 4], [40, 79, 3], [43, 78, 1], [44, 76, 6], [52, 74, 2], [54, 71, 2], [56, 71, 7],
    [68, 86, 4], [74, 83, 2], [76, 79, 6], [84, 81, 2], [86, 83, 2], [88, 81, 7], [100, 84, 4], [104, 83, 3], [107, 81, 1], [108, 79, 6], [116, 78, 3], [120, 75, 7]],
  // a clock, for something that counts
  march: [40, 0, 52, 0, 40, 0, 52, 51, 40, 0, 52, 0, 43, 0, 54, 47], fight: 0.24,
};
// The Old Works: D minor over a machine that never quite stops.
const WORKS = {
  beat: 0.25, walk: [0, 1, 0, 2, 0, 3, 2, 1],
  bars: [[38, [57, 62, 65, 69]], [38, [57, 60, 65, 69]], [34, [58, 62, 65, 70]], [36, [55, 60, 64, 67]], [43, [58, 62, 67, 70]], [41, [57, 60, 65, 72]], [40, [58, 61, 64, 67]], [45, [57, 61, 64, 69]]],
  air: [[0, 74, 3], [3, 77, 1], [4, 76, 2], [6, 72, 2], [8, 69, 6], [16, 70, 3], [19, 74, 1], [20, 72, 2], [22, 70, 2], [24, 67, 6], [32, 70, 2], [34, 74, 2], [36, 79, 3], [39, 77, 1], [40, 76, 2], [42, 72, 4], [48, 73, 3], [51, 76, 1], [52, 79, 3], [56, 81, 6],
    [64, 86, 3], [67, 84, 1], [68, 81, 4], [74, 77, 4], [80, 82, 3], [83, 81, 1], [84, 77, 4], [90, 79, 4], [96, 82, 2], [98, 79, 2], [100, 74, 4], [104, 77, 2], [106, 76, 2], [108, 72, 4], [112, 70, 3], [115, 73, 1], [116, 76, 4], [120, 73, 2], [122, 69, 5]],
  march: [38, 38, 50, 0, 38, 41, 0, 44, 38, 38, 50, 0, 46, 0, 45, 41], fight: 0.17,
};
const TERRACES = { beat: 0.315, walk: WALK, bars: BARS, air: AIR, march: MARCH, fight: 0.2 };
export function makeSound(settings) {
  let tune = TERRACES, ac = null, out, music, fx, echo, timer = 0, beat = 0, next = 0, part = 0, boss = false, rail = null, climb = 0, climbAt = 0, hiss = null;
  const strings = new Map();

  function open() { // browsers only allow sound after a touch or a key
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch { return; } // no sound, but the game still starts
    out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 4; out.connect(ac.destination);
    music = ac.createGain(); fx = ac.createGain(); music.connect(out); fx.connect(out); levels();
    echo = ac.createDelay(1); echo.delayTime.value = 0.41; const back = ac.createGain(); back.gain.value = 0.32; const soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 1700; echo.connect(soft); soft.connect(back); back.connect(echo); soft.connect(music);
    const n = ac.sampleRate, b = ac.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; hiss = b;
    const src = ac.createBufferSource(); src.buffer = b; src.loop = true; const band = ac.createBiquadFilter(); band.type = 'bandpass'; band.Q.value = 6; const g = ac.createGain(); g.gain.value = 0; src.connect(band); band.connect(g); g.connect(fx); src.start(); rail = { g, band };
  }
  function levels() { if (!ac) return; music.gain.value = settings.music ? 0.5 : 0; fx.gain.value = settings.sound ? 0.8 : 0; }

  // a plucked wire: a burst of noise going round a short loop that dulls it a little each time
  function string(note, dull) {
    const key = note * 10 + dull; if (strings.has(key)) return strings.get(key);
    const rate = ac.sampleRate, len = Math.floor(rate * 1.7), b = ac.createBuffer(1, len, rate), d = b.getChannelData(0), N = Math.max(2, Math.round(rate / hz(note))), ring = new Float32Array(N);
    let last = 0; for (let i = 0; i < N; i++) { const v = Math.random() * 2 - 1; last = last * (dull * 0.09) + v * (1 - dull * 0.09); ring[i] = last; }
    for (let i = 0, p = 0; i < len; i++) { const q = (p + 1) % N, v = (ring[p] + ring[q]) * 0.4985; d[i] = ring[p] * Math.min(1, (len - i) / 3000); ring[p] = v; p = q; }
    strings.set(key, b); return b;
  }
  function pluck(note, at, vol, dull = 6, to = music, wet = 0.25) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = string(note, dull); g.gain.value = vol; s.connect(g); g.connect(to); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(echo); } s.start(at); }
  function tone(type, f, at, len, vol, { to = fx, end = f, cut = 0, rise = 0.01, shake = 0 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (end !== f) o.frequency.exponentialRampToValueAtTime(end, at + len);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + rise); g.gain.setTargetAtTime(0.0001, at + Math.max(rise, len * 0.55), len * 0.16);
    if (shake) { const v = ac.createOscillator(), vg = ac.createGain(); v.frequency.value = 5.2; vg.gain.value = shake; v.connect(vg); vg.connect(o.frequency); v.start(at); v.stop(at + len + 0.4); }
    if (cut) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = cut; o.connect(l); l.connect(g); } else o.connect(g);
    g.connect(to); o.start(at); o.stop(at + len + 0.4);
  }
  function brush(at, len, f, vol, to = fx, type = 'bandpass', end = f) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; b.type = type; b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(end, at + len); b.Q.value = 0.8; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(b); b.connect(g); g.connect(to); s.start(at, Math.random() * 0.5); s.stop(at + len + 0.02); }

  function bar8(i, at, e) { // one eighth note of the tune
    if (boss) {
      const n = tune.march[i % tune.march.length]; if (n) { pluck(n, at, 0.62, 8, music, 0.1); tone('triangle', hz(n), at, e * 1.4, 0.2, { to: music, cut: 420 }); }
      if (i % 4 === 0) brush(at, 0.12, 180, 0.5, music, 'lowpass', 60); if (i % 4 === 2) brush(at, 0.09, 2600, 0.12, music); if (i % 16 > 11) pluck(62 + (i % 4) * 3, at, 0.22, 3);
      return;
    }
    const six = tune.walk.length, [root, chord] = tune.bars[Math.floor(i / six) % 8], k = i % six, half = six / 2;
    pluck(chord[tune.walk[k]], at, k % half ? 0.24 : 0.34, 6);
    if (k === 0) for (const n of chord.slice(0, 3)) tone('triangle', hz(n - 12), at, e * (six + 0.4), 0.035, { to: music, rise: 0.5, cut: 700 });
    if (part > 0 && (k === 0 || k === 3 || k === 6 || (six === 6 && k === 5))) pluck(k > 3 ? root + 7 : root, at, k ? 0.4 : 0.58, 8, music, 0);
    if (part > 1) for (const [w, n, l] of tune.air) if (w === i % (six * 16)) { tone('triangle', hz(n), at, e * l, 0.13, { to: music, rise: 0.07, shake: 3.4, cut: 1900 }); tone('sine', hz(n + 12), at, e * l, 0.02, { to: music, rise: 0.09 }); }
    if (part > 2) { if (k % 2 === 1) brush(at, 0.05, 6200, 0.05, music); if (k === half) brush(at, 0.13, 1900, 0.1, music); if (k === 0) brush(at, 0.12, 150, 0.34, music, 'lowpass', 60); }
  }
  function run() { if (!ac || ac.state !== 'running') return; const e = boss ? tune.fight : tune.beat; if (next < ac.currentTime) next = ac.currentTime + 0.05; while (next < ac.currentTime + 0.25) { bar8(beat++, next, e); next += e; } }

  const on = {
    jump: (t) => brush(t, 0.16, 520, 0.16, fx, 'bandpass', 1300),
    land: (t, e) => { if (e.v > 3) brush(t, 0.09, 260, Math.min(0.4, e.v * 0.035), fx, 'lowpass', 90); },
    hook: (t) => { pluck(81, t, 0.4, 1, fx, 0.2); brush(t, 0.07, 4200, 0.22); },
    bulb: (t) => { if (t - climbAt > 1.4) climb = 0; climbAt = t; const n = [74, 77, 79, 81, 84, 86, 89, 91][Math.min(7, climb++)]; pluck(n, t, 0.36, 3, fx, 0.3); tone('sine', hz(n), t, 0.3, 0.07); },
    glass: (t) => [86, 90, 93, 98].forEach((n, i) => { tone('sine', hz(n), t + i * 0.07, 0.9, 0.12); tone('sine', hz(n) * 2.76, t + i * 0.07, 0.3, 0.025); }),
    cell: (t) => [62, 69, 74].forEach((n, i) => pluck(n, t + i * 0.08, 0.5, 5, fx)), boots: (t) => [57, 64, 69, 76].forEach((n, i) => pluck(n, t + i * 0.07, 0.5, 5, fx)),
    flood: (t) => { brush(t, 1.6, 500, 0.4, fx, 'bandpass', 1500); tone('sawtooth', 220, t, 0.5, 0.1, { end: 330, cut: 900 }); }, valve: (t) => { for (const d of [0, 0.09, 0.18]) tone('square', 640 - d * 900, t + d, 0.06, 0.07, { cut: 2200 }); brush(t + 0.2, 1.1, 1800, 0.34, fx, 'bandpass', 240); },
    charge: (t) => { tone('sawtooth', 90, t, 0.4, 0.16, { end: 420, cut: 1400 }); brush(t + 0.3, 0.5, 5200, 0.2, fx, 'highpass'); }, zap: (t) => { brush(t, 0.3, 4200, 0.45, fx, 'highpass'); tone('sawtooth', 1300, t, 0.3, 0.16, { end: 120, cut: 2600 }); },
    dig: (t) => brush(t, 0.12, 1800, 0.26, fx, 'bandpass', 700), leap: (t) => { brush(t, 0.16, 900, 0.24, fx, 'bandpass', 2200); tone('sine', 1500, t, 0.09, 0.05, { end: 2100 }); },
    chill: (t) => { for (const n of [88, 87, 84]) tone('sine', hz(n), t + (88 - n) * 0.05, 0.5, 0.07); brush(t, 0.4, 5200, 0.1, fx, 'highpass'); },
    crack: (t) => { brush(t, 0.05, 4200, 0.3, fx, 'highpass'); tone('sine', 2600, t, 0.07, 0.06, { end: 1900 }); }, shatter: (t) => { brush(t, 0.18, 5200, 0.24, fx, 'highpass'); for (const n of [96, 101, 99]) tone('sine', hz(n), t + (n % 5) * 0.02, 0.16, 0.04); },
    hoot: (t) => { tone('sine', 330, t, 0.22, 0.26, { end: 300, rise: 0.05 }); tone('triangle', 330, t, 0.2, 0.05, { end: 300, rise: 0.05 }); },
    kite: (t) => { brush(t, 0.3, 500, 0.3, fx, 'bandpass', 2600); [67, 71, 74, 79].forEach((n, i) => pluck(n, t + i * 0.07, 0.5, 5, fx)); },
    splash: (t) => { brush(t, 0.5, 900, 0.5, fx, 'bandpass', 260); brush(t + 0.05, 0.4, 3200, 0.16, fx, 'bandpass', 900); },
    sheet: (t) => { brush(t, 0.22, 700, 0.3, fx, 'bandpass', 2400); tone('sine', 150, t, 0.24, 0.24, { end: 420 }); },
    swing: (t) => brush(t, 0.17, 900, 0.24, fx, 'bandpass', 3000),
    beat: (t) => { brush(t, 0.14, 1500, 0.4, fx, 'bandpass', 300); pluck(50, t, 0.6, 2, fx, 0.1); },
    hurt: (t) => { tone('sawtooth', 210, t, 0.26, 0.2, { end: 80, cut: 900 }); brush(t, 0.18, 3000, 0.24); },
    back: (t) => [57, 53, 50].forEach((n, i) => pluck(n, t + i * 0.12, 0.5, 7, fx)),
    post: (t) => [62, 65, 69, 74, 77].forEach((n, i) => pluck(n, t + i * 0.06, 0.42, 4, fx, 0.4)),
    caw: (t) => { for (const d of [0, 0.13]) tone('sawtooth', 1250, t + d, 0.09, 0.09, { end: 760, cut: 2600 }); },
    strike: (t) => { brush(t, 0.08, 5200, 0.4, fx, 'highpass'); brush(t + 0.03, 0.9, 420, 0.5, fx, 'lowpass', 50); },
    call: (t) => { for (const d of [0, 0.2]) tone('sawtooth', 430, t + d, 0.17, 0.24, { end: 250, cut: 1500 }); },
    thud: (t) => brush(t, 0.3, 240, 0.8, fx, 'lowpass', 45), stuck: (t) => { brush(t, 0.25, 260, 0.8, fx, 'lowpass', 50); pluck(45, t, 0.8, 2, fx, 0.1); },
    hit: (t) => { pluck(38, t, 0.9, 1, fx); brush(t, 0.2, 1200, 0.5, fx, 'bandpass', 200); tone('sawtooth', 520, t + 0.05, 0.3, 0.2, { end: 160, cut: 1600 }); },
    beaten: (t) => { brush(t, 0.6, 900, 0.6, fx, 'bandpass', 100); [38, 45, 50, 57, 62, 66, 69].forEach((n, i) => pluck(n, t + 0.25 + i * 0.09, 0.6, 5, fx, 0.4)); },
    done: (t) => { brush(t, 0.16, 300, 0.9, fx, 'lowpass', 60); pluck(38, t, 0.8, 4, fx); [62, 66, 69, 74, 78, 81, 86].forEach((n, i) => { pluck(n, t + 0.2 + i * 0.1, 0.5, 4, fx, 0.4); tone('sine', hz(n), t + 0.2 + i * 0.1, 1.2, 0.05); }); },
  };
  return {
    open, levels,
    hear(e) { if (ac && ac.state === 'running' && settings.sound) on[e.k]?.(ac.currentTime + 0.002, e); },
    // how fast she is sliding along a wire
    slide(v) { if (rail) { rail.g.gain.setTargetAtTime(v ? Math.min(0.2, 0.03 + v * 0.02) : 0, ac.currentTime, 0.04); rail.band.frequency.setTargetAtTime(700 + v * 240, ac.currentTime, 0.05); } },
    start(world) { tune = { gorge: GORGE, pass: PASS, works: WORKS }[world] || TERRACES; beat = 0; next = 0; boss = false; clearInterval(timer); timer = setInterval(run, 60); }, stop() { clearInterval(timer); if (rail) rail.g.gain.setTargetAtTime(0, ac.currentTime, 0.02); },
    parts(n, fight) { part = n; if (fight !== boss) { boss = fight; beat = 0; } },
    rest() { ac?.suspend().catch(() => {}); }, wake() { ac?.resume().catch(() => {}); },
  };
}
