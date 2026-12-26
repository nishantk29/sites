// All the sound, made by the page: plucked strings, small bells, a bass and a clock. Nothing is downloaded.
// The music runs at exactly 120 beats a minute, so its tick is the watch's own: two to a second. It gains a part at every
// street clock Bas passes, and each quarter of the day has its own tune. All four are ours.
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12), BEAT = 0.25;

// bars: the bass note, then the chord the strings walk over. air: the bells' tune over sixteen bars, [eighth, note, length]
const NIGHT = { // A minor, light on its feet
  walk: [0, 2, 1, 2, 3, 2, 1, 2], soft: true,
  bars: [[45, [57, 60, 64, 69]], [41, [57, 60, 65, 69]], [43, [55, 59, 62, 67]], [40, [56, 59, 64, 68]], [45, [57, 60, 64, 72]], [38, [57, 62, 65, 69]], [41, [57, 60, 65, 72]], [40, [56, 59, 64, 71]]],
  air: [[0, 76, 2], [3, 72, 1], [4, 69, 4], [10, 72, 1], [11, 74, 1], [12, 77, 4], [16, 74, 2], [19, 71, 1], [20, 67, 4], [24, 68, 2], [26, 71, 2], [28, 76, 4], [32, 81, 2], [35, 79, 1], [36, 76, 4], [42, 74, 1], [43, 76, 1], [44, 77, 4], [48, 76, 2], [50, 74, 1], [51, 72, 1], [52, 69, 4], [56, 71, 3], [60, 68, 4],
    [64, 84, 2], [66, 83, 1], [67, 81, 1], [68, 76, 4], [76, 81, 4], [80, 79, 2], [82, 77, 1], [83, 76, 1], [84, 74, 4], [88, 76, 6], [96, 72, 2], [98, 74, 2], [100, 76, 4], [106, 77, 2], [108, 74, 4], [112, 72, 2], [114, 74, 2], [116, 77, 4], [120, 76, 2], [122, 74, 2], [124, 71, 4]],
};
const FIRST = { // F with a raised fourth: the sky getting lighter
  walk: [0, 1, 2, 3, 1, 2, 3, 2],
  bars: [[41, [60, 65, 69, 72]], [43, [59, 62, 67, 74]], [45, [60, 64, 69, 72]], [41, [57, 60, 65, 71]], [38, [57, 62, 65, 69]], [43, [59, 62, 67, 71]], [36, [60, 64, 67, 76]], [36, [58, 64, 67, 72]]],
  air: [[0, 72, 3], [3, 77, 3], [6, 79, 2], [8, 83, 5], [14, 81, 2], [16, 79, 3], [19, 76, 3], [22, 72, 2], [24, 71, 6], [32, 69, 3], [35, 74, 3], [38, 77, 2], [40, 79, 5], [46, 77, 1], [47, 76, 1], [48, 76, 6], [56, 74, 3], [59, 72, 5],
    [64, 84, 3], [67, 81, 3], [70, 77, 2], [72, 79, 3], [75, 83, 5], [80, 84, 3], [83, 81, 3], [86, 76, 2], [88, 77, 6], [96, 81, 3], [99, 77, 3], [102, 74, 2], [104, 71, 3], [107, 74, 5], [112, 76, 3], [115, 79, 3], [118, 84, 2], [120, 82, 6]],
};
const MORNING = { // C, in full stride
  walk: [0, 2, 3, 1, 2, 3, 0, 2],
  bars: [[36, [60, 64, 67, 72]], [45, [60, 64, 69, 72]], [41, [60, 65, 69, 72]], [43, [59, 62, 67, 74]], [40, [59, 64, 67, 71]], [45, [57, 60, 64, 69]], [38, [57, 62, 65, 72]], [43, [59, 62, 65, 67]]],
  air: [[0, 79, 1], [1, 76, 1], [2, 79, 2], [4, 84, 3], [7, 83, 1], [8, 81, 2], [10, 79, 2], [12, 76, 4], [16, 77, 1], [17, 74, 1], [18, 77, 2], [20, 81, 3], [23, 79, 1], [24, 79, 2], [26, 74, 6], [32, 76, 1], [33, 79, 1], [34, 83, 2], [36, 79, 4], [40, 81, 1], [41, 79, 1], [42, 76, 2], [44, 72, 4], [48, 74, 2], [50, 77, 2], [52, 81, 2], [54, 84, 2], [56, 83, 6],
    [64, 84, 3], [67, 86, 1], [68, 88, 4], [72, 84, 3], [75, 81, 1], [76, 76, 4], [80, 81, 2], [82, 84, 2], [84, 81, 2], [86, 77, 2], [88, 79, 3], [91, 77, 1], [92, 74, 4], [96, 83, 2], [98, 79, 2], [100, 76, 4], [104, 84, 2], [106, 81, 2], [108, 76, 4], [112, 77, 2], [114, 74, 2], [116, 81, 2], [118, 77, 2], [120, 79, 7]],
};
const NOON = { // D, bright and a little out of breath
  walk: [0, 1, 3, 2, 0, 1, 3, 2],
  bars: [[38, [57, 62, 66, 69]], [38, [57, 62, 66, 74]], [43, [59, 62, 67, 71]], [45, [57, 61, 64, 69]], [47, [59, 62, 66, 71]], [42, [57, 61, 66, 69]], [43, [59, 62, 67, 74]], [45, [57, 61, 64, 67]]],
  air: [[0, 81, 2], [2, 78, 1], [3, 81, 1], [4, 86, 4], [8, 85, 1], [9, 83, 1], [10, 81, 2], [12, 78, 4], [16, 79, 2], [18, 83, 2], [20, 86, 3], [23, 83, 1], [24, 81, 6], [32, 78, 1], [33, 83, 1], [34, 86, 2], [36, 90, 4], [40, 88, 1], [41, 85, 1], [42, 81, 2], [44, 78, 4], [48, 79, 1], [49, 83, 1], [50, 86, 2], [52, 91, 3], [55, 90, 1], [56, 88, 7],
    [64, 90, 3], [67, 88, 1], [68, 86, 4], [72, 81, 3], [75, 83, 1], [76, 86, 4], [80, 91, 2], [82, 90, 1], [83, 88, 1], [84, 86, 2], [86, 83, 2], [88, 85, 3], [91, 81, 5], [96, 86, 2], [98, 83, 2], [100, 78, 4], [104, 85, 2], [106, 81, 2], [108, 78, 4], [112, 79, 2], [114, 83, 2], [116, 86, 2], [118, 91, 2], [120, 88, 3], [123, 85, 5]],
};
const TUNES = [NIGHT, FIRST, MORNING, NOON];

export function makeSound(settings) {
  let tune = NIGHT, ac = null, out, music, fx, echo, hiss, slide = null, timer = 0, beat = 0, next = 0, part = 0, low = false, playing = false, run = 0, runAt = 0;
  const strings = new Map();

  function open() { // browsers only allow sound after a touch or a key
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch { return; } // no sound, but the game still starts
    out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 4; out.connect(ac.destination);
    music = ac.createGain(); fx = ac.createGain(); music.connect(out); fx.connect(out); levels();
    echo = ac.createDelay(1); echo.delayTime.value = BEAT * 1.5; const back = ac.createGain(), soft = ac.createBiquadFilter(); back.gain.value = 0.28; soft.type = 'lowpass'; soft.frequency.value = 1900; echo.connect(soft); soft.connect(back); back.connect(echo); soft.connect(music);
    const n = ac.sampleRate; hiss = ac.createBuffer(1, n, n); const d = hiss.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), band = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = hiss; src.loop = true; band.type = 'bandpass'; band.Q.value = 0.9; g.gain.value = 0; src.connect(band); band.connect(g); g.connect(fx); src.start(); slide = { g, band };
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

  function eighth(i, at) {
    const [root, chord] = tune.bars[Math.floor(i / 8) % 8], k = i % 8;
    brush(at, 0.018, k % 2 ? 3100 : 4300, k % 2 ? 0.10 : 0.16, music); // the watch
    if (low) { brush(at, 0.03, 2600, 0.5, music); pluck(k % 4 === 0 ? root : root + 12, at, 0.5, 5, music, 0); if (k % 2 === 0) pluck(chord[3] + 12, at, 0.2, 3); return; }
    pluck(chord[tune.walk[k]] + (tune.soft ? 0 : 12), at, k % 2 ? 0.2 : 0.3, tune.soft ? 6 : 4);
    if (k === 0 || k === 3 || k === 6) pluck(k === 6 ? root + 7 : root, at, k ? 0.42 : 0.62, 8, music, 0);
    if (part > 0) for (const [w, n, l] of tune.air) if (w === i % 128) { bell(n, at, 0.12, music, 0.35 + l * 0.22); if (part > 1) tone('triangle', hz(n - 12), at, BEAT * l, 0.07, { to: music, rise: 0.05, cut: 1700 }); }
    if (part > 1 && k === 0) for (const n of chord.slice(0, 3)) tone('triangle', hz(n), at, BEAT * 7, 0.028, { to: music, rise: 0.35, cut: 900 });
    if (part > 2) { if (k === 0 || k === 4) brush(at, 0.12, 150, 0.38, music, 'lowpass', 60); if (k === 2 || k === 6) brush(at, 0.09, 1900, 0.13, music); if (k % 2) brush(at, 0.04, 6400, 0.05, music); }
  }
  function keepUp() { if (!ac || ac.state !== 'running' || !playing) return; if (next < ac.currentTime) next = ac.currentTime + 0.05; while (next < ac.currentTime + 0.25) { eighth(beat++, next); next += BEAT; } }

  const on = {
    jump: (t) => { brush(t, 0.14, 480, 0.16, fx, 'bandpass', 1400); pluck(64, t, 0.2, 5, fx, 0); },
    land: (t, e) => { if (e.hard > 3) brush(t, 0.09, 260, Math.min(0.4, e.hard * 0.03), fx, 'lowpass', 90); if (e.clean) brush(t, 0.2, 1500, 0.1, fx, 'bandpass', 600); },
    tick: (t) => { run = t - runAt > 1.1 ? 0 : Math.min(9, run + 1); runAt = t; bell([76, 79, 81, 84, 86, 88, 91, 93, 96, 98][run], t, 0.13, fx, 0.4); },
    snatch: (t) => bell(84, t, 0.13, fx, 0.3),
    door: (t) => [72, 76, 79, 84].forEach((n, i) => bell(n, t + i * 0.06, 0.17, fx, 0.9)),
    clock: (t) => { big(60, t, 0.5); big(55, t + 0.5, 0.5); },
    knock: (t, e) => { brush(t, 0.2, 900, 0.5, fx, 'bandpass', 200); pluck(40, t, 0.7, 2, fx, 0); if (e.by === 'water') brush(t, 0.6, 700, 0.5, fx, 'lowpass', 200); for (let i = 0; i < Math.min(4, e.lost); i++) bell(91 - i * 3, t + 0.05 + i * 0.05, 0.08, fx, 0.25); },
    vault: (t) => { brush(t, 0.08, 300, 0.4, fx, 'lowpass', 90); pluck(57, t, 0.5, 3, fx); pluck(69, t + 0.05, 0.4, 3, fx); },
    smash: (t) => { brush(t, 0.22, 1300, 0.6, fx, 'bandpass', 240); pluck(43, t, 0.8, 1, fx, 0); },
    crack: (t) => { brush(t, 0.05, 5200, 0.24, fx, 'highpass'); bell(100, t, 0.05, fx, 0.12); }, fell: (t) => { brush(t, 0.35, 5200, 0.3, fx, 'highpass'); for (const n of [96, 101, 98]) bell(n, t + (n % 5) * 0.03, 0.06, fx, 0.2); },
    wheel: (t) => { brush(t, 0.5, 300, 0.4, fx, 'bandpass', 900); tone('sawtooth', 70, t, 0.6, 0.12, { end: 140, cut: 500 }); }, thrown: (t) => { brush(t, 0.4, 600, 0.4, fx, 'bandpass', 3000); [60, 67, 72, 79].forEach((n, i) => pluck(n, t + i * 0.04, 0.5, 4, fx)); }, flung: (t) => on.thrown(t),
    hook: (t) => { pluck(76, t, 0.4, 1, fx, 0.2); brush(t, 0.07, 4200, 0.22); }, lift: (t) => { bell(79, t, 0.15); tone('triangle', 110, t, 0.8, 0.12, { end: 165, cut: 700 }); }, spin: (t) => brush(t, 0.5, 400, 0.34, fx, 'bandpass', 1200), out: (t) => bell(84, t, 0.15),
    lifted: (t) => brush(t, 0.6, 400, 0.3, fx, 'bandpass', 1800), grab: (t) => { brush(t, 0.08, 500, 0.3, fx, 'lowpass', 150); pluck(52, t, 0.4, 4, fx, 0); }, flood: (t) => brush(t, 2.2, 260, 0.7, fx, 'lowpass', 900),
    stopped: (t) => { for (const d of [0, 0.24, 0.6]) brush(t + d, 0.03, 2600, 0.5); pluck(45, t + 0.6, 0.6, 7, fx); }, back: (t) => [64, 60, 57].forEach((n, i) => pluck(n, t + i * 0.1, 0.45, 6, fx)),
  };
  return {
    open, levels,
    hear(e) { if (ac && ac.state === 'running' && settings.sound) on[e.k]?.(ac.currentTime + 0.002, e); },
    // the ground rushing by: a hiss on a rail, a low rush when he is tucked, wind when he is quick
    run(s, kind) {
      if (!slide) return; const on = s.mode === 'run', loud = !on ? 0 : kind === 'rail' ? 0.16 : kind === 'wet' ? 0.12 : s.tuck ? 0.03 + s.v * 0.004 : Math.max(0, s.v - 13) * 0.006;
      slide.g.gain.setTargetAtTime(loud, ac.currentTime, 0.05); slide.band.frequency.setTargetAtTime((kind === 'rail' ? 2200 : 420) + s.v * 60, ac.currentTime, 0.05); low = s.secs < 600 && s.mode !== 'lost';
    },
    // the hour, struck on the city's bell when he gets there
    toll(hour) { playing = false; if (slide) slide.g.gain.setTargetAtTime(0, ac.currentTime, 0.05); if (!ac || !settings.sound) return; const t = ac.currentTime + 0.1; [72, 76, 79, 84].forEach((n, i) => bell(n, t + i * 0.08, 0.2, fx, 1.4)); for (let i = 0; i < hour; i++) big(48, t + 0.6 + i * 0.72, 0.8); },
    start(hour) { tune = TUNES[Math.floor((hour - 1) / 3)]; beat = 0; next = 0; low = false; playing = true; clearInterval(timer); timer = setInterval(keepUp, 60); },
    stop() { playing = false; clearInterval(timer); if (slide) slide.g.gain.setTargetAtTime(0, ac.currentTime, 0.02); },
    parts(n) { part = n; },
    rest() { ac?.suspend().catch(() => {}); }, wake() { ac?.resume().catch(() => {}); },
  };
}
