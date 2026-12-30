// The backup listening, asked for only when the phone's own does not work. It gets ready by itself, with a line, a bar and a way to stop.
import { megabytes } from './voice-packs.js';
import { bring, canHear, hear, sleep, words } from './voice.js';
export { kept } from './voice.js';
const make = (tag, more) => Object.assign(document.createElement(tag), more);

export async function backup({ mic, lang, t, say, on, done, type, hold, drop, ready, keep }) {
  if (!canHear(lang)) { type(); return; }
  const mine = { stop() { this.off = true; } }; hold(mine);
  const fail = (e, words) => { if (mine.off || !mic.isConnected) return; if (e.message === 'slow') { keep('slow'); type(); } else say(t(words)); };
  try {
    if (!ready) {
      mine.wait = true; mine.stop = () => { mine.off = true; sleep(); };
      const row = make('div', { className: 'getting' }), bar = make('progress', { max: 100, value: 0 }), stop = make('button', { type: 'button', className: 'big plain', textContent: t('spoken.stop') });
      const line = t('spoken.prep', { n: megabytes(lang) }).replace(/(\d) /, '$1\u00a0'); bar.ariaLabel = line; row.append(bar, stop);
      stop.addEventListener('click', () => { mine.stop(); drop(mine); say(''); mic.focus({ preventScroll: true }); }); say(line, row);
      try { await bring(lang, (part) => { bar.value = part; if (!mic.isConnected) mine.stop(); }); } catch (e) { fail(e, 'spoken.stopped'); return; }
      if (mine.off || !mic.isConnected) return; keep('ready'); say(t('spoken.ready')); return;
    }
    on(true); say(t('search.listening'));
    let h; try { h = await hear(); } catch (e) { fail(e, 'spoken.mic'); return; }
    if (mine.off) { h.stop(); return; } mine.stop = () => h.stop();
    const sound = await h.sound; on(false); if (!mic.isConnected) return; mine.wait = true; say(t('spoken.think'));
    let text; try { text = await words(lang, sound); } catch (e) { fail(e, 'spoken.stopped'); return; }
    if (!mic.isConnected) return; if (/\p{L}/u.test(text)) done(text.replace(/[.…。।۔]+$/u, '')); else say(t('spoken.none'));
  } finally { on(false); drop(mine); }
}
