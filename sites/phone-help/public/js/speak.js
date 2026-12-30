// The microphone button: one tap, and nothing to answer (owner, 2026-12-30: "this site is for people who dont know tech"). The phone's
// own listening comes first. Where it does not work, the backup gets ready by itself (backup.js), and none of it is fetched before that.
// The languages an iPhone can listen in: "Dictation" on apple.com/ios/feature-availability, read 2026-12-30. Android says so itself.
const APPLE = 'ar ca hr cs da nl en fi fr de el he hi hu id it ja ko ms zh-Hans zh-Hant no pl pt ro ru sk es sv th tr uk vi'.split(' ');
export const phoneCan = (lang, { apple, own }) => own && (!apple || APPLE.includes(lang));
// What to do when the phone's own listening ends without words. "none": ask again. "mic": it is not allowed. "backup": it does not work here.
export const next = (error, silent) => (error === 'aborted' ? '' : error === 'not-allowed' || error === 'audio-capture' ? 'mic' : error === 'no-speech' || (!error && silent < 2) ? 'none' : 'backup');
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const get = () => { try { return JSON.parse(localStorage.getItem('voice')) || {}; } catch { return {}; } };
const note = (lang, how) => { try { localStorage.setItem('voice', JSON.stringify({ ...get(), [lang]: how })); } catch { /* private window */ } };

let silent = 0, busy;
export const quiet = () => { const b = busy; busy = undefined; b?.stop(); };
// panel: where the words go. It lies over the page below, so that nothing moves when it opens.
export function speaking({ mic, q, lang, voice, t, panel, done: found }) {
  const Own = window.SpeechRecognition || window.webkitSpeechRecognition;
  const on = (yes) => mic.classList.toggle('on', yes);
  const say = (text, ...more) => { panel.replaceChildren(...(text ? [Object.assign(document.createElement('p'), { textContent: text }), ...more] : [])); };
  const done = (text) => { say(''); found(text); };
  const hold = (b) => { busy = b; }, drop = (b) => { if (busy === b) busy = undefined; };
  let ready = get()[lang] === 'ready'; const load = () => import('./backup.js');
  if (ready) load().then((m) => m.kept(lang)).then((yes) => { ready = yes; }).catch(() => {}); // this person has used it before: it answers at once
  const type = () => { say(t('spoken.type')); q.focus({ preventScroll: true }); };
  const backup = () => { if (get()[lang] === 'slow') { type(); return; } load().then((m) => m.backup({ mic, lang, t, say, on, done, type, hold, drop, ready, keep: (how) => { ready = how === 'ready'; note(lang, how); } })).catch(type); };

  function own() {
    const r = new Own(); let error, text = ''; busy = r; r.lang = voice; r.interimResults = true; on(true); say(t('search.listening'));
    r.onresult = (e) => { text = q.value = [...e.results].map((x) => x[0].transcript).join(' '); if (e.results[e.results.length - 1].isFinal) { silent = 0; error = 'done'; done(text); } };
    r.onerror = (e) => { error = e.error; };
    r.onend = () => { on(false); drop(r); if (error === 'done' || !mic.isConnected) return; if (text) { done(text); return; } const n = next(error, ++silent); if (n === 'backup') backup(); else say(n && t(`spoken.${n}`)); };
    try { r.start(); } catch { on(false); drop(r); backup(); }
  }

  q.addEventListener('input', () => { if (!busy) say(''); });
  document.addEventListener('pointerdown', (e) => { if (!busy && !panel.contains(e.target) && !mic.contains(e.target)) say(''); });
  mic.addEventListener('click', () => { if (busy) { if (!busy.wait) quiet(); } else if (!ready && phoneCan(lang, { apple: isApple(), own: !!Own })) own(); else backup(); });
}
