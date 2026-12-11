// This phone's own settings, the same four in every game: animations, vibration, sound and keeping the screen on.
// Stored per game on this phone. Animations off sets data-fx="off" on <html>, which every game's CSS already honours;
// the system's reduced-motion setting turns them off by default. Copied from packages/rooms; edit it there.

const KEY = 'gamenight:device';
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };

let prefs = { fx: !reduced(), buzz: true, sound: true, awake: true, ...read() };
let lock = null, wanted = false, audio = null;

export const SETTINGS = [
  { key: 'fx', label: 'Animations', note: 'Moving cards, dice and screens.' },
  { key: 'buzz', label: 'Vibration', note: 'A short buzz when it is your turn.', when: () => 'vibrate' in navigator },
  { key: 'sound', label: 'Sound', note: 'A soft beep when a timer runs out.' },
  { key: 'awake', label: 'Keep screen on', note: 'While a game is running.', when: () => 'wakeLock' in navigator },
];

export const get = (k) => prefs[k];
export function set(k, v) {
  prefs = { ...prefs, [k]: !!v };
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* storage blocked */ }
  apply();
}

// Put the animations choice on <html> and keep the wake lock in line with the setting.
export function apply() {
  document.documentElement.dataset.fx = prefs.fx ? 'on' : 'off';
  if (wanted && prefs.awake) awake(true); else release();
}

async function grab() {
  if (lock || !prefs.awake || !wanted || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
  try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch { lock = null; }
}
function release() { try { lock?.release(); } catch { /* gone */ } lock = null; }

// Call awake(true) while a game runs and awake(false) when it ends. The lock comes back after the page is hidden.
export function awake(on) { wanted = !!on; if (on) grab(); else release(); }
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', grab);

export function buzz(pattern = 40) { if (prefs.buzz && 'vibrate' in navigator) try { navigator.vibrate(pattern); } catch { /* not allowed */ } }

// A short soft tone. Browsers only allow sound after a tap, so the first call after a tap unlocks it.
export function beep({ freq = 660, ms = 160 } = {}) {
  if (!prefs.sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.frequency.value = freq; o.type = 'sine';
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.15, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + ms / 1000 + 0.02);
  } catch { /* no audio */ }
}

if (typeof document !== 'undefined') apply();
