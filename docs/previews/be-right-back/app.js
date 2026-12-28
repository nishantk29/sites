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
  if (document.body.dataset.era !== String(eraOf(dialled))) {
    const device = $('.device');
    device.classList.remove('swap');
    void device.offsetWidth;
    device.classList.add('swap');
  }
  document.body.dataset.era = eraOf(dialled);
}
$('#dial').addEventListener('input', (e) => showYear(Number(e.target.value)));
$$('.step').forEach((b) => b.addEventListener('click', () => showYear(dialled + Number(b.dataset.step))));

function route() {
  // a link to a scene stays on the year page and just scrolls there
  if (location.hash.startsWith('#s-')) return;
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
let muted = false;
// Browsers only allow sound after a tap, so the context is made the first time one is wanted.
function sound() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (muted || !Ctx) return null;
  audio = audio || new Ctx();
  audio.resume();
  return audio;
}
function beep(freq, at = 0, length = 0.08, type = 'square', level = 0.05) {
  const ctx = sound();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const start = ctx.currentTime + at;
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = level;
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length);
  notes.push(osc);
}
function stopTune() {
  notes.forEach((o) => o.stop());
  notes = [];
}
function playTune([, ms, tune]) {
  stopTune();
  if (!sound()) return false;
  tune.forEach((note, i) => { if (note) beep(440 * 2 ** ((note - 69) / 12), (i * ms) / 1000, (ms / 1000) * 0.9); });
  return true;
}

// The phone. Press a key again within a second to move to its next letter.
const LETTERS = { 1: '.,?!1', 2: 'abc2', 3: 'def3', 4: 'ghi4', 5: 'jkl5', 6: 'mno6', 7: 'pqrs7', 8: 'tuv8', 9: 'wxyz9', 0: ' 0', '*': '*' };
const phone = { rings: 0, ringing: 0, screen: 'menu', text: '', presses: 0, last: null, turn: 0, timer: 0, upper: false, pick: 0, playing: -1 };
const lcd = $('#lcd');
const el = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children); return node; };
const item = (label, pressed, run) => { const b = el('button', { type: 'button', className: 'item', onclick: run }, label); b.setAttribute('aria-pressed', pressed); return b; };
const softKeys = (left, right) => { $('#soft-left').style.visibility = left ? '' : 'hidden'; $('#soft-left').textContent = left; $('#soft-right').textContent = right; };

function go(screen) {
  stopTune();
  clearTimeout(phone.timer);
  clearInterval(phone.ringing);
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
      item('3  Missed call to Mum', phone.pick === 2, () => dial()));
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
      el('p', {}, `${phone.presses} key presses for ${phone.text.length} ${phone.text.length === 1 ? 'character' : 'characters'}. Now imagine paying for each message.`),
      el('p', { className: 'meta' }, 'Britain sent 26 billion texts in 2004.'));
  } else if (phone.screen === 'call') {
    softKeys('', 'Hang up');
    lcd.replaceChildren(el('h2', {}, 'Calling Mum'), el('p', { className: 'rings' }, phone.rings === 1 ? '1 ring' : `${phone.rings} rings`),
      el('p', { className: 'meta' }, 'Hang up after one or two. At four she answers, and you pay.'));
  } else if (phone.screen === 'called') {
    softKeys('Again', 'Back');
    const answered = phone.rings >= 4;
    const title = answered ? '“Hello? HELLO?”' : phone.rings ? 'Missed call sent' : 'Too quick';
    const text = answered ? 'She answered. That’s coming out of your credit.' : phone.rings ? 'Mum sees your name and knows: you’re ready to be picked up. Cost: nothing.' : 'It never rang at her end. Let it ring once.';
    lcd.replaceChildren(el('h2', {}, title), el('p', {}, text));
  } else if (phone.screen === 'inbox') {
    softKeys('Reply', 'Back');
    lcd.replaceChildren(el('h2', {}, '1 new message'), el('p', { className: 'typed' }, 'k'), el('p', { className: 'meta' }, 'From Sam. All that typing, and you get “k”.'));
  } else {
    softKeys('Menu', 'Back');
    lcd.replaceChildren(el('h2', {}, 'Unbeaten'), el('p', {}, 'Played 38'), el('p', {}, 'Won 26'), el('p', {}, 'Drawn 12'), el('p', {}, 'Lost 0'), el('p', { className: 'meta' }, 'Still the only 38-game season like it.'));
  }
}
function dial() {
  go('call');
  phone.rings = 0;
  draw();
  phone.ringing = setInterval(() => {
    phone.rings += 1;
    beep(420, 0, 0.35, 'sine', 0.08);
    beep(460, 0, 0.35, 'sine', 0.08);
    if (phone.rings >= 4) hangUp(); else draw();
  }, 1200);
}
function hangUp() {
  clearInterval(phone.ringing);
  phone.screen = 'called';
  draw();
}
function send() {
  phone.screen = 'sent';
  draw();
  const box = $('.phone');
  box.append(el('i', { className: 'envelope' }));
  beep(880); beep(1175, 0.12); beep(1568, 0.24);
  setTimeout(() => box.querySelector('.envelope')?.remove(), 900);
  // the reply lands a few seconds later, as long as you are still looking at the phone
  phone.timer = setTimeout(() => {
    if (phone.screen !== 'sent') return;
    phone.screen = 'inbox';
    draw();
    box.classList.add('buzz');
    navigator.vibrate?.(200);
    [0, 0.15, 0.45, 0.6].forEach((t) => beep(1320, t));
    setTimeout(() => box.classList.remove('buzz'), 800);
  }, 3500);
}
function play(i) {
  phone.playing = playTune(TUNES[i]) ? i : -1;
  draw();
}
const TONE = { 1: 697, 2: 697, 3: 697, 4: 770, 5: 770, 6: 770, 7: 852, 8: 852, 9: 852, '*': 941, 0: 941, '#': 941 };
function press(key) {
  beep(TONE[key], 0, 0.06, 'sine');
  if (phone.screen === 'menu') { if (key === '1') go('text'); if (key === '2') go('tones'); if (key === '3') dial(); return; }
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
  else if (phone.screen === 'call') return;
  else if (phone.screen === 'called') dial();
  else if (phone.screen === 'inbox') go('text');
  else if (phone.screen === 'text') {
    if (/arsenal|invincible/i.test(phone.text)) go('unbeaten');
    else if (phone.text) send();
  } else if (phone.screen === 'sent') go('text');
  else if (phone.screen === 'tones') { stopTune(); phone.playing = -1; draw(); }
  else go('menu');
});
$('#soft-right').addEventListener('click', () => {
  if (phone.screen === 'text' && phone.text) { phone.text = phone.text.slice(0, -1); phone.last = null; draw(); }
  else if (phone.screen === 'call') hangUp();
  else if (phone.screen !== 'menu') go('menu');
  else { $('.phone').dataset.open = 'false'; $('#flip').focus(); }
});
showYear(2000);
route();
