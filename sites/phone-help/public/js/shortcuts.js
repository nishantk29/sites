// The shortcuts: small moves of a finger or a button. Each says what happens in the picture (moves.js); its words are in
// lang/cuts/<code>.json under cut.<id>.name and cut.<id>.<phone>, or cut.<id>.all where every phone does the same. A language
// that has that file has cuts.title in its own file too, and only then does the front page offer the shortcuts.
// Checked on the makers' own help pages; the page is in `from`, and what is not on one is left out.
const low = [138, 584];
const slide = (from, to, more = {}) => ['slide', { from, to, ...more }];
const tap = (at, more = {}) => ['tap', { at, ...more }];
const press = (on, more = {}) => ['press', { on, ...more }];
const pinch = (at, more = {}) => ['pinch', { at, ...more }];
const guide = (id) => `https://support.apple.com/guide/iphone/${id}/ios`;
const GESTURES = guide('iphfdf164cac'), CAMERA = guide('iph263472f78'), TYPING = guide('iph3c50f96e'), EDITING = guide('iph1a9cae52c'), CALLS = guide('iph3c9947bf');

// In the order somebody new would want them.
export const SHELVES = {
  around: ['home', 'back', 'apps', 'switch', 'close', 'look', 'controls', 'news', 'menu', 'top', 'fresh', 'reach'],
  buttons: ['shot', 'palm', 'hush', 'refuse', 'silent', 'siri', 'pay', 'backtap', 'wake', 'off', 'stuck', 'sos'],
  camera: ['locktorch', 'lockcam', 'volsnap', 'film', 'burst', 'near'],
  writing: ['caret', 'stop', 'caps', 'letters', 'word', 'words', 'copy', 'paste', 'undo', 'shake', 'zoom', 'aloud'],
};
const NAV = 'https://support.google.com/pixelphone/answer/7443425', APPS = 'https://support.google.com/android/answer/9079646', GBOARD = 'https://support.google.com/gboard/answer/2842292', PIXEL = 'https://support.google.com/pixelphone/answer/';
const GALAXY = 'https://www.samsung.com/us/support/answer/', SCHOOL = `${GALAXY}ANS10004601`;

export const CUTS = {
  home: { iphone: { a: 'app', b: 'home', do: slide(low, [138, 330]), how: 'shrink', live: true, from: GESTURES }, google: { a: 'app', b: 'home', do: slide(low, [138, 330]), how: 'shrink', live: true, from: NAV }, samsung: { a: 'app', b: 'home', do: slide(low, [138, 330]), how: 'shrink', live: true, from: `${GALAXY}ANS10002427` } },
  apps: { iphone: { a: 'app', b: 'shelf', do: slide(low, [138, 330], { stay: 600 }), how: 'stack', live: true, from: GESTURES }, google: { a: 'app', b: 'shelf', do: slide(low, [138, 330], { stay: 600 }), how: 'stack', live: true, from: APPS }, samsung: { a: 'app', b: 'shelf', do: slide(low, [138, 330], { stay: 600 }), how: 'stack', live: true, from: `${GALAXY}ANS10002427` } },
  switch: { iphone: { a: 'app', b: 'other', do: slide([60, 584], [230, 584]), how: 'right', live: true, from: guide('iph1a1f981ad') }, google: { a: 'app', b: 'other', do: slide([60, 584], [230, 584]), how: 'right', live: true, from: NAV } },
  close: { iphone: { a: '', b: 'cards', do: slide([172, 330], [172, 70]), fx: 'toss', from: guide('iph83bfec492') }, google: { a: '', b: 'cards', do: slide([172, 330], [172, 70]), fx: 'toss', from: APPS }, samsung: { a: '', b: 'cards', do: slide([172, 330], [172, 70]), fx: 'toss', from: APPS } },
  controls: { iphone: { a: 'app', b: 'panel', over: true, do: slide([246, 14], [246, 280]), how: 'drop', live: true, from: GESTURES }, google: { a: 'app', b: 'panel', over: true, do: slide([138, 14], [138, 280], { times: 2, ms: 480 }), how: 'drop', wait: -480, ms: 480, from: 'https://support.google.com/android/answer/9079644' }, samsung: { a: 'app', b: 'panel', over: true, do: slide([246, 14], [246, 280]), how: 'drop', live: true, from: `${GALAXY}ANS10002874` } },
  news: { iphone: { a: 'app', b: 'news', over: true, do: slide([36, 14], [36, 280]), how: 'drop', live: true, from: guide('iph6534c01bc') }, google: { a: 'app', b: 'news', over: true, do: slide([138, 14], [138, 280]), how: 'drop', live: true, from: NAV }, samsung: { a: 'app', b: 'news', over: true, do: slide([36, 14], [36, 280]), how: 'drop', live: true, from: `${GALAXY}ANS10002874` } },
  look: { iphone: { a: 'home', b: 'look', over: true, do: slide([138, 210], [138, 380]), how: 'fade', live: true, from: guide('iph3c511548') }, google: { a: 'home', b: 'drawer', over: true, do: slide([138, 520], [138, 200]), how: 'rise', live: true, from: `${PIXEL}14852392` }, samsung: { a: 'home', b: 'drawer', over: true, do: slide([138, 520], [138, 200]), how: 'rise', live: true, from: `${GALAXY}ANS10001353` } },
  top: { iphone: { a: 'long', do: tap([150, 16], { times: 2 }), fx: 'climb', rest: 2000, from: guide('iph1fbef4daa') } },
  fresh: { iphone: { a: 'long', do: slide([138, 130], [138, 330], { stay: 120 }), fx: 'fresh', rest: 2100, from: guide('iph1fbef4daa') } },
  menu: { iphone: { a: 'home', do: tap([138, 124], { hold: 750 }), fx: 'wall', from: guide('iphcc8f419db') }, google: { a: 'home', do: tap([138, 124], { hold: 750 }), fx: 'wall', from: APPS }, samsung: { a: 'home', do: tap([138, 124], { hold: 750 }), fx: 'wall', from: APPS } },
  reach: { iphone: { a: 'app', b: 'plain', do: slide([138, 566], [138, 594], { ms: 420 }), fx: 'lower', from: guide('iph145eba8e9') }, google: { a: 'app', b: 'plain', do: slide([138, 566], [138, 594], { ms: 420 }), fx: 'lower', from: 'https://support.google.com/accessibility/android/answer/12652418' }, samsung: { a: 'app', b: 'plain', do: slide([138, 566], [138, 594], { ms: 420 }), fx: 'small', from: `${GALAXY}ANS10001927` } },

  shot: { iphone: { a: 'app', do: press(['up', 'power']), fx: 'shot', rest: 2100, from: guide('iphc872c0115') }, google: { a: 'app', do: press(['long-', 'power']), fx: 'shot', rest: 2100, from: `${PIXEL}2811098` }, samsung: { a: 'app', do: press(['long-', 'power']), fx: 'shot', rest: 2100, from: `${GALAXY}ANS10002500` } },
  hush: { iphone: { a: 'call', do: press(['power']), fx: 'hush', from: CALLS }, google: { a: 'call', do: press(['long']), fx: 'hush', from: 'https://support.google.com/android/answer/9082609' }, samsung: { a: 'call', do: ['flip'], fx: 'facedown', pose: 1180, from: 'https://www.samsung.com/ca/support/mobile-devices/flip-your-galaxy-phone-to-mute-alarms-and-calls' } },
  refuse: { iphone: { a: 'call', b: 'home', do: press(['power'], { times: 2 }), fx: 'refuse', how: 'shrink', from: CALLS } },
  silent: { iphone: { a: 'home', do: press(['mode'], { hold: 700 }), fx: 'silent', from: guide('iphe89d61d66') }, google: { a: 'home', do: press(['long+', 'power']), fx: 'silent', from: 'https://support.google.com/android/answer/9082609' } },
  siri: { iphone: { a: 'home', b: 'siri', over: true, do: press(['power'], { hold: 700 }), how: 'fade', wait: -350, fx: 'siri', rest: 2300, from: GESTURES }, google: { a: 'home', b: 'siri', over: true, do: press(['power'], { hold: 700 }), how: 'fade', wait: -350, fx: 'siri', rest: 2300, from: NAV }, samsung: { a: 'home', b: 'siri', over: true, do: press(['power'], { hold: 700 }), how: 'fade', wait: -350, fx: 'siri', rest: 2300, from: `${GALAXY}ANS10002033` } },
  pay: { iphone: { a: 'home', b: 'wallet', over: true, do: press(['power'], { times: 2 }), how: 'fade', fx: 'pay', rest: 2000, from: GESTURES } },
  backtap: { iphone: { a: 'app', do: ['back', { times: 2 }], fx: 'shot', rest: 2100, from: guide('iphaa57e7885') }, google: { a: 'app', do: ['back', { times: 2 }], fx: 'shot', rest: 2100, from: NAV } },
  off: { iphone: { a: 'home', b: 'off', over: true, do: press(['up', 'power'], { hold: 1100 }), how: 'fade', wait: -250, fx: 'slideoff', rest: 2300, from: GESTURES }, google: { a: 'home', b: 'menu', over: true, do: press(['long+', 'power'], { hold: 1100 }), how: 'fade', wait: -250, from: `${PIXEL}7374159` }, samsung: { a: 'home', b: 'menu', over: true, do: press(['long-', 'power'], { hold: 1100 }), how: 'fade', wait: -250, from: `${GALAXY}ANS10003231` } },
  stuck: { iphone: { a: 'app', b: 'black', over: true, pose: 1960, do: press(['up', 'down', 'power'], { turn: true, hold: 1500 }), how: 'fade', wait: -300, fx: 'load', rest: 2300, from: guide('iph8903c3ee6') }, google: { a: 'app', b: 'black', over: true, do: press(['power'], { hold: 2600 }), how: 'fade', wait: -300, fx: 'load', rest: 2300, from: `${PIXEL}7374159` }, samsung: { a: 'app', b: 'black', over: true, do: press(['long-', 'power'], { hold: 2600 }), how: 'fade', wait: -300, fx: 'load', rest: 2300, from: `${GALAXY}ANS10001374` } },
  sos: { iphone: { a: 'home', b: 'sos', over: true, do: press(['up', 'power'], { hold: 2600 }), how: 'fade', wait: -2100, fx: 'count', from: guide('iph3c99374c') }, google: { a: 'home', b: 'sos', over: true, do: press(['power'], { times: 5 }), how: 'fade', fx: 'count', rest: 2600, from: 'https://support.google.com/android/answer/9319337' }, samsung: { a: 'home', b: 'sos', over: true, do: press(['power'], { times: 5 }), how: 'fade', fx: 'count', rest: 2600, from: `${GALAXY}ANS10001579` } },

  locktorch: { iphone: { a: 'lock', do: tap([52, 524], { hold: 650 }), fx: 'light', from: 'https://support.apple.com/en-us/105001' } },
  lockcam: { iphone: { a: 'lock', b: 'camera', do: slide([230, 330], [50, 330]), how: 'left', live: true, from: guide('iphcd5c65ccf') }, google: { a: 'dark', b: 'camera', over: true, do: press(['power'], { times: 2 }), how: 'fade', from: NAV }, samsung: { a: 'dark', b: 'camera', over: true, do: press(['power'], { times: 2 }), how: 'fade', from: `${GALAXY}ANS10002033` } },
  volsnap: { iphone: { a: 'camera', do: press(['up']), fx: 'snap', from: CAMERA }, google: { a: 'camera', do: press(['long']), fx: 'snap', from: 'https://support.google.com/pixelcamera/answer/6164997' }, samsung: { a: 'camera', do: press(['long']), fx: 'snap', from: SCHOOL } },
  film: { iphone: { a: 'camera', do: tap([138, 507], { hold: 2600 }), fx: 'film', rest: 700, pose: 2400, from: guide('iph61f49e4bb') }, google: { a: 'camera', do: tap([138, 507], { hold: 2600 }), fx: 'film', rest: 700, pose: 2400, from: 'https://support.google.com/pixelcamera/answer/6164997' }, samsung: { a: 'camera', do: tap([138, 507], { hold: 2600 }), fx: 'film', rest: 700, pose: 2400, from: 'https://www.samsungphotographyacademy.com/blog/samsung-burst-mode-guide' } },
  burst: { iphone: { a: 'camera', do: slide([138, 507], [58, 507], { ms: 420, stay: 1400 }), fx: 'burst', rest: 1200, from: guide('ipha42c55cd0') }, samsung: { a: 'camera', do: slide([138, 507], [138, 572], { ms: 420, stay: 1400 }), fx: 'burst', rest: 1200, from: SCHOOL } },
  near: { iphone: { a: 'camera', do: pinch([138, 280]), fx: 'near', from: guide('iph75e97af9b') }, google: { a: 'camera', do: pinch([138, 280]), fx: 'near', from: 'https://support.google.com/pixelcamera/answer/6164997' }, samsung: { a: 'camera', do: pinch([138, 280]), fx: 'near', from: SCHOOL } },

  caret: { iphone: { a: 'write', do: slide([170, 538], [96, 500], { rest: 500, stay: 300 }), fx: 'caret', from: EDITING }, google: { a: 'write', do: slide([190, 538], [96, 538], { stay: 300 }), fx: 'caret', from: GBOARD } },
  stop: { iphone: { a: 'write', do: tap([138, 538], { times: 2 }), fx: 'stop', from: TYPING }, samsung: { a: 'write', do: tap([138, 538], { times: 2 }), fx: 'stop', from: `${GALAXY}ANS10013525` } },
  caps: { iphone: { a: 'write', do: tap([24, 492], { times: 2 }), fx: 'caps', from: TYPING }, google: { a: 'write', do: tap([24, 492], { times: 2 }), fx: 'caps', from: GBOARD }, samsung: { a: 'write', do: tap([24, 492], { times: 2 }), fx: 'caps', from: 'https://www.samsung.com/uk/support/mobile-devices/how-do-i-use-the-keyboard-on-my-phone' } },
  letters: { iphone: { a: 'write', do: slide([66, 402], [88, 344], { rest: 700, ms: 420, stay: 200 }), fx: 'letters', from: TYPING }, google: { a: 'write', do: slide([66, 402], [88, 344], { rest: 700, ms: 420, stay: 200 }), fx: 'letters', from: GBOARD } },
  word: { iphone: { a: 'write', do: tap([128, 100], { times: 2 }), fx: 'word', from: EDITING } },
  words: { iphone: { a: 'write', do: tap([128, 134], { times: 3 }), fx: 'words', from: EDITING } },
  copy: { iphone: { a: 'write', do: pinch([138, 210], { wide: false, fingers: 3 }), fx: 'copy', from: EDITING } },
  paste: { iphone: { a: 'write', do: pinch([138, 210], { fingers: 3 }), fx: 'paste', from: EDITING } },
  undo: { iphone: { a: 'write', do: slide([206, 280], [76, 280], { fingers: 3 }), sided: true, fx: 'undo', from: EDITING }, samsung: { a: 'write', do: slide([206, 450], [76, 450], { fingers: 2 }), fx: 'undo', from: 'https://www.samsung.com/ae/support/mobile-devices/how-to-find-the-useful-features-of-the-samsung-keyboard-on-your-galaxy-phone' } },
  aloud: { iphone: { a: 'app', do: slide([138, 20], [138, 230], { fingers: 2 }), fx: 'aloud', turnon: 'readme', rest: 2600, from: guide('iph96b214f0') }, google: { a: 'app', do: slide([138, 584], [138, 380], { fingers: 2 }), fx: 'aloud', turnon: 'readme', rest: 2600, from: 'https://support.google.com/accessibility/android/answer/7349565' } },
  back: { google: { a: 'other', b: 'app', do: slide([8, 330], [150, 330]), how: 'peel', live: true, from: NAV }, samsung: { a: 'other', b: 'app', do: slide([8, 330], [150, 330]), how: 'peel', live: true, from: `${GALAXY}ANS10002427` } },
  palm: { samsung: { a: 'app', do: slide([300, 330], [10, 330], { fingers: 'palm', ms: 800 }), fx: 'shot', rest: 2100, from: `${GALAXY}ANS10002500` } },
  wake: { samsung: { a: 'dark', b: 'lock', over: true, do: tap([138, 300], { times: 2 }), how: 'fade', from: `${GALAXY}ANS10003415` } },
  shake: { iphone: { a: 'write', do: ['shake'], fx: 'undo', from: EDITING } },
  zoom: { iphone: { a: 'app', do: tap([138, 200], { times: 2, fingers: 3 }), fx: 'bigger', turnon: 'magnify', from: guide('iph3e2e367e') }, samsung: { a: 'app', do: tap([138, 200], { times: 3 }), fx: 'bigger', turnon: 'magnify', from: 'https://support.google.com/accessibility/android/answer/6006949' } },
};
// The words of one on one phone: its own, or the ones all Androids share, or everybody's.
export const wordsFor = (id, kind) => [kind, ...(kind === 'iphone' ? [] : ['android']), 'all'].map((k) => `cut.${id}.${k}`);
export const cutsFor = (kind, shelf) => SHELVES[shelf].filter((id) => CUTS[id][kind]);
// Shortcuts the settings can turn off, by the name of the setting. The name is said only where it is known in that language.
export const SWITCH = { reach: { iphone: 'Reachability', google: 'One-handed mode', samsung: 'One-handed mode' }, backtap: { iphone: 'Back Tap', google: 'Quick Tap' }, palm: { samsung: 'Palm swipe to capture' }, hush: { samsung: 'Mute with gestures' }, stop: { samsung: '' } };
// An answer that a shortcut does faster.
export const QUICK = { screenshot: ['shot', 'palm'], torch: ['locktorch'], frozen: ['stuck'], slow: ['stuck'], ring: ['silent'], quiet: ['silent'], readme: ['aloud'], emergencycall: ['sos'], magnify: ['zoom'], bigger: ['zoom'], badapp: ['close', 'apps'], talk: ['siri'] };

// Finds shortcuts by the words of their own names, in any language. Words found all over the list, such as "screen", count for nothing.
const split = (s) => (globalThis.Intl?.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: 'word' }).segment(s)].filter((x) => x.isWordLike).map((x) => x.segment) : s.split(/[\s.,?!:;()]+/)).filter(Boolean);
const alike = (a, b) => { if (a === b) return true; let n = 0; while (n < a.length && a[n] === b[n]) n++; return n >= 4 && n >= 0.7 * Math.max(a.length, b.length); };
export function named(text, list, most = 3) { // list: [id, name] pairs, already in small letters
  const asked = [...new Set(split(text))], names = list.map(([id, name]) => [id, split(name)]);
  const seen = asked.map((w) => names.filter(([, n]) => n.some((x) => alike(w, x))).length), rare = (i) => (seen[i] && seen[i] <= 3 && !/^[a-z]{1,2}$/.test(asked[i]) ? 1 / seen[i] : 0);
  if (asked.length > 7) return [];
  return names.map(([id, n]) => [id, asked.reduce((sum, w, i) => sum + (n.some((x) => alike(w, x)) ? rare(i) : 0), 0), n.filter((x) => !/^[a-z]{1,2}$/.test(x) && asked.some((w) => alike(w, x))).length / n.length])
    .filter(([, sum, part]) => sum >= 0.3 && part >= 0.5).sort((a, b) => b[2] - a[2] || b[1] - a[1]).slice(0, most).map(([id]) => id);
}
// The words of a title that none of these names has.
export const apart = (title, names) => { const all = names.flatMap(split); return split(title).filter((w) => w.length > 1 && !all.some((x) => alike(w, x))); };
