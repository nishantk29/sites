'use strict';
document.documentElement.classList.add('has-js');
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const eraOf = (year) => (year < 2004 ? 0 : year < 2010 ? 1 : 2);

// The dial reads each year's line from the list below it, so the words live in one place.
let dialled = 2000;
function showYear(year) {
  dialled = Math.min(2019, Math.max(2000, year));
  const text = $(`#y${dialled} p`).cloneNode(true);
  text.querySelectorAll('.src, .open').forEach((el) => el.remove());
  $('#dial').value = dialled;
  $('#dial-year').textContent = dialled;
  $('#dial-text').textContent = text.textContent.trim();
  document.body.dataset.era = eraOf(dialled);
}
$('#dial').addEventListener('input', (e) => showYear(Number(e.target.value)));
$$('.step').forEach((b) => b.addEventListener('click', () => showYear(dialled + Number(b.dataset.step))));

function route() {
  const year = location.hash === '#2004';
  document.body.dataset.view = year ? 'year' : 'home';
  document.body.dataset.era = year ? 1 : eraOf(dialled);
  stopTune();
  $('#menu').close();
  scrollTo(0, 0);
}
addEventListener('hashchange', route);

$('#menu-button').addEventListener('click', () => $('#menu').showModal());
$('#menu-close').addEventListener('click', () => $('#menu').close());
$('#menu').addEventListener('click', (e) => { if (e.target === $('#menu') || e.target.closest('a')) $('#menu').close(); });
$$('input[name="theme"]').forEach((input) => input.addEventListener('change', () => {
  if (input.value) document.documentElement.dataset.theme = input.value;
  else delete document.documentElement.dataset.theme;
}));

$$('[data-filter]').forEach((button) => button.addEventListener('click', () => {
  const kind = button.dataset.filter;
  $$('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', b === button));
  $$('.month article').forEach((a) => { a.hidden = kind !== 'all' && a.dataset.kind !== kind; });
  $$('.month').forEach((m) => { m.hidden = !m.querySelector('article:not([hidden])'); });
}));

// Ringtones: three short tunes written for this page, played as plain square waves.
const TUNES = [
  ['Night Bus', 150, [69, 72, 76, 0, 74, 72, 69, 0, 67, 69, 72, 76, 74, 0, 69]],
  ['Sherbet', 120, [76, 79, 83, 79, 76, 0, 77, 81, 84, 81, 77, 0, 88]],
  ['Double Maths', 190, [60, 0, 60, 63, 0, 67, 65, 63, 62, 0, 55, 60]],
];
let audio = null;
let notes = [];
function stopTune() {
  notes.forEach((o) => o.stop());
  notes = [];
}
function playTune([, ms, tune]) {
  stopTune();
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return false;
  audio = audio || new Ctx();
  audio.resume();
  tune.forEach((note, i) => {
    if (!note) return;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const start = audio.currentTime + (i * ms) / 1000;
    osc.type = 'square';
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
    gain.gain.value = 0.06;
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + (ms / 1000) * 0.9);
    notes.push(osc);
  });
  return true;
}

// The phone. Press a key again within a second to move to its next letter.
const LETTERS = { 1: '.,?!1', 2: 'abc2', 3: 'def3', 4: 'ghi4', 5: 'jkl5', 6: 'mno6', 7: 'pqrs7', 8: 'tuv8', 9: 'wxyz9', 0: ' 0', '*': '*' };
const phone = { screen: 'menu', text: '', presses: 0, last: null, turn: 0, timer: 0, upper: false, pick: 0, playing: -1 };
const lcd = $('#lcd');
const el = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children); return node; };
const item = (label, pressed, run) => { const b = el('button', { type: 'button', className: 'item', onclick: run }, label); b.setAttribute('aria-pressed', pressed); return b; };
const softKeys = (left, right) => { $('#soft-left').textContent = left; $('#soft-right').textContent = right; };

function go(screen) {
  stopTune();
  clearTimeout(phone.timer);
  Object.assign(phone, { screen, last: null, playing: -1, pick: 0 });
  if (screen === 'text') Object.assign(phone, { text: '', presses: 0 });
  draw();
}
function draw() {
  lcd.classList.toggle('unbeaten', phone.screen === 'unbeaten');
  if (phone.screen === 'menu') {
    softKeys('Select', 'Close');
    lcd.replaceChildren(el('h2', {}, 'Menu'),
      item('1  Write a text', phone.pick === 0, () => go('text')),
      item('2  Ringtones', phone.pick === 1, () => go('tones')),
      el('p', { className: 'meta' }, 'Tap a line, or press its number.'));
  } else if (phone.screen === 'text') {
    softKeys('Send', phone.text ? 'Clear' : 'Back');
    lcd.replaceChildren(el('h2', {}, 'New message'), el('p', { className: 'typed' }, phone.text),
      el('p', { className: 'meta' }, phone.text ? `${160 - phone.text.length} characters left, ${phone.presses} key ${phone.presses === 1 ? 'press' : 'presses'}` : 'Try “c u l8r”. For c, press 2 three times. 0 is a space.'));
  } else if (phone.screen === 'tones') {
    softKeys('Stop', 'Back');
    lcd.replaceChildren(el('h2', {}, 'Ringtones'), ...TUNES.map((t, i) => item(`${i + 1}  ${t[0]}`, phone.playing === i, () => play(i))),
      el('p', { className: 'meta' }, 'Three new tunes. Turn your sound on.'));
  } else if (phone.screen === 'sent') {
    softKeys('New', 'Back');
    lcd.replaceChildren(el('h2', {}, 'Message sent'),
      el('p', {}, `${phone.presses} key presses for ${phone.text.length} characters. Now imagine paying for each message.`),
      el('p', { className: 'meta' }, 'Britain sent 26 billion texts in 2004.'));
  } else {
    softKeys('Menu', 'Back');
    lcd.replaceChildren(el('h2', {}, 'Unbeaten'), el('p', {}, 'Played 38'), el('p', {}, 'Won 26'), el('p', {}, 'Drawn 12'), el('p', {}, 'Lost 0'), el('p', { className: 'meta' }, 'Still the only 38-game season like it.'));
  }
}
function play(i) {
  phone.playing = playTune(TUNES[i]) ? i : -1;
  draw();
}
function press(key) {
  if (phone.screen === 'menu') { if (key === '1') go('text'); if (key === '2') go('tones'); return; }
  if (phone.screen === 'tones') { if (TUNES[key - 1]) play(key - 1); return; }
  if (phone.screen !== 'text') return;
  if (key === '#') { phone.upper = !phone.upper; return; }
  const set = LETTERS[key];
  const again = phone.last === key && set.length > 1;
  if (!again && phone.text.length >= 160) return;
  phone.turn = again ? (phone.turn + 1) % set.length : 0;
  const letter = phone.upper ? set[phone.turn].toUpperCase() : set[phone.turn];
  phone.text = (again ? phone.text.slice(0, -1) : phone.text) + letter;
  phone.presses += 1;
  phone.last = key;
  clearTimeout(phone.timer);
  phone.timer = setTimeout(() => { phone.last = null; }, 1000);
  draw();
}
$('#flip').addEventListener('click', () => { $('.phone').dataset.open = 'true'; go('menu'); $('.phone').scrollIntoView({ block: 'start' }); });
$$('[data-key]').forEach((b) => b.addEventListener('click', () => press(b.dataset.key)));
$('#soft-left').addEventListener('click', () => {
  if (phone.screen === 'menu') go(phone.pick ? 'tones' : 'text');
  else if (phone.screen === 'text') {
    if (/arsenal|invincible/i.test(phone.text)) go('unbeaten');
    else if (phone.text) { phone.screen = 'sent'; draw(); }
  } else if (phone.screen === 'sent') go('text');
  else if (phone.screen === 'tones') { stopTune(); phone.playing = -1; draw(); }
  else go('menu');
});
$('#soft-right').addEventListener('click', () => {
  if (phone.screen === 'text' && phone.text) { phone.text = phone.text.slice(0, -1); phone.last = null; draw(); }
  else if (phone.screen !== 'menu') go('menu');
  else { $('.phone').dataset.open = 'false'; $('#flip').focus(); }
});
showYear(2000);
route();
