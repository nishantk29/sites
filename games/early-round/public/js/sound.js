// All the sound, made by the page: plucked strings, a small organ, brushes, and the rumble of the wheels. Nothing is
// downloaded. The band has four players and one more joins each time the city wakes a little. The three tunes are ours.
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
let BEAT = 0.2; // an eighth, in seconds: 150 beats a minute, a little quicker on the last stretch

// bars: the bass note, then the chord over it. air: the tune over sixteen bars, [eighth, note, length]
const LAMPS = { // G minor, walking pace with a swing in it: the hour before anyone is up
  bars: [[43, [58, 62, 67, 70]], [43, [58, 62, 67, 74]], [48, [60, 63, 67, 72]], [50, [57, 62, 66, 72]], [39, [58, 63, 67, 70]], [46, [58, 62, 65, 70]], [48, [60, 63, 67, 70]], [50, [57, 62, 66, 69]]],
  air: [[0, 74, 3], [3, 70, 1], [4, 67, 3], [7, 69, 1], [8, 70, 2], [10, 69, 1], [11, 67, 1], [12, 62, 4], [16, 63, 3], [19, 67, 1], [20, 72, 3], [23, 70, 1], [24, 69, 3], [27, 66, 1], [28, 62, 4], [32, 67, 3], [35, 70, 1], [36, 75, 3], [39, 74, 1], [40, 74, 2], [42, 70, 2], [44, 65, 4], [48, 72, 3], [51, 74, 1], [52, 75, 2], [54, 72, 2], [56, 74, 2], [58, 69, 2], [60, 66, 4],
    [64, 79, 3], [67, 77, 1], [68, 74, 3], [71, 70, 1], [72, 74, 4], [76, 67, 4], [80, 75, 3], [83, 74, 1], [84, 72, 3], [87, 67, 1], [88, 69, 2], [90, 72, 2], [92, 74, 4], [96, 79, 2], [98, 75, 2], [100, 70, 4], [104, 77, 2], [106, 74, 2], [108, 70, 4], [112, 72, 2], [114, 70, 2], [116, 67, 2], [118, 63, 2], [120, 62, 3], [123, 66, 1], [124, 67, 4]],
};
const HALFLIGHT = { // B flat, brighter: shutters going up
  bars: [[46, [58, 62, 65, 70]], [43, [58, 62, 67, 70]], [39, [58, 63, 67, 75]], [41, [57, 60, 65, 72]], [46, [58, 62, 65, 74]], [50, [57, 62, 65, 69]], [48, [60, 63, 67, 70]], [41, [57, 60, 63, 69]]],
  air: [[0, 70, 1], [1, 74, 1], [2, 77, 2], [4, 82, 3], [7, 81, 1], [8, 79, 2], [10, 77, 1], [11, 74, 1], [12, 70, 4], [16, 75, 1], [17, 79, 1], [18, 82, 2], [20, 84, 3], [23, 82, 1], [24, 81, 2], [26, 77, 2], [28, 72, 4], [32, 74, 1], [33, 77, 1], [34, 82, 2], [36, 86, 3], [39, 84, 1], [40, 81, 2], [42, 77, 2], [44, 74, 4], [48, 75, 2], [50, 79, 2], [52, 84, 2], [54, 82, 2], [56, 81, 3], [59, 77, 1], [60, 72, 4],
    [64, 86, 2], [66, 82, 2], [68, 77, 3], [71, 74, 1], [72, 79, 3], [75, 82, 1], [76, 74, 4], [80, 79, 2], [82, 75, 2], [84, 70, 3], [87, 72, 1], [88, 77, 3], [91, 81, 1], [92, 84, 4], [96, 86, 1], [97, 84, 1], [98, 82, 2], [100, 77, 4], [104, 81, 2], [106, 77, 2], [108, 74, 4], [112, 79, 2], [114, 84, 2], [116, 87, 3], [119, 84, 1], [120, 81, 2], [122, 84, 2], [124, 77, 4]],
};
const SUNUP = { // D, wide open: the sun is on the roofs and the road home is long
  bars: [[38, [57, 62, 66, 69]], [45, [57, 61, 64, 69]], [47, [59, 62, 66, 71]], [43, [59, 62, 67, 71]], [38, [57, 62, 66, 74]], [40, [59, 64, 67, 71]], [43, [59, 62, 67, 74]], [45, [57, 61, 64, 67]]],
  air: [[0, 78, 2], [2, 81, 1], [3, 78, 1], [4, 74, 2], [6, 76, 1], [7, 78, 1], [8, 76, 3], [11, 73, 1], [12, 69, 4], [16, 74, 2], [18, 78, 1], [19, 74, 1], [20, 71, 2], [22, 73, 1], [23, 74, 1], [24, 79, 3], [27, 78, 1], [28, 74, 4], [32, 81, 2], [34, 86, 1], [35, 81, 1], [36, 78, 2], [38, 79, 1], [39, 81, 1], [40, 83, 3], [43, 79, 1], [44, 76, 4], [48, 79, 1], [49, 78, 1], [50, 74, 2], [52, 71, 2], [54, 74, 2], [56, 76, 3], [59, 78, 1], [60, 73, 4],
    [64, 86, 3], [67, 85, 1], [68, 81, 3], [71, 78, 1], [72, 85, 3], [75, 83, 1], [76, 76, 4], [80, 83, 3], [83, 81, 1], [84, 78, 3], [87, 74, 1], [88, 79, 2], [90, 83, 2], [92, 86, 4], [96, 90, 3], [99, 88, 1], [100, 86, 3], [103, 81, 1], [104, 83, 3], [107, 88, 1], [108, 79, 4], [112, 83, 2], [114, 86, 2], [116, 91, 2], [118, 90, 2], [120, 88, 3], [123, 85, 1], [124, 86, 4]],
};
const TUNES = [LAMPS, HALFLIGHT, SUNUP];

export function makeSound(settings) {
  let tune = LAMPS, ac = null, out, music, fx, echo, hiss, slide = null, hum = null, timer = 0, beat = 0, next = 0, part = 0, playing = false;
  const strings = new Map();

  function open() { // browsers only allow sound after a touch or a key
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch { return; } // no sound, but the game still starts
    out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 4; out.connect(ac.destination);
    music = ac.createGain(); fx = ac.createGain(); music.connect(out); fx.connect(out); levels();
    echo = ac.createDelay(1); echo.delayTime.value = 0.3; const back = ac.createGain(), soft = ac.createBiquadFilter(); back.gain.value = 0.28; soft.type = 'lowpass'; soft.frequency.value = 1900; echo.connect(soft); soft.connect(back); back.connect(echo); soft.connect(music);
    const n = ac.sampleRate; hiss = ac.createBuffer(1, n, n); const d = hiss.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), band = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = hiss; src.loop = true; band.type = 'bandpass'; band.Q.value = 0.9; g.gain.value = 0; src.connect(band); band.connect(g); g.connect(fx); src.start(); slide = { g, band }; const o = ac.createOscillator(), low = ac.createBiquadFilter(), v = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 40; low.type = 'lowpass'; low.frequency.value = 180; v.gain.value = 0; o.connect(low); low.connect(v); v.connect(fx); o.start(); hum = { o, low, g: v };
  }
  function levels() { if (!ac) return; music.gain.value = settings.music ? 0.5 : 0; fx.gain.value = settings.sound ? 0.8 : 0; }

  // a plucked string: a burst of noise going round a short loop that dulls it a little each time
  function string(note, dull) {
    const key = note * 10 + dull; if (strings.has(key)) return strings.get(key);
    const rate = ac.sampleRate, len = Math.floor(rate * 1.1), b = ac.createBuffer(1, len, rate), d = b.getChannelData(0), N = Math.max(2, Math.round(rate / hz(note))), ring = new Float32Array(N);
    let last = 0; for (let i = 0; i < N; i++) { last = last * (dull * 0.09) + (Math.random() * 2 - 1) * (1 - dull * 0.09); ring[i] = last; }
    for (let i = 0, p = 0; i < len; i++) { const q = (p + 1) % N, v = (ring[p] + ring[q]) * 0.4965; d[i] = ring[p] * Math.min(1, (len - i) / 3000); ring[p] = v; p = q; }
    strings.set(key, b); return b;
  }
  function pluck(note, at, vol, dull = 6, to = music, wet = 0.2) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = string(note, dull); g.gain.value = vol; s.connect(g); g.connect(to); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(echo); } s.start(at); }
  function tone(type, f, at, len, vol, { to = fx, end = f, cut = 0, rise = 0.01 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (end !== f) o.frequency.exponentialRampToValueAtTime(end, at + len);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + rise); g.gain.setTargetAtTime(0.0001, at + Math.max(rise, len * 0.4), len * 0.2);
    if (cut) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = cut; o.connect(l); l.connect(g); } else o.connect(g);
    g.connect(to); o.start(at); o.stop(at + len + 0.5);
  }
  // a small bell, and a big one: a few notes that don't quite agree, dying at different speeds
  function bell(note, at, vol, to = fx, long = 0.9) { const f = hz(note); for (const [k, v, l] of [[1, 1, 1], [2.76, 0.28, 0.4], [5.4, 0.1, 0.16]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(vol * v, at); g.gain.exponentialRampToValueAtTime(0.0001, at + long * l); o.connect(g); g.connect(to); o.start(at); o.stop(at + long * l + 0.05); } }
  function big(note, at, vol) { const f = hz(note); for (const [k, v, l] of [[0.5, 0.5, 3.4], [1, 0.8, 2.6], [1.19, 0.5, 1.9], [1.5, 0.3, 1.5], [2, 0.5, 1.4], [2.67, 0.2, 0.8], [3.9, 0.12, 0.4]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(vol * v * 0.4, at); g.gain.exponentialRampToValueAtTime(0.0001, at + l); o.connect(g); g.connect(fx); o.start(at); o.stop(at + l + 0.05); } brush(at, 0.05, 2400, vol * 0.3); }
  function brush(at, len, f, vol, to = fx, type = 'bandpass', end = f) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; b.type = type; b.frequency.setValueAtTime(f, at); b.frequency.exponentialRampToValueAtTime(end, at + len); b.Q.value = 0.8; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(b); b.connect(g); g.connect(to); s.start(at, Math.random() * 0.5); s.stop(at + len + 0.02); }

  // plucked bass and chords from the start, then brushes, then the tune on a small organ, then everybody
  function eighth(i, at) {
    const [root, chord] = tune.bars[Math.floor(i / 8) % 8], k = i % 8, late = k % 2 ? at + BEAT * 0.14 : at;
    if (k === 0 || k === 3 || k === 4 || k === 6) pluck(k === 3 ? root + 12 : k === 6 ? root + 7 : root, late, k ? 0.46 : 0.62, 8, music, 0);
    if (k === 2 || k === 5 || k === 7) for (const n of chord.slice(0, 3)) pluck(n, late + n * 0.0002, 0.17, 5, music, 0.12);
    pluck(chord[[0, 2, 1, 3, 2, 1, 3, 2][k]] + 12, late, k % 2 ? 0.09 : 0.14, 3);
    if (part > 0) { brush(late, k % 2 ? 0.03 : 0.05, k % 2 ? 7200 : 5200, k % 4 === 2 ? 0.16 : 0.07, music); if (k === 0 || k === 4 || k === 7) brush(late, 0.1, 140, 0.42, music, 'lowpass', 55); if (k === 2 || k === 6) brush(late, 0.1, 1800, 0.2, music); }
    for (const [w, n, l] of tune.air) if (w === i % 128) { const len = BEAT * l * 0.92; if (part > 0) { tone('triangle', hz(n), late, len, 0.13, { to: music, rise: 0.015, cut: 2600 }); tone('square', hz(n), late, len, 0.022, { to: music, rise: 0.02, cut: 1900 }); } else pluck(n, late, 0.34, 2); if (part > 1) { tone('triangle', hz(n - 12), late, len, 0.07, { to: music, rise: 0.03, cut: 1500 }); if (l > 1) bell(n + 12, late, 0.05, music, 0.5); } }
  }
  function keepUp() { if (!ac || ac.state !== 'running' || !playing) return; if (next < ac.currentTime) next = ac.currentTime + 0.05; while (next < ac.currentTime + 0.25) { eighth(beat++, next); next += BEAT; } }

  const on = {
    ready: (t) => { big(55, t, 0.34); pluck(67, t, 0.4, 3, fx); }, go: (t) => [67, 74, 79].forEach((n, i) => { bell(n, t + i * 0.05, 0.24, fx, 1.2); pluck(n, t + i * 0.05, 0.4, 3, fx); }),
    slide: (t) => brush(t, 0.16, 1500, 0.2, fx, 'bandpass', 800), spark: (t) => bell(86, t, 0.09, fx, 0.2),
    push: (t, e) => { brush(t, e.big ? 0.6 : 0.35, 500, e.big ? 0.5 : 0.32, fx, 'bandpass', 2600); [62, 69, 74].slice(0, e.big ? 3 : 2).forEach((n, i) => pluck(n, t + i * 0.035, 0.4, 3, fx)); if (e.coffee) for (const d of [0, 0.09, 0.18]) brush(t + d, 0.06, 900, 0.3, fx, 'bandpass', 500); },
    wall: (t, e) => { brush(t, 0.14, 600, Math.min(0.6, 0.12 + e.hard * 0.03), fx, 'bandpass', 160); pluck(38, t, 0.6, 2, fx, 0); }, bump: (t, e) => { brush(t, 0.09, 420, Math.min(0.5, 0.12 + e.hard * 0.05), fx, 'bandpass', 180); pluck(45, t, 0.4, 3, fx, 0); }, scrape: (t) => brush(t, 0.08, 2300, 0.1, fx),
    land: (t, e) => { brush(t, 0.14, 240, Math.min(0.5, e.hard * 0.05), fx, 'lowpass', 80); for (const n of [88, 93]) bell(n, t + 0.02, 0.04, fx, 0.15); }, fall: (t) => { brush(t, 0.7, 800, 0.5, fx, 'lowpass', 160); tone('triangle', 420, t, 0.5, 0.14, { end: 120 }); }, back: (t) => [60, 67].forEach((n, i) => pluck(n, t + i * 0.09, 0.4, 5, fx)),
    drop: (t, e) => { const k = e.drop.k; if (k === 'milk') { for (const n of [91, 96, 93]) bell(n, t + (n % 4) * 0.03, 0.07, fx, 0.2); brush(t, 0.25, 700, 0.2, fx, 'lowpass', 300); } else if (k === 'petals') brush(t, 0.6, 3000, 0.22, fx, 'bandpass', 900); else if (k === 'ice') { for (const n of [98, 103, 100, 105]) bell(n, t + (n % 5) * 0.03, 0.07, fx, 0.35); brush(t, 0.4, 5200, 0.2, fx, 'highpass'); } else if (k === 'paper') brush(t, 0.2, 900, 0.4, fx, 'bandpass', 2600); else if (k === 'orange') pluck(48 + (e.drop.id % 5) * 2, t + (e.drop.id % 5) * 0.04, 0.4, 6, fx, 0); },
    slip: (t) => { brush(t, 0.5, 1900, 0.3, fx, 'bandpass', 700); tone('triangle', 700, t, 0.4, 0.08, { end: 380 }); }, iced: (t) => { brush(t, 0.4, 4200, 0.2, fx, 'highpass'); bell(100, t, 0.06, fx, 0.3); }, petals: (t) => brush(t, 0.5, 2400, 0.25), hit: (t) => { brush(t, 0.12, 1100, 0.6, fx, 'bandpass', 300); pluck(50, t, 0.6, 2, fx, 0); }, squash: (t) => { brush(t, 0.12, 500, 0.5, fx, 'lowpass', 160); tone('sine', 300, t, 0.1, 0.2, { end: 110 }); },
    lap: (t) => [74, 79, 83].forEach((n, i) => bell(n, t + i * 0.09, 0.17, fx, 0.9)), wake: (t) => { big(62, t, 0.4); big(57, t + 0.4, 0.4); },
  };
  return {
    open, levels, hear(e) { if (ac && ac.state === 'running' && settings.sound) on[e.k]?.(ac.currentTime + 0.002, e); },
    // the road under the wheels, the motor, and the squeal of a slide
    run(v, sliding, kind, air) {
      if (!slide) return; const t = ac.currentTime; slide.g.gain.setTargetAtTime(air ? 0.01 : sliding ? 0.13 : kind === 'cobble' || kind === 'planks' ? v * 0.005 : v * 0.0022, t, 0.05); slide.band.frequency.setTargetAtTime(sliding ? 1500 + v * 20 : kind === 'planks' ? 240 : kind === 'cobble' ? 420 : 700 + v * 30, t, 0.05);
      hum.o.frequency.setTargetAtTime(34 + v * 2.9 + (air ? 16 : 0), t, 0.07); hum.low.frequency.setTargetAtTime(140 + v * 13, t, 0.08); hum.g.gain.setTargetAtTime(0.05 + v * 0.0024, t, 0.1);
    },
    // over the line: won, or home in the rest
    home(place) { playing = false; if (slide) { slide.g.gain.setTargetAtTime(0, ac.currentTime, 0.2); hum.g.gain.setTargetAtTime(0, ac.currentTime, 0.4); } if (!ac || !settings.sound) return; const t = ac.currentTime + 0.05; (place === 1 ? [62, 66, 69, 74, 78, 81, 86] : place <= 3 ? [62, 66, 69, 74] : [69, 66, 62]).forEach((n, i) => { bell(n + 12, t + i * 0.1, 0.18, fx, 1.3); pluck(n, t + i * 0.1, 0.5, 3, fx); }); if (place === 1) big(50, t + 0.8, 0.8); },
    start(hour) { tune = TUNES[hour < 0.33 ? 0 : hour < 0.66 ? 1 : 2]; BEAT = 0.2; beat = 0; next = 0; part = 0; playing = true; clearInterval(timer); timer = setInterval(keepUp, 60); },
    parts(n) { part = n; BEAT = n > 1 ? 0.188 : 0.2; },
    stop() { playing = false; clearInterval(timer); if (slide) { slide.g.gain.setTargetAtTime(0, ac.currentTime, 0.02); hum.g.gain.setTargetAtTime(0, ac.currentTime, 0.02); } }, rest() { ac?.suspend().catch(() => {}); }, wake() { ac?.resume().catch(() => {}); },
  };
}
