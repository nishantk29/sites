// The microphone button. The phone's own listening comes first, as it needs nothing. Only where it does not work is a pack offered,
// with its size, and only where the visitor asks is it fetched (owner, 2026-12-30).
import { megabytes, packOf } from './voice-packs.js';
import { bring, canHear, hear, ready, words } from './voice.js';

// The languages an iPhone can listen in: "Dictation" on apple.com/ios/feature-availability, read 2026-12-30. Android says so itself.
const APPLE = 'ar ca hr cs da nl en fi fr de el he hi hu id it ja ko ms zh-Hans zh-Hant no pl pt ro ru sk es sv th tr uk vi'.split(' ');
export const phoneCan = (lang, { apple, own }) => own && (!apple || APPLE.includes(lang));
// What to do when the phone's own listening ends without words. "none": ask again. "mic": it is not allowed. "pack": it does not work here.
export const next = (error, silent) => (error === 'aborted' ? '' : error === 'not-allowed' || error === 'audio-capture' ? 'mic' : error === 'no-speech' || (!error && silent < 2) ? 'none' : 'pack');
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

let silent = 0, busy;
export const quiet = () => { const b = busy; busy = undefined; b?.stop(); };
export function speaking({ mic, q, lang, voice, t, say: write, done }) {
  const Own = window.SpeechRecognition || window.webkitSpeechRecognition;
  const on = (yes) => mic.classList.toggle('on', yes);
  const say = (text) => { mic.closest('.top')?.querySelector('.offer')?.remove(); return write(text); };
  let kept = false; ready(lang).then((yes) => { kept = yes; }).catch(() => {}); // known before the tap: an iPhone starts the microphone only in the tap itself

  function offer() {
    if (!packOf(lang)) { say(t('spoken.nopack')); q.focus(); return; }
    if (!canHear()) { say(t('search.novoice')); q.focus(); return; }
    const p = say(t('spoken.offer', { n: megabytes(lang) }).replace(/(\d) /, '$1\u00a0')), row = document.createElement('div'), get = document.createElement('button'), bar = document.createElement('progress'), far = document.createElement('span');
    row.className = 'offer'; get.type = 'button'; get.className = 'big'; get.textContent = t('spoken.get'); bar.ariaLabel = t('spoken.get'); far.className = 'quiet'; row.append(get); p.after(row); row.scrollIntoView({ block: 'nearest' });
    const show = (x) => { bar.value = x; far.textContent = `${Math.floor(x * 100)}%`; };
    get.addEventListener('click', async () => {
      show(0); row.replaceChildren(bar, far);
      try { await bring(lang, show); kept = true; if (row.isConnected) { row.remove(); p.textContent = t('spoken.ready'); } } catch { p.textContent = t('spoken.stopped'); row.replaceChildren(get); }
    });
  }

  async function here() {
    const mine = { stop() { this.off = true; } }; busy = mine; on(true); say(t('search.listening'));
    try {
      const h = await hear(); if (mine.off) { h.stop(); return; } mine.stop = () => h.stop();
      const sound = await h.sound; on(false); if (!mic.isConnected) return; say(t('spoken.think'));
      const text = await words(lang, sound); if (!mic.isConnected) return; if (/\p{L}/u.test(text)) done(text.replace(/[.…。।۔]+$/u, '')); else say(t('spoken.none'));
    } catch (e) { say(t(e.name === 'NotAllowedError' || e.name === 'NotFoundError' ? 'spoken.mic' : 'search.novoice')); } finally { on(false); if (busy === mine) busy = undefined; }
  }

  function own() {
    const r = new Own(); let error, text = ''; busy = r; r.lang = voice; r.interimResults = true; on(true); say(t('search.listening'));
    r.onresult = (e) => { text = q.value = [...e.results].map((x) => x[0].transcript).join(' '); if (e.results[e.results.length - 1].isFinal) { silent = 0; error = 'done'; done(text); } };
    r.onerror = (e) => { error = e.error; };
    r.onend = () => { on(false); if (busy === r) busy = undefined; if (error === 'done' || !mic.isConnected) return; if (text) { done(text); return; } const n = next(error, ++silent); if (n === 'pack') offer(); else if (n) say(t(`spoken.${n}`)); };
    try { r.start(); } catch { on(false); busy = undefined; offer(); }
  }

  return () => {
    if (busy) { quiet(); return; }
    if (kept) here(); else if (phoneCan(lang, { apple: isApple(), own: !!Own })) own(); else offer();
  };
}
