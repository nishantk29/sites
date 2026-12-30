// The way in: four questions, a jump back in time, then the computer. Nobody picks a year by name; the answers do it.
// Each question's answers are in a different order, so the order gives nothing away.
const QUESTIONS = [
  ['You’re home. What’s the first thing you do?', [
    ['See who poked me', 2009], ['Sign in to Messenger, as Appear Offline', 2004], ['Mute the group chat', 2019], ['Post my lunch with a filter on', 2014]]],
  ['Where does your music live?', [
    ['In a Spotify playlist', 2014], ['In wireless earbuds, one of them lost', 2019], ['On a burned CD with marker on it', 2004], ['On a little player with a click wheel', 2009]]],
  ['What’s the best thing your phone does?', [
    ['Dark mode, and telling me off for screen time', 2019], ['BBM, on a tiny keyboard', 2009], ['Selfies and Candy Crush', 2014], ['Snake, and ringtones I typed in myself', 2004]]],
  ['To shut a window, where do you reach?', [
    ['A red ✕, top right', 'win'], ['A red dot, top left', 'mac']]],
];
const KEPT = 'brb-computer';
let answers = [];

// The year most answers point at. Three different answers: go by the music.
function pickYear([first, music, phoneTrick]) {
  return first === phoneTrick ? first : music;
}

function ask(n) {
  const [question, choices] = QUESTIONS[n];
  $('#count').textContent = `Question ${n + 1} of ${QUESTIONS.length}`;
  $('#question').textContent = question;
  $('#answers').replaceChildren(...choices.map(([label, value]) => el('button', { type: 'button', onclick: () => answer(n, value) }, label)));
  $('#back').hidden = n === 0;
  $('#back').onclick = () => { click(); ask(n - 1); };
  if (n || answers.length) $('#question').focus();
}
function answer(n, value) {
  click();
  answers[n] = value;
  if (n + 1 < QUESTIONS.length) { ask(n + 1); return; }
  year = pickYear(answers);
  os = answers[3];
  try { localStorage.setItem(KEPT, `${year}-${os}`); } catch { /* private window: ask again next time */ }
  teleport();
}
function quiz() {
  answers = [];
  document.body.className = 'asking';
  $('#welcome').hidden = true;
  $('#quiz').hidden = false;
  ask(0);
}
function arrive() {
  $('#teleport').hidden = true;
  $('#quiz').hidden = true;
  $('#welcome').hidden = false;
  chooser();
  $('#login').focus();
}

/* ---------- The jump ---------- */
let jumping = 0;
// A rising sweep and a tick for every few years, then two notes on landing.
function jumpSound(seconds) {
  const a = ctx();
  if (!a) return () => {};
  const osc = a.createOscillator(), gain = a.createGain(), t = a.currentTime;
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(60, t);
  osc.frequency.exponentialRampToValueAtTime(880, t + seconds);
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.exponentialRampToValueAtTime(0.05, t + seconds * 0.7);
  gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  osc.connect(gain).connect(a.destination);
  osc.start(t); osc.stop(t + seconds);
  for (let i = 0; i < 12; i += 1) note(96 - i, (i / 12) ** 0.8 * seconds, 0.04, 'square', 0.025);
  note(72, seconds, 0.5, 'sine', 0.12); note(84, seconds + 0.12, 0.8, 'sine', 0.1);
  return () => { try { osc.stop(); } catch { /* already done */ } };
}
// Things that fly past, all drawn here: a disc, a floppy, a flip phone, a music player, a letter, a cursor.
const THINGS = [
  (g) => { g.fillStyle = '#cfe6ff'; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.arc(0, 0, 5, 0, 7, true); g.fill('evenodd'); g.strokeStyle = '#ff9ad5'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 13, 0.3, 2); g.stroke(); },
  (g) => { g.fillStyle = '#3553c7'; g.fillRect(-18, -18, 36, 36); g.fillStyle = '#d7dbe6'; g.fillRect(-9, -18, 18, 13); g.fillStyle = '#fff'; g.fillRect(-13, 2, 26, 16); },
  (g) => { g.fillStyle = '#b9bfcc'; g.fillRect(-11, -24, 22, 22); g.fillRect(-11, 1, 22, 23); g.fillStyle = '#2b9c6a'; g.fillRect(-8, -21, 16, 15); g.fillStyle = '#333'; for (let y = 5; y < 20; y += 6) for (let x = -7; x < 8; x += 6) g.fillRect(x, y, 3, 3); },
  (g) => { g.fillStyle = '#f2f2f4'; g.fillRect(-14, -23, 28, 46); g.fillStyle = '#7fb2e5'; g.fillRect(-10, -19, 20, 15); g.fillStyle = '#c5c7cc'; g.beginPath(); g.arc(0, 10, 9, 0, 7); g.fill(); },
  (g) => { g.fillStyle = '#fff6d8'; g.fillRect(-22, -14, 44, 28); g.strokeStyle = '#b98a2e'; g.lineWidth = 2; g.beginPath(); g.moveTo(-22, -14); g.lineTo(0, 3); g.lineTo(22, -14); g.stroke(); },
  (g) => { g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(-8, -18); g.lineTo(14, 6); g.lineTo(3, 6); g.lineTo(9, 18); g.lineTo(2, 21); g.lineTo(-4, 9); g.lineTo(-8, 14); g.closePath(); g.fill(); g.stroke(); },
];
function teleport() {
  const box = $('#teleport'), canvas = box.querySelector('canvas'), when = $('#when');
  $('#quiz').hidden = true;
  box.hidden = false;
  const seconds = calm ? 1.2 : 4.5;
  const quiet = jumpSound(calm ? 0.6 : seconds);
  const mine = jumping += 1;
  const done = () => { if (mine !== jumping) return; jumping += 1; arrive(); };
  $('#skip').onclick = () => { quiet(); done(); };
  $('#skip').focus();
  if (calm) { when.textContent = String(year); setTimeout(done, seconds * 1000); return; }
  const w = canvas.width = canvas.clientWidth, h = canvas.height = canvas.clientHeight;
  const g = canvas.getContext('2d'), r = seeded(year);
  const stars = Array.from({ length: 220 }, () => ({ a: r() * Math.PI * 2, d: r(), v: 0.3 + r() }));
  const things = Array.from({ length: 16 }, (_, i) => ({ a: r() * Math.PI * 2, d: i / 16, draw: THINGS[i % THINGS.length], spin: r() * 4 - 2 }));
  const begin = performance.now(), now = 2026, reach = Math.hypot(w, h) / 2;
  const frame = (time) => {
    if (mine !== jumping) return;
    const p = Math.min(1, (time - begin) / (seconds * 1000)), eased = 1 - (1 - p) ** 2.2, pull = 0.15 + Math.sin(p * Math.PI) * 0.85;
    g.fillStyle = 'rgba(6, 4, 30, .35)'; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, h / 2);
    for (const s of stars) {
      const d0 = s.d; s.d += s.v * pull * 0.02; if (s.d > 1) s.d = 0.02;
      g.strokeStyle = `hsl(${200 + s.a * 25}, 90%, ${60 + s.d * 30}%)`; g.lineWidth = 1 + s.d * 2;
      g.beginPath(); g.moveTo(Math.cos(s.a) * d0 * reach, Math.sin(s.a) * d0 * reach); g.lineTo(Math.cos(s.a) * s.d * reach, Math.sin(s.a) * s.d * reach); if (s.d > d0) g.stroke();
    }
    for (const t of things) {
      t.d = (t.d + pull * 0.009) % 1;
      const d = t.d ** 2 * reach * 1.2 + 40;
      g.save(); g.translate(Math.cos(t.a) * d, Math.sin(t.a) * d); g.rotate(t.spin * t.d * 3); g.scale(0.2 + t.d * 1.8, 0.2 + t.d * 1.8); t.draw(g); g.restore();
    }
    g.restore();
    when.textContent = String(Math.round(now - (now - year) * eased));
    if (p < 1) requestAnimationFrame(frame); else setTimeout(done, 700);
  };
  requestAnimationFrame(frame);
}
