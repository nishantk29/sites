// All the sound, made by the page: a music box, plucked strings, small bells and the noises of a lock. Nothing is downloaded.
// The music is a slow waltz for each of the four metals. When a warden wakes, the same tune is wound tighter: quicker, an
// octave down, with a drum under it. All four are ours.
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12), SLOW = 0.29, QUICK = 0.205;

// bars: the bass note, then its chord, three beats to a bar. air: the music box's tune over sixteen bars, [eighth, note, length]
const BRASS = { // G, a parlour waltz with one wrong note in it
  bars: [[43, [59, 62, 67]], [47, [59, 62, 66]], [40, [59, 64, 67]], [48, [60, 64, 67]], [45, [57, 60, 64]], [38, [57, 60, 66]], [43, [59, 62, 67]], [39, [58, 63, 67]]],
  air: [[0, 83, 3], [3, 86, 1], [4, 83, 2], [6, 78, 4], [10, 79, 2], [12, 76, 3], [15, 79, 1], [16, 83, 2], [18, 84, 5], [24, 84, 2], [26, 83, 2], [28, 81, 2], [30, 78, 4], [34, 74, 2], [36, 79, 6], [42, 75, 4], [46, 79, 2],
    [48, 91, 3], [51, 90, 1], [52, 86, 2], [54, 83, 4], [58, 86, 2], [60, 88, 3], [63, 86, 1], [64, 83, 2], [66, 79, 5], [72, 81, 2], [74, 84, 2], [76, 88, 2], [78, 86, 3], [81, 84, 1], [82, 78, 2], [84, 79, 5], [90, 82, 2], [92, 79, 2], [94, 75, 2]],
};
const COPPER = { // D with a raised sixth, like something heard over water
  bars: [[38, [57, 62, 65]], [43, [59, 62, 67]], [38, [57, 62, 65]], [36, [60, 64, 67]], [41, [57, 60, 65]], [36, [55, 60, 64]], [43, [59, 62, 67]], [45, [57, 60, 64]]],
  air: [[0, 74, 2], [2, 77, 2], [4, 81, 2], [6, 83, 5], [12, 81, 3], [15, 77, 3], [18, 76, 5], [24, 77, 2], [26, 81, 2], [28, 84, 2], [30, 79, 5], [36, 83, 3], [39, 79, 3], [42, 76, 6],
    [48, 86, 4], [52, 84, 2], [54, 83, 3], [57, 79, 3], [60, 81, 2], [62, 77, 2], [64, 74, 2], [66, 72, 5], [72, 77, 3], [75, 84, 3], [78, 83, 2], [80, 79, 2], [82, 76, 2], [84, 74, 3], [87, 71, 3], [90, 69, 6]],
};
const IRON = { // C minor, stern, and secretly enjoying it
  bars: [[36, [55, 60, 63]], [44, [56, 60, 63]], [41, [56, 60, 65]], [43, [55, 59, 62]], [36, [55, 60, 63]], [39, [58, 63, 67]], [38, [56, 60, 65]], [43, [55, 59, 65]]],
  air: [[0, 72, 1], [1, 75, 1], [2, 79, 4], [6, 80, 3], [9, 79, 1], [10, 75, 2], [12, 77, 1], [13, 80, 1], [14, 84, 4], [18, 83, 5], [24, 84, 2], [26, 79, 2], [28, 75, 2], [30, 79, 3], [33, 82, 3], [36, 80, 2], [38, 77, 2], [40, 74, 2], [42, 71, 5],
    [48, 87, 3], [51, 86, 1], [52, 84, 2], [54, 80, 4], [58, 84, 2], [60, 82, 2], [62, 80, 2], [64, 77, 2], [66, 79, 5], [72, 75, 1], [73, 79, 1], [74, 84, 4], [78, 82, 2], [80, 79, 2], [82, 75, 2], [84, 74, 2], [86, 77, 2], [88, 80, 2], [90, 79, 3], [93, 71, 3]],
};
const STEEL = { // E minor, cold and tidy, like a clock in an empty bank
  bars: [[40, [59, 64, 67]], [38, [59, 62, 66]], [36, [59, 64, 67]], [47, [57, 63, 66]], [45, [57, 60, 64]], [40, [59, 64, 67]], [42, [57, 60, 64]], [47, [57, 63, 66]]],
  air: [[0, 88, 2], [4, 83, 2], [6, 86, 2], [10, 78, 2], [12, 79, 2], [14, 83, 2], [16, 88, 2], [18, 87, 5], [24, 84, 2], [28, 81, 2], [30, 83, 2], [34, 76, 2], [36, 78, 2], [38, 81, 2], [40, 84, 2], [42, 83, 5],
    [48, 91, 3], [51, 88, 3], [54, 90, 3], [57, 86, 3], [60, 88, 2], [62, 86, 2], [64, 83, 2], [66, 81, 3], [69, 78, 3], [72, 76, 2], [74, 81, 2], [76, 84, 2], [78, 83, 3], [81, 79, 3], [84, 81, 2], [86, 78, 2], [88, 76, 2], [90, 75, 6]],
};
const TUNES = { brass: BRASS, copper: COPPER, iron: IRON, steel: STEEL };

export function makeSound(settings) {
  let tune = BRASS, ac = null, out, music, fx, echo, hiss, timer = 0, beat = 0, next = 0, tight = false, playing = false, steps = 0;
  const strings = new Map();

  function open() { // browsers only allow sound after a touch or a key
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch { return; } // no sound, but the game still starts
    out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 4; out.connect(ac.destination);
    music = ac.createGain(); fx = ac.createGain(); music.connect(out); fx.connect(out); levels();
    echo = ac.createDelay(1); echo.delayTime.value = SLOW * 1.5; const back = ac.createGain(), soft = ac.createBiquadFilter(); back.gain.value = 0.28; soft.type = 'lowpass'; soft.frequency.value = 1900; echo.connect(soft); soft.connect(back); back.connect(echo); soft.connect(music);
    const n = ac.sampleRate; hiss = ac.createBuffer(1, n, n); const d = hiss.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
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
    const k = i % 6, [root, chord] = tune.bars[Math.floor(i / 6) % 8], len = tight ? QUICK : SLOW;
    for (const [w, n, l] of tune.air) if (w === i % 96) { bell(tight ? n - 12 : n, at, 0.17, music, 0.5 + l * 0.3); if (tight) pluck(n - 12, at, 0.26, 3); else if (Math.floor(i / 96) % 2) pluck(n - 12, at, 0.12, 5); }
    if (k === 0) pluck(root, at, tight ? 0.6 : 0.42, 7, music, 0);
    if (k === 2 || k === 4) for (const n of chord.slice(k / 2 - 1)) pluck(n, at + (n % 3) * 0.008, 0.13, 6);
    if (tight) { if (k === 0 || k === 3) brush(at, 0.14, 130, 0.5, music, 'lowpass', 50); brush(at, 0.03, k % 2 ? 5200 : 3000, 0.1, music); if (k % 2) pluck(root + (k === 5 ? 7 : 12), at, 0.3, 6, music, 0); } else if (k === 0 && i % 12 === 0) for (const n of chord) tone('triangle', hz(n), at, len * 11, 0.02, { to: music, rise: 0.6, cut: 800 });
  }
  function keepUp() { if (!ac || ac.state !== 'running' || !playing) return; if (next < ac.currentTime) next = ac.currentTime + 0.05; while (next < ac.currentTime + 0.25) { eighth(beat++, next); next += tight ? QUICK : SLOW; } }

  // iron on iron, at a pitch: most of what a lock says
  const clank = (t, n, vol, dull = 2) => { pluck(n, t, vol, dull, fx, 0); brush(t, 0.05, 2200, vol * 0.35); }, thud = (t, vol) => { brush(t, 0.16, 190, vol, fx, 'lowpass', 60); tone('sine', 90, t, 0.18, vol * 0.5, { end: 46 }); };
  const rise = (t, notes, vol = 0.17, gap = 0.07) => notes.forEach((n, i) => bell(n, t + i * gap, vol, fx, 0.9));
  const on = {
    coin: (t) => { bell(88, t, 0.15, fx, 0.4); bell(93, t + 0.07, 0.15, fx, 0.6); }, label: (t) => rise(t, [79, 83, 86, 91]), tool: (t) => rise(t, [67, 71, 74, 79, 83], 0.2, 0.1), letter: (t) => bell(81, t, 0.16), spelled: (t) => rise(t, [76, 79, 84, 88]),
    lever: (t) => { clank(t, 45, 0.7); clank(t + 0.09, 40, 0.8); }, post: (t) => clank(t, 57, 0.4, 3), cut: (t) => { clank(t, 76, 0.5, 1); brush(t, 0.2, 3600, 0.2); }, clasp: (t) => { clank(t, 64, 0.5, 1); clank(t + 0.12, 52, 0.7); bell(83, t + 0.16, 0.14); },
    wedge: (t) => { clank(t, 38, 0.8); thud(t, 0.4); }, lift: (t) => clank(t, 50, 0.5), clamp: (t) => clank(t, 38, 0.6), file: (t) => { for (let i = 0; i < 4; i++) brush(t + i * 0.12, 0.1, 3400 + (i % 2) * 900, 0.3); clank(t + 0.5, 55, 0.6); },
    light: (t) => { brush(t, 0.5, 700, 0.3, fx, 'bandpass', 2600); bell(76, t + 0.1, 0.12, fx, 1.2); }, aim: (t) => bell(95, t, 0.08, fx, 0.5), draw: (t) => tone('sine', 140, t, 0.5, 0.16, { end: 280 }), drag: (t) => brush(t, 0.2, 260, 0.3, fx, 'lowpass', 160), push: (t) => { brush(t, 0.3, 320, 0.42, fx, 'lowpass', 160); },
    stand: (t) => { clank(t, 66, 0.4, 1); bell(79, t + 0.06, 0.1, fx, 0.4); }, trap: (t) => clank(t, 72, 0.4, 1), valve: (t) => { brush(t, 0.5, 1800, 0.3, fx, 'bandpass', 600); clank(t + 0.1, 44, 0.6); }, pillar: (t) => clank(t, 40, 0.8),
    press: (t) => clank(t, 43, 0.6), release: (t) => clank(t, 47, 0.35, 4), turn: (t) => { for (let i = 0; i < 6; i++) brush(t + i * 0.1, 0.03, 1500, 0.32); tone('sawtooth', 52, t, 0.7, 0.13, { end: 66, cut: 340 }); }, settled: (t) => { thud(t, 0.55); clank(t, 36, 0.55); },
    soon: (t) => { for (let i = 0; i < 3; i++) bell(72, t + i * 0.3, 0.1, fx, 0.2); }, tick: (t) => brush(t, 0.02, steps++ % 2 ? 2700 : 3500, 0.2),
    swing: (t) => brush(t, 0.13, 900, 0.22, fx, 'bandpass', 2600), guard: (t) => clank(t, 59, 0.25, 3), clang: (t) => { clank(t, 69, 0.7, 1); bell(74, t, 0.14, fx, 0.6); }, hurt: (t) => { thud(t, 0.6); clank(t, 41, 0.6); tone('triangle', 330, t, 0.25, 0.16, { end: 160 }); },
    lost: (t) => [62, 58, 55, 50].forEach((n, i) => pluck(n, t + i * 0.16, 0.5, 6, fx)), rewind: (t) => brush(t, 0.5, 2400, 0.2, fx, 'bandpass', 400), hit: (t) => { clank(t, 62, 0.8, 1); thud(t, 0.3); }, break: (t) => { for (let i = 0; i < 5; i++) clank(t + i * 0.04, 60 + ((i * 7) % 12), 0.4, 1); },
    shoot: (t) => { brush(t, 0.1, 1700, 0.24); pluck(74, t, 0.35, 2, fx, 0); }, spent: (t) => brush(t, 0.04, 3000, 0.12), hop: (t) => pluck(67, t, 0.22, 4, fx, 0), lunge: (t) => brush(t, 0.24, 500, 0.4, fx, 'bandpass', 1500), bench: (t, e) => e.news && rise(t, [67, 74, 79], 0.13, 0.12), pin: (t) => rise(t, [79, 84], 0.15),
    warden: (t) => { big(43, t, 0.7); big(39, t + 0.8, 0.7); }, opened: (t) => { clank(t, 48, 0.7); rise(t + 0.1, [72, 79], 0.14); }, slam: (t) => { thud(t, 0.9); clank(t, 33, 0.9); }, stomp: (t) => thud(t, 0.8), thud: (t) => thud(t, 0.7), sweep: (t) => brush(t, 0.35, 700, 0.35, fx, 'bandpass', 2000),
    bow: (t) => rise(t, [79, 74], 0.14, 0.14), newface: (t) => bell(86, t, 0.12, fx, 0.4), set: (t) => { clank(t, 57, 0.6, 1); bell(84, t, 0.16); }, sink: (t) => tone('sine', 220, t, 0.3, 0.12, { end: 110 }), rise: (t) => tone('sine', 110, t, 0.3, 0.12, { end: 220 }), number: (t) => bell(79, t, 0.12, fx, 0.3),
    drain: (t) => brush(t, 1.6, 900, 0.5, fx, 'lowpass', 200), flood: (t) => brush(t, 1.6, 240, 0.6, fx, 'lowpass', 900), leap: (t) => brush(t, 0.35, 420, 0.42, fx, 'lowpass', 1200), strike: (t) => big(60, t, 0.5), sleep: (t) => { pluck(57, t, 0.4, 6, fx); pluck(52, t + 0.2, 0.4, 6, fx); }, burst: (t) => { brush(t, 0.3, 1200, 0.5, fx, 'bandpass', 300); clank(t, 50, 0.7); }, shutter: (t) => { for (let i = 0; i < 4; i++) clank(t + i * 0.05, 55 - i, 0.35, 2); },
    newword: (t) => rise(t, [74, 77, 81], 0.12, 0.1), wrong: (t) => tone('triangle', 150, t, 0.3, 0.2, { end: 110, cut: 700 }), lump: (t) => { clank(t, 36, 0.9); }, back: (t) => brush(t, 0.2, 800, 0.2), flip: (t) => tone('sine', 300, t, 0.25, 0.14, { end: 600 }), change: (t) => { big(55, t, 0.5); clank(t, 45, 0.7); }, beaten: (t) => { for (let i = 0; i < 8; i++) clank(t + i * 0.09, 64 - i * 2, 0.5, 1); big(48, t + 0.8, 0.7); },
  };
  return {
    open, levels,
    hear(e) { if (ac && ac.state === 'running' && settings.sound) on[e.k]?.(ac.currentTime + 0.002, e); },
    mood(warden) { if (tight !== !!warden) { tight = !!warden; beat = 0; } },
    // the lock turning over, once and for good
    finish() { playing = false; if (!ac || !settings.sound) return; const t = ac.currentTime + 0.5; for (let i = 0; i < 5; i++) clank(t + i * 0.14, 48 + i * 3, 0.6, 1); rise(t + 0.8, [67, 71, 74, 79, 83, 86, 91], 0.2, 0.09); big(43, t + 1.5, 0.6); },
    start(metal) { tune = TUNES[metal]; beat = 0; next = 0; tight = false; playing = true; clearInterval(timer); timer = setInterval(keepUp, 60); },
    stop() { playing = false; clearInterval(timer); },
    rest() { ac?.suspend().catch(() => {}); }, wake() { ac?.resume().catch(() => {}); },
  };
}
