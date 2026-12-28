'use strict';
// The afternoon: five things to do. Everything that makes a noise waits for a tap.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

$('#start').addEventListener('click', (e) => { e.preventDefault(); $('#s-ears').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); });
$('#sound').addEventListener('click', () => {
  muted = !muted;
  if (muted) stopTune();
  $('#sound').textContent = muted ? 'Sound off' : 'Sound on';
  $('#sound').setAttribute('aria-pressed', !muted);
});

// Earphones: each side is one smooth line with loops in it, and every pull shrinks the loops.
let pulls = 0;
function cord(mess) {
  const side = (x, flip, turns, phase) => {
    const pts = [];
    for (let i = 0; i <= 90; i += 1) {
      const t = i / 90;
      const reach = Math.sin(Math.PI * t) * mess;
      const a = t * Math.PI * 2 * turns + phase;
      pts.push([x + (160 - x) * t * t + reach * flip * (78 * t + 46 * Math.cos(a)), 50 + 154 * t + reach * (44 * Math.sin(a) + 14 * Math.sin(a * 0.37))]);
    }
    return pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`).join('');
  };
  return `${side(70, 1, 3.5, 0.4)}${side(250, -1, 4.5, 2.1)}`;
}
let mess = 1;
function loosen(to) {
  const from = mess;
  const began = performance.now();
  const step = (now) => {
    const t = calm ? 1 : Math.min(1, (now - began) / 420);
    mess = from + (to - from) * (1 - (1 - t) ** 3);
    $('#cord').setAttribute('d', cord(mess));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
$('#cord').setAttribute('d', cord(1));
$('#pull').addEventListener('click', () => {
  if (pulls >= 4) {
    pulls = 0;
    stopTune();
    $('.art-ears').classList.remove('on');
    $('#pull').textContent = 'Pull';
    $('#ears-say').textContent = 'Back in the pocket. Very tangled.';
    loosen(1);
    return;
  }
  pulls += 1;
  loosen([0.66, 0.4, 0.18, 0][pulls - 1]);
  beep(150 + pulls * 60, 0, 0.07, 'triangle', 0.1);
  $('#ears-say').textContent = ['A bit better.', 'One knot left. Or three.', 'Nearly.', 'Done. Left ear, right ear, play.'][pulls - 1];
  if (pulls === 4) {
    $('#pull').textContent = 'Put them away';
    if (playTune(TUNES[1])) $('.art-ears').classList.add('on');
    setTimeout(() => $('.art-ears').classList.remove('on'), 2000);
  }
});

// Dial-up. The screech below is made here: a dial, two tones and a burst of hiss.
function handshake() {
  [697, 852, 770, 941, 697, 770, 852].forEach((f, i) => { beep(f, i * 0.16, 0.1, 'sine'); beep(1336, i * 0.16, 0.1, 'sine'); });
  beep(2100, 1.5, 0.7, 'sine', 0.04);
  for (let i = 0; i < 28; i += 1) beep(600 + ((i * 977) % 2000), 2.4 + i * 0.055, 0.06, i % 2 ? 'sawtooth' : 'square', 0.025);
  beep(1200, 4, 0.8, 'sawtooth', 0.02);
}
let call = 0;
let picked = false;
async function connect() {
  const mine = ++call;
  const say = (text, fill) => { $('#net-status').textContent = text; $('#net-fill').style.width = `${fill}%`; };
  const button = $('#connect');
  button.disabled = true;
  $('#photo').hidden = true;
  $('#net-win').classList.remove('dropped');
  stopTune();
  handshake();
  for (const [text, fill, ms] of [['Dialling…', 15, 1300], ['Screeching hello…', 45, 2400], ['Checking your password…', 75, 1200], ['Connected at 44.0 kbps', 100, 600]]) {
    say(text, fill);
    await wait(ms);
    if (mine !== call) return;
  }
  $('#photo').hidden = false;
  // a 100 KB picture at about 5 KB a second is 20 seconds, shown at that speed
  const rows = 20;
  for (let i = 1; i <= rows; i += 1) {
    $('#veil').style.top = `${(i / rows) * 100}%`;
    say(`Opening Sam’s photo, ${i * 5} KB of 100`, i * 5);
    await wait(1000);
    if (mine !== call) return;
    if (i === 11 && !picked) {
      picked = true;
      call += 1;
      $('#net-win').classList.add('dropped');
      say('Disconnected. Someone picked up the phone.', 0);
      beep(300, 0, 0.3); beep(220, 0.3, 0.5);
      button.disabled = false;
      button.textContent = 'Connect again';
      $('#net-say').textContent = '“MUM, I’m on the internet!”';
      return;
    }
  }
  say('Worth it.', 100);
  $('#net-say').textContent = 'Twenty seconds for one photo.';
  button.disabled = false;
  button.textContent = 'Dial again';
}
$('#connect').addEventListener('click', () => { $('#net-say').textContent = 'Wait for it.'; connect(); });

// Messenger. The friends are invented.
const FRIENDS = [['Priya', 'Pune', 'exams over!!!'], ['Omar', 'Sharjah', 'at the café till 8'], ['Sam', 'Leeds', 'did u see my photo']];
const CHAT = [
  ['Sam', 'heyyy', [['hey', 'did u get the photo'], ['asl?', 'sam. its me. its sam']]],
  ['Sam', 'did u get the photo', [['still loading', 'lol its been 20 mins'], ['mum picked up', 'classic']]],
  ['Sam', 'can u burn me a cd', [['only if u like my songs', 'deal. write my name on it'], ['g2g', 'wait!!']]],
];
let turn = 0;
function line(who, text) {
  const row = el('p', { className: who === 'You' ? 'me' : '' }, el('b', {}, `${who}: `), text);
  $('#log').append(row);
  $('#log').scrollTop = $('#log').scrollHeight;
}
function offer() {
  const step = CHAT[turn];
  if (!step) {
    $('#replies').replaceChildren();
    line('Sam', 'brb');
    return;
  }
  $('#replies').replaceChildren(...step[2].map(([mine, theirs]) => el('button', { type: 'button', className: 'secondary', onclick: async () => {
    $('#replies').replaceChildren();
    line('You', mine);
    await wait(900);
    line('Sam', theirs);
    beep(990); beep(1320, 0.09);
    turn += 1;
    await wait(900);
    if (CHAT[turn]) line('Sam', CHAT[turn][1]);
    offer();
  } }, mine)));
}
$('#signin').addEventListener('click', async () => {
  $('#signin').disabled = true;
  turn = 0;
  $('#log').replaceChildren();
  $('#friends').replaceChildren();
  for (const [name, place, status] of FRIENDS) {
    await wait(700);
    $('#friends').append(el('li', {}, el('b', {}, name), ` (${place}) ${status}`));
    beep(523, 0, 0.09, 'triangle', 0.1); beep(784, 0.1, 0.14, 'triangle', 0.1);
  }
  await wait(900);
  const status = $('#status').value.trim();
  line('Sam', status ? `“${status}” haha` : 'no status?? mysterious');
  await wait(1100);
  $('#msgr').classList.add('buzz');
  beep(140, 0, 0.25, 'sawtooth', 0.08);
  line('Sam', 'NUDGE');
  await wait(800);
  $('#msgr').classList.remove('buzz');
  line('Sam', CHAT[0][1]);
  offer();
  $('#signin').disabled = false;
  $('#signin').textContent = 'Sign in again';
});

// The CD. Track names are made up; each plays a few notes when added.
const TRACKS = [['Night Bus (radio edit)', 222], ['Sherbet', 205], ['Double Maths', 251], ['Terrace at Six', 238], ['Last Text Home', 264], ['Monsoon Window', 233]];
let chosen = [];
let burning = false;
let burnt = false;
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function drawTracks() {
  $('#tracks').replaceChildren(...TRACKS.map(([name, secs], i) => {
    const at = chosen.indexOf(i);
    const b = el('button', { type: 'button', disabled: burning || burnt, onclick: () => {
      if (at < 0) { chosen.push(i); beep(440 + i * 80, 0, 0.1); beep(660 + i * 80, 0.1, 0.12); } else chosen.splice(at, 1);
      drawTracks();
      $('#tracks').children[i].firstChild.focus({ preventScroll: true });
    } }, el('span', { className: 'num' }, at < 0 ? '+' : String(at + 1)), name, el('span', { className: 'len' }, clock(secs)));
    b.setAttribute('aria-pressed', at >= 0);
    return el('li', {}, b);
  }));
  const total = chosen.reduce((sum, i) => sum + TRACKS[i][1], 0);
  if (!burnt) $('#burn-say').textContent = chosen.length ? `${chosen.length} ${chosen.length === 1 ? 'song' : 'songs'}, ${clock(total)} of 80:00` : 'Nothing on the disc yet.';
  $('#burn').disabled = burning || burnt || !chosen.length;
}
$('#burn').addEventListener('click', async () => {
  burning = true;
  drawTracks();
  $('.disc').classList.add('spin');
  for (let pc = 0; pc <= 100; pc += 4) {
    $('#burn-fill').style.width = `${pc}%`;
    $('#burn-say').textContent = `Burning ${pc}%. Don’t touch anything.`;
    if (pc % 12 === 0) beep(90, 0, 0.2, 'sawtooth', 0.03);
    await wait(300);
  }
  burning = false;
  burnt = true;
  $('.disc').classList.remove('spin');
  $('.disc').classList.add('writable');
  beep(1047, 0, 0.12, 'sine', 0.1); beep(1568, 0.15, 0.3, 'sine', 0.1);
  drawTracks();
  $('#burn-say').textContent = 'Done. At 8x speed a full disc took about 10 minutes. Now write on it with your finger.';
});
const ink = $('#ink');
const pen = ink.getContext('2d');
let writing = false;
const spot = (e) => { const r = ink.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * ink.width, ((e.clientY - r.top) / r.height) * ink.height]; };
ink.addEventListener('pointerdown', (e) => {
  if (!burnt) return;
  writing = true;
  ink.setPointerCapture(e.pointerId);
  Object.assign(pen, { strokeStyle: '#17206b', lineWidth: 9, lineCap: 'round', lineJoin: 'round' });
  pen.beginPath();
  pen.moveTo(...spot(e));
});
ink.addEventListener('pointermove', (e) => { if (writing) { pen.lineTo(...spot(e)); pen.stroke(); } });
['pointerup', 'pointercancel'].forEach((type) => ink.addEventListener(type, () => { writing = false; }));
$('#wipe').addEventListener('click', () => {
  if (burning) return;
  chosen = [];
  burnt = false;
  pen.clearRect(0, 0, ink.width, ink.height);
  $('#burn-fill').style.width = '0';
  $('.disc').classList.remove('writable');
  drawTracks();
});
drawTracks();

// Things slide up as they are reached; with no observer or with reduced motion they are simply there.
if (!calm && 'IntersectionObserver' in window) {
  const seen = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }));
  $$('.scene > *, .month article').forEach((node) => { node.classList.add('rise'); seen.observe(node); });
}
