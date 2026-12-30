// A 2004 family computer. Everything here is drawn or made up for this page.
const $ = (s, root = document) => root.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k in node && k !== 'list') node[k] = v;
    else node.setAttribute(k, v);
  }
  node.append(...kids);
  return node;
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = () => innerWidth < 700;

/* ---------- Drawings ---------- */
const svg = (body) => `<svg viewBox="0 0 32 32" aria-hidden="true">${body}</svg>`;
const ICON = {
  computer: svg('<path fill="#d8d4c4" stroke="#6b675a" d="M4 4h24v18H4z"/><path fill="#3a78e0" d="M7 7h18v12H7z"/><path fill="#9cc2ff" d="M7 7h18L7 15z"/><path fill="#c9c5b4" stroke="#6b675a" d="M12 22h8v4h4v3H8v-3h4z"/>'),
  folder: svg('<path fill="#e8b93a" stroke="#8a6a10" d="M2 7h11l3 3h13v17H2z"/><path fill="#ffe27a" stroke="#8a6a10" d="M2 13h28l-2 14H3z"/>'),
  web: svg('<circle cx="16" cy="16" r="13" fill="#2f7fe0" stroke="#123f86"/><path fill="#46b04a" d="M8 9l7-4 3 5-5 3 2 5-5 3-4-6zm13 8l6-2-2 8-5 3z"/><ellipse cx="16" cy="16" rx="15" ry="5" fill="none" stroke="#ffc531" stroke-width="2" transform="rotate(-28 16 16)"/>'),
  chat: svg('<path d="M3 5h17v12h-8l-5 4v-4H3z" fill="#38a3e8" stroke="#14598a"/><path d="M13 14h16v11h-3v4l-5-4h-8z" fill="#59c13c" stroke="#2c6b1a"/>'),
  music: svg('<circle cx="16" cy="16" r="14" fill="#ff8a1e" stroke="#8a3d00"/><path fill="#fff" d="M13 8l12-3v15a4 3 0 1 1-2-2.6V10l-8 2v11a4 3 0 1 1-2-2.6z"/>'),
  help: svg('<circle cx="16" cy="16" r="14" fill="#c8d2ea" stroke="#5a6788"/><path fill="#8fe0c8" d="M16 16L4 9A14 14 0 0 1 13 2z"/><path fill="#f2a6d8" d="M16 16l12 7a14 14 0 0 1-9 7z"/><circle cx="16" cy="16" r="4" fill="#fff" stroke="#5a6788"/>'),
  bin: svg('<path fill="#dfe8f2" stroke="#5d6f86" d="M7 9h18l-2 20H9z"/><ellipse cx="16" cy="9" rx="10" ry="3" fill="#b9c8dc" stroke="#5d6f86"/><path d="M12 14v11M16 14v11M20 14v11" stroke="#8ea2bd"/>'),
  sound: svg('<path fill="#fff" d="M4 12h6l8-7v22l-8-7H4z"/><path d="M22 11q4 5 0 10M25 8q7 8 0 16" fill="none" stroke="#fff" stroke-width="2"/>'),
  muted: svg('<path fill="#fff" d="M4 12h6l8-7v22l-8-7H4z"/><path d="M21 11l9 10M30 11l-9 10" stroke="#ff5a3c" stroke-width="3"/>'),
  smile: svg('<circle cx="16" cy="16" r="14" fill="#ffd838" stroke="#8a6200" stroke-width="2"/><circle cx="11" cy="12" r="2.5"/><circle cx="21" cy="12" r="2.5"/><path d="M8 19q8 10 16 0" fill="none" stroke="#000" stroke-width="2.5"/>'),
  nudge: svg('<rect x="8" y="7" width="16" height="18" fill="#cfe0ff" stroke="#24488c" stroke-width="2"/><path d="M5 9v14M2 12v8M27 9v14M30 12v8" stroke="#e2621b" stroke-width="2"/>'),
  invite: svg('<circle cx="13" cy="10" r="6" fill="#38a3e8"/><path fill="#38a3e8" d="M3 28c0-9 4-12 10-12s10 3 10 12z"/><path d="M25 4v12M19 10h12" stroke="#2a9b2a" stroke-width="4"/>'),
};

function seeded(n) { return () => (n = (n * 16807) % 2147483647) / 2147483647; }

// The wallpaper: our own hills, painted small and soft like a photo of the time.
function wallpaper() {
  const c = $('#wall');
  const w = c.width = Math.round(innerWidth / 2);
  const h = c.height = Math.round(innerHeight / 2);
  const g = c.getContext('2d');
  const r = seeded(2004);
  const fill = (stops, y0, y1) => { const s = g.createLinearGradient(0, y0, 0, y1); stops.forEach((col, i) => s.addColorStop(i / (stops.length - 1), col)); return s; };
  g.fillStyle = fill(['#1453c4', '#4f8fe6', '#bcdcfa'], 0, h * 0.68);
  g.fillRect(0, 0, w, h);
  for (let cloud = 0; cloud < 9; cloud += 1) {
    const cx = r() * w, cy = h * (0.08 + r() * 0.36), size = 14 + r() * 34;
    for (let i = 0; i < 60; i += 1) {
      const x = cx + (r() - 0.5) * size * 4, y = cy + (r() - 0.5) * size * 0.8, rad = size * (0.2 + r() * 0.5);
      const puff = g.createRadialGradient(x, y, 0, x, y, rad);
      puff.addColorStop(0, 'rgba(255,255,255,.32)'); puff.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = puff; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  }
  const hill = (top, wave, colours, phase) => {
    g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 3) g.lineTo(x, h * top + Math.sin(x / w * wave + phase) * h * 0.05 + Math.sin(x / w * wave * 2.3) * h * 0.012);
    g.lineTo(w, h);
    g.fillStyle = fill(colours, h * (top - 0.06), h); g.fill();
    g.save(); g.clip();
    for (let i = 0; i < w * h / 22; i += 1) {
      const y = h * (top - 0.08) + r() * h * (1.08 - top);
      g.fillStyle = r() > 0.5 ? 'rgba(214,240,90,.22)' : 'rgba(20,70,10,.2)';
      g.fillRect(r() * w, y, 1, 1 + r() * 2.5 * (y / h));
    }
    g.restore();
  };
  hill(0.62, 7, ['#7fb0a0', '#4f8a5a'], 1);
  hill(0.69, 4, ['#8cc63f', '#3f7d1c'], 4);
  hill(0.83, 5, ['#a6d63a', '#2f6a12'], 2.2);
  const tx = w * 0.78, ty = h * 0.69;
  g.fillStyle = '#4a321c'; g.fillRect(tx - 1, ty - 12, 3, 16);
  for (let i = 0; i < 160; i += 1) { g.fillStyle = r() > 0.6 ? '#4f8a22' : '#2c5a14'; g.beginPath(); g.arc(tx + (r() - 0.5) * 30, ty - 18 + (r() - 0.5) * 18, 1.5 + r() * 2.5, 0, 7); g.fill(); }
  for (let i = 0; i < 130; i += 1) { g.fillStyle = r() > 0.5 ? '#fff7a8' : '#ffffff'; g.fillRect(r() * w, h * (0.84 + r() * 0.16), 1.5, 1.5); }
}

// Display pictures, 24 pixels square and stretched.
function avatar(canvas, kind) {
  canvas.width = canvas.height = 24;
  const g = canvas.getContext('2d');
  const box = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  if (kind === 'duck') {
    box('#6fc3f2', 0, 0, 24, 24); box('#2d7fc4', 0, 17, 24, 7); box('#ffd62e', 6, 12, 13, 8); box('#ffd62e', 11, 5, 8, 8); box('#111', 15, 7, 2, 2); box('#f5821f', 19, 9, 4, 3);
  } else {
    box('#f06ab0', 0, 0, 24, 24); box('#3a2416', 5, 3, 14, 12); box('#c98a62', 7, 7, 10, 10); box('#3a2416', 7, 7, 10, 2); box('#111', 9, 11, 2, 2); box('#111', 14, 11, 2, 2); box('#a33', 10, 15, 5, 1); box('#2b3f9e', 4, 17, 16, 7);
  }
}

/* ---------- Sound: short original tunes, made on the spot ---------- */
let audio = null;
let muted = false;
function ctx() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (muted || !Ctx) return null;
  audio = audio || new Ctx();
  audio.resume();
  return audio;
}
function note(midi, at = 0, length = 0.12, type = 'triangle', level = 0.09) {
  const a = ctx();
  if (!a) return null;
  const osc = a.createOscillator(), gain = a.createGain(), start = a.currentTime + at;
  osc.type = type;
  osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  gain.gain.setValueAtTime(level, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  osc.connect(gain).connect(a.destination);
  osc.start(start); osc.stop(start + length);
  return osc;
}
const startupSound = () => [[57, 0], [64, 0.16], [69, 0.32], [73, 0.5], [76, 0.72]].forEach(([n, t]) => note(n, t, 1.3, 'sine', 0.1));
// One log-on tune per computer, all our own: [wave, level, [note, start, length]...].
const LOGONS = {
  '2004-win': ['sine', 0.1, [57, 0, 1.2], [64, 0.16, 1.2], [69, 0.32, 1.2], [73, 0.5, 1.3], [76, 0.72, 1.5]],
  '2004-mac': ['triangle', 0.08, [50, 0, 2], [57, 0.02, 2], [62, 0.04, 2], [66, 0.06, 2], [74, 0.5, 1.4]],
  '2009-win': ['sine', 0.1, [79, 0, 0.5], [74, 0.14, 0.5], [83, 0.3, 0.7], [67, 0.5, 1.6], [71, 0.5, 1.6]],
  '2009-mac': ['triangle', 0.07, [53, 0, 1.8], [60, 0, 1.8], [65, 0, 1.8], [69, 0, 1.8]],
  '2014-win': ['square', 0.07, [72, 0, 0.12], [76, 0.1, 0.12], [79, 0.2, 0.12], [84, 0.3, 0.6]],
  '2014-mac': ['sine', 0.11, [65, 0, 1], [72, 0.2, 1], [69, 0.4, 1.4]],
  '2019-win': ['sine', 0.12, [60, 0, 0.9], [67, 0.25, 1.2]],
  '2019-mac': ['triangle', 0.09, [62, 0, 1.6], [69, 0.12, 1.6], [76, 0.24, 1.8]],
};
function logonSound(id) {
  const [type, level, ...notes] = LOGONS[id];
  return notes.map(([n, at, length]) => note(n, at, length, type, level));
}
const signedIn = () => { note(72, 0, 0.18); note(79, 0.12, 0.3); };
const message = () => { note(84, 0, 0.09, 'square', 0.05); note(88, 0.08, 0.16, 'square', 0.05); };
const click = () => note(96, 0, 0.02, 'square', 0.02);
const buzz = () => { for (let i = 0; i < 10; i += 1) note(40 + (i % 2) * 3, i * 0.05, 0.05, 'sawtooth', 0.12); };

/* ---------- Windows ---------- */
let z = 10;
const open = new Map();

function front(id) {
  const win = open.get(id);
  if (!win) return;
  win.node.hidden = false;
  win.node.style.zIndex = z += 1;
  win.task?.classList.remove('flash');
  for (const [other, o] of open) {
    o.node.classList.toggle('top', other === id);
    o.task?.setAttribute('aria-pressed', String(other === id));
  }
  markDock();
}
// The Mac dock shows which programs have a window open.
function markDock() {
  const names = { finder: 'Finder', chat: 'iChat', music: 'iTunes', web: 'Safari', safari09: 'Safari', hotmail: 'Hotmail', pics: 'iPhoto', finder09: 'Finder', fb: 'Facebook', farm: 'FarmTown', yt: 'YouTube', bbm: 'BBM', itunes: 'iTunes', mail: 'Gmail' };
  document.querySelectorAll('#dock button').forEach((b) => b.classList.toggle('running', [...open.keys()].some((id) => names[id] === b.title)));
}
// Whatever was underneath comes forward.
function nextUp() {
  const [id] = [...open].filter(([, w]) => !w.node.hidden).sort((a, b) => b[1].node.style.zIndex - a[1].node.style.zIndex)[0] || [];
  if (id) front(id);
}
function hide(id) {
  const win = open.get(id);
  win.node.hidden = true;
  win.node.classList.remove('top');
  win.task.setAttribute('aria-pressed', 'false');
  nextUp();
}
function close(id) {
  const win = open.get(id);
  win.node.remove(); win.task.remove(); open.delete(id);
  win.done?.();
  markDock();
  nextUp();
}

// place: [left, top, width, height] worked out from the screen it opens on.
function makeWindow(id, title, icon, place, cls, ...body) {
  if (open.has(id)) { front(id); return null; }
  const bar = el('div', { className: 'bar' });
  bar.innerHTML = ICON[icon];
  bar.append(el('h2', {}, title),
    el('button', { type: 'button', className: 'min', 'aria-label': `Minimise ${title}`, onclick: () => hide(id) }, '_'),
    el('button', { type: 'button', className: 'max', 'aria-label': `Maximise ${title}`, onclick: () => $(`[data-win="${id}"]`).classList.toggle('full') }, '□'),
    el('button', { type: 'button', className: 'x', 'aria-label': `Close ${title}`, onclick: () => close(id) }, '×'));
  const node = el('section', { className: `win ${cls}`, 'aria-label': title }, bar, ...body);
  node.dataset.win = id;
  const room = area();
  const [x, y, w, h] = place(innerWidth, room.height);
  const top = Math.max(0, Math.min(y, room.height - 200));
  Object.assign(node.style, { left: `${x}px`, top: `${room.top + top}px`, width: `${w}px`, maxHeight: `${room.height - top - 2}px` });
  if (h) node.style.height = `${Math.min(h, room.height - top - 2)}px`;
  node.addEventListener('pointerdown', () => front(id));
  bar.addEventListener('pointerdown', (down) => {
    if (down.target.closest('button')) return;
    const dx = down.clientX - node.offsetLeft, dy = down.clientY - node.offsetTop;
    bar.setPointerCapture(down.pointerId);
    const move = (e) => {
      node.style.left = `${Math.min(innerWidth - 60, Math.max(60 - node.offsetWidth, e.clientX - dx))}px`;
      node.style.top = `${Math.min(innerHeight - 80, Math.max(0, e.clientY - dy))}px`;
    };
    bar.addEventListener('pointermove', move);
    bar.addEventListener('lostpointercapture', () => bar.removeEventListener('pointermove', move), { once: true });
  });
  const task = el('button', { type: 'button', onclick: () => (node.hidden || !node.classList.contains('top') ? front(id) : hide(id)) });
  task.innerHTML = ICON[icon];
  task.append(el('span', {}, title));
  $('#tasks').append(task);
  $('#windows').append(node);
  const win = { node, task };
  open.set(id, win);
  front(id);
  return win;
}
const menubar = (...names) => el('div', { className: 'menu', 'aria-hidden': 'true' }, ...names.map((n) => el('span', {}, n)));

function toast(title, text, cls = '') {
  const node = el('div', { className: `toast ${cls}` }, el('b', {}, title), el('br'), text);
  $('#toasts').append(node);
  setTimeout(() => node.remove(), 3800);
}

/* ---------- Messenger ---------- */
const CHAT = [
  ['heyyy', [['heyy', 'did u get the photo??'], ['asl? :P', 'its ME u idiot. did u get the photo??']]],
  [null, [['its still loading', 'lol its been 20 mins'], ['mum picked up the phone', 'classic']]],
  ['can u burn me a cd', [['only if u like my songs', 'deal!! write my name on it'], ['whats in it for me', 'ill give u my last cookie']]],
  ['whats ur msn name today', [['~*~ cant talk, revising ~*~', 'liar. ur online'], ['song lyrics obviously', 'so deep']]],
  ['g2g mum needs the phone', [['nooo stay', '5 more mins then'], ['ok ttyl', 'ttyl!!  dont forget the cd']]],
];
let chatAt = 0;
function messenger() {
  const log = el('div', { className: 'pane log', 'aria-live': 'polite', tabIndex: 0, 'aria-label': 'Conversation' });
  const replies = el('div', { className: 'replies' });
  const status = el('div', { className: 'status' }, 'Never give out your password in an instant message.');
  const them = el('canvas', { 'aria-label': 'Sam’s picture, a rubber duck' });
  const me = el('canvas', { 'aria-label': 'Your picture' });
  avatar(them, 'duck'); avatar(me, 'me');
  document.body.style.setProperty('--them', `url(${them.toDataURL()})`);
  document.body.style.setProperty('--me', `url(${me.toDataURL()})`);
  const add = (...kids) => { log.append(el('p', {}, ...kids)); log.scrollTop = log.scrollHeight; };
  const say = (who, text) => {
    add(el('span', { className: 'who' }, `${who} says:`));
    const said = el('p', { className: who === 'me' ? 'said mine' : 'said' }, text);
    if (/lol|!!|:P/.test(text)) { const s = el('span'); s.innerHTML = ` ${ICON.smile}`; said.append(s); }
    log.append(said); log.scrollTop = log.scrollHeight;
  };
  let busy = false;
  async function sam(text) {
    status.textContent = 'Sam is typing a message...';
    await wait(calm ? 200 : 1100);
    say('~*Sam*~', text); message();
    status.textContent = 'Last message received just now.';
    const win = open.get('chat');
    if (win && !win.node.classList.contains('top')) win.task.classList.add('flash');
  }
  function offer() {
    const step = CHAT[chatAt];
    if (!step) { add(el('span', { className: 'who' }, '~*Sam*~ appears to be offline.')); return; }
    replies.replaceChildren(...step[1].map(([mine, back]) => el('button', { type: 'button', className: 'btn', onclick: async () => {
      if (busy) return;
      busy = true;
      replies.replaceChildren();
      say('me', mine); click();
      await sam(back);
      chatAt += 1;
      if (CHAT[chatAt]?.[0]) await sam(CHAT[chatAt][0]);
      offer(); busy = false;
    } }, mine)));
  }
  const tool = (icon, label, fn) => { const b = el('button', { type: 'button', onclick: fn }); b.innerHTML = ICON[icon]; b.append(label); return b; };
  const win = makeWindow('chat', '~*Sam*~ - Conversation', 'chat',
    (W, H) => (phone() ? [4, H > 560 ? 208 : 70, W - 8, H - (H > 560 ? 212 : 74)] : [Math.max(110, W / 2 - 300), Math.max(20, H / 2 - 250), 460, Math.min(480, H - 30)]), 'chat',
    menubar('File', 'Edit', 'Actions', 'Tools', 'Help'),
    el('div', { className: 'tools' },
      tool('invite', 'Invite', () => toast('Invite', 'Everyone else is offline. It is dinner time at theirs.')),
      tool('nudge', 'Nudge', () => { found('nudge'); const n = open.get('chat').node; add(el('span', { className: 'nudge' }, 'You have just sent a nudge.')); buzz(); n.classList.remove('shake'); void n.offsetWidth; n.classList.add('shake'); }),
      tool('smile', 'Wink', () => say('me', ':)')),
    ),
    el('div', { className: 'to' }, 'To: ~*Sam*~ (exams r over!!) ♫ Night Bus'),
    el('div', { className: 'row' }, log, el('div', { className: 'pics' }, them, me)),
    replies, status);
  if (!win) return;
  if (chatAt >= CHAT.length) chatAt = 0;
  (async () => { await sam(CHAT[chatAt][0] || 'u there?'); offer(); })();
}

/* ---------- Music player ---------- */
const TUNES = [
  ['Night Bus', 150, [69, 72, 76, 0, 74, 72, 69, 0, 67, 69, 72, 76, 74, 0, 69, 0]],
  ['Sherbet', 120, [76, 79, 83, 79, 76, 0, 77, 81, 84, 81, 77, 0, 88, 0]],
  ['Double Maths', 190, [60, 0, 60, 63, 0, 67, 65, 63, 62, 0, 55, 60]],
  ['Monsoon Window', 240, [65, 69, 72, 77, 76, 72, 69, 0, 67, 70, 74, 79, 77, 0]],
];
let playing = -1, current = 0, nodes = [], again = 0, bars = 0;
function stopMusic() {
  clearTimeout(again); cancelAnimationFrame(bars);
  nodes.forEach((n) => n?.stop());
  nodes = []; playing = -1;
}
function playTune(i) {
  stopMusic();
  current = i; playing = i;
  const [, ms, seq] = TUNES[i];
  const loop = () => {
    nodes = seq.flatMap((n, k) => (n ? [note(n, k * ms / 1000, ms / 1000 * 1.6, 'square', 0.035), k % 4 ? null : note(n - 24, k * ms / 1000, ms / 250, 'triangle', 0.09)] : []));
    again = setTimeout(loop, ms * seq.length);
  };
  loop();
}
function player(start = false) {
  const title = el('span');
  const viz = el('canvas', { width: 38, height: 18, 'aria-hidden': 'true' });
  const g = viz.getContext('2d');
  const list = el('ul', { className: 'list' });
  const win = () => open.get('music')?.node;
  function show() {
    title.textContent = `${current + 1}. DJ Homework - ${TUNES[current][0]} (ripped by Sam)`;
    [...list.querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-current', String(i === current)));
    win()?.classList.toggle('playing', playing >= 0);
  }
  function draw() {
    g.clearRect(0, 0, 38, 18);
    for (let i = 0; i < 10; i += 1) {
      const h = playing >= 0 ? 2 + Math.abs(Math.sin(performance.now() / (90 + i * 13) + i)) * 15 : 1;
      for (let y = 0; y < h; y += 2) { g.fillStyle = y > 11 ? '#ff4a3c' : y > 7 ? '#ffd83c' : '#21f04a'; g.fillRect(i * 4, 17 - y, 3, 1); }
    }
    if (playing >= 0 && !calm) bars = requestAnimationFrame(draw);
  }
  const play = (i) => { playTune(i); show(); draw(); };
  const key = (label, name, fn) => el('button', { type: 'button', 'aria-label': name, onclick: fn }, label);
  const made = makeWindow('music', 'MIXTAPE AMP', 'music',
    (W, H) => (phone() ? [W - 292, 120, 288] : [Math.min(W - 300, W / 2 + 180), 30, 280]), 'player',
    el('div', { className: 'screen' }, viz, el('div', {}, title)),
    el('div', { className: 'keys' },
      key('|◀', 'Previous song', () => play((current + TUNES.length - 1) % TUNES.length)),
      key('▶', 'Play', () => play(current)),
      key('■', 'Stop', () => { stopMusic(); show(); draw(); }),
      key('▶|', 'Next song', () => play((current + 1) % TUNES.length))),
    list);
  if (!made) return;
  made.done = stopMusic;
  list.append(...TUNES.map((t, i) => el('li', {}, el('button', { type: 'button', onclick: () => play(i) }, el('span', {}, `${i + 1}. ${t[0]}`), el('span', {}, `3:${String(12 + i * 9).padStart(2, '0')}`)))));
  if (start) play(current); else { show(); draw(); }
}

/* ---------- Browser, pictures, help, bin ---------- */
function stars() {
  const c = el('canvas', { width: 80, height: 80 });
  const g = c.getContext('2d'), r = seeded(7);
  g.fillStyle = '#000033'; g.fillRect(0, 0, 80, 80);
  for (let i = 0; i < 24; i += 1) { g.fillStyle = ['#fff', '#ff0', '#8cf'][i % 3]; const x = r() * 76 | 0, y = r() * 76 | 0; g.fillRect(x, y, 1, 1); if (i % 5 === 0) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } }
  return `url(${c.toDataURL()})`;
}
function popup() {
  if (open.has('pop')) return;
  const body = el('div', { className: 'body' });
  body.append(el('b', { className: 'blink' }, 'CONGRATULATIONS!!!'), el('b', {}, 'You are the 1,000,000th visitor!'),
    el('p', {}, 'Claim your FREE ringtone pack now.'),
    el('button', { type: 'button', className: 'btn', onclick: () => { close('pop'); found('popup'); buzz(); toast('Good job', 'That would have given the family computer a virus.', 'tip'); } }, 'CLAIM NOW'));
  makeWindow('pop', 'You have WON!', 'web', (W, H) => (phone() ? [30, H / 2 - 120, W - 60] : [W / 2 - 40, H / 2 - 110, 300]), 'pop', body);
  signedIn();
}
function browser() {
  const home = el('div', { className: 'home' });
  home.style.backgroundImage = stars();
  home.innerHTML = `<h3>★ SaM's CoRnEr ★</h3>
    <div class="marquee"><span>welcome 2 my homepage!!! sign the guestbook or else :P</span></div>
    <p><span class="works"><b>UNDER CONSTRUCTION</b></span></p>
    <p>about me: 15, likes cricket, chips, ringtones. hates: maths, ppl who type in CAPS</p>
    <p class="blink">NEW!! my top 8 songs</p>
    <hr>
    <p>You are visitor number <span class="counter"><b>0</b><b>0</b><b>4</b><b>1</b><b>7</b></span></p>
    <div class="book"><b>Guestbook</b><p><b>priya:</b> kewl site!!! add me 2 ur top friends</p><p><b>omar:</b> first!!! (im not first)</p><div class="entries"></div></div>
    <p>Best viewed in 800 × 600</p>`;
  const input = el('input', { maxLength: 60, placeholder: 'say something...', 'aria-label': 'Your guestbook message' });
  $('.book', home).append(el('form', { onsubmit: (e) => { e.preventDefault(); if (!input.value.trim()) return; $('.entries', home).append(el('p', {}, el('b', {}, 'me: '), input.value.trim())); input.value = ''; signedIn(); } },
    input, el('button', { type: 'submit', className: 'btn' }, 'Sign the guestbook')));
  const status = el('div', { className: 'status' }, 'Opening page...');
  if (open.has('web')) { front('web'); return; }
  const tabs = browsing(2004, ['Sam’s page', 'www.sams-corner.example', 'sams', () => [home]]);
  const win = makeWindow('web', 'SaM’s CoRnEr - Internet', 'web',
    (W, H) => (phone() ? [6, 40, W - 12, H - 46] : [W / 2 - 140, 40, Math.min(560, W / 2 + 120), H - 70]), 'netwin old',
    menubar('File', 'Edit', 'View', 'Favourites', 'Help'),
    toolbar(), tabs.strip, tabs.address, tabs.body, status);
  if (!win) return;
  document.body.classList.add('busy');
  (async () => {
    await wait(calm ? 100 : 900);
    status.textContent = '1 item remaining...';
    document.body.classList.remove('busy');
    await wait(1400);
    status.textContent = 'Done';
    await wait(3500);
    // The pop-up belongs to Sam's page, the sort of page that had them.
    if (open.has('web') && home.isConnected) popup();
  })();
}

// Camera-phone photos: tiny, soft and date-stamped.
function photo(kind, stamp) {
  const c = el('canvas', { width: 80, height: 60 });
  const g = c.getContext('2d'), r = seeded(kind.length * 991);
  const box = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  if (kind === 'beach') { box('#8fc7ee', 0, 0, 80, 30); box('#2f7fae', 0, 26, 80, 12); box('#e8cd92', 0, 38, 80, 22); box('#fff3b0', 60, 6, 9, 9); box('#d33', 22, 34, 7, 14); box('#c98a62', 23, 28, 5, 6); }
  else if (kind === 'cake') { box('#5a3b2e', 0, 0, 80, 60); box('#f2d9e4', 20, 30, 40, 18); box('#d6578c', 20, 30, 40, 4); for (let i = 0; i < 6; i += 1) { box('#fff', 24 + i * 6, 22, 2, 8); box('#ffb02e', 24 + i * 6, 18, 2, 4); } }
  else if (kind === 'cat') { box('#9c8f7a', 0, 0, 80, 60); box('#3b3b3b', 25, 24, 30, 24); box('#3b3b3b', 28, 16, 7, 10); box('#3b3b3b', 45, 16, 7, 10); box('#cfe63a', 32, 30, 4, 4); box('#cfe63a', 44, 30, 4, 4); }
  else { box('#101c3a', 0, 0, 80, 60); for (let i = 0; i < 90; i += 1) box(['#fc5', '#f66', '#6cf', '#fff'][i % 4], r() * 80, r() * 34, 1, 1); box('#05070f', 0, 44, 80, 16); }
  for (let i = 0; i < 900; i += 1) box(r() > 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.12)', r() * 80 | 0, r() * 60 | 0, 1, 1);
  g.font = '7px monospace'; g.fillStyle = '#ff9a1f'; g.fillText(stamp, 34, 56);
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Blurry photo: ${kind}`);
  return c;
}
const folder = (id, title, ...items) => makeWindow(id, title, id === 'bin' ? 'bin' : 'folder',
  (W, H) => (phone() ? [8, 80 + (id === 'bin' ? 60 : 0), W - 16, Math.min(360, H - 150)] : [150, 90 + (id === 'bin' ? 60 : 0), 460, 340]), '',
  menubar('File', 'Edit', 'View', 'Favourites', 'Tools'),
  el('div', { className: 'pane files', tabIndex: 0 }, ...items),
  el('div', { className: 'status' }, `${items.length} objects`));
const pictures = () => folder('pics', 'My Pictures', ...[['beach', 'DSC00012.jpg', "18/07/04"], ['cake', 'bday!!.jpg', "02/03/04"], ['cat', 'billu_sleeping.jpg', "11/09/04"], ['fireworks', 'DSC00047.jpg', "31/12/04"]]
  .map(([kind, name, stamp]) => el('figure', {}, photo(kind, stamp), el('figcaption', {}, name))));
const bin = () => folder('bin', 'Recycle Bin', ...['homework_FINAL.doc', 'homework_FINAL_v2.doc', 'song.mp3.exe', 'do not open.txt']
  .map((name) => el('figure', {}, el('figcaption', {}, name === 'do not open.txt' ? el('button', { type: 'button', className: 'link', onclick: () => { toast('do not open.txt', 'u opened it. of course u did. -your sister', 'tip'); found('secret'); } }, name) : name))));
const help = () => makeWindow('help', 'Help: what happened in 2004', 'help',
  (W, H) => (phone() ? [6, 50, W - 12, H - 60] : [140, 30, 480, H - 60]), '',
  el('div', { className: 'pane help', tabIndex: 0 }, el('p', {}, 'Names of real services, games and songs are here because they were part of 2004. This page is not made by or connected with any of them. The people, mail and messages are invented, and every drawing and tune is our own.'), ...window.FACTS.flatMap(([, date, , title, text, source, url]) => [
    el('h3', {}, `${date}: ${title}`), el('p', {}, `${text} `, el('a', { href: url, target: '_blank', rel: 'noopener' }, source))])));

/* ---------- Desktop, start menu, log on ---------- */
const APPS = [['chat', 'Messenger', messenger], ['web', 'Internet', browser], ['music', 'My Music', () => player(false)], ['folder', 'My Pictures', pictures], ['help', 'Help 2004', help], ['bin', 'Recycle Bin', bin]];
const COMPUTERS = {};
// A drawing with a gradient needs its own names each time it is used: a copy in a hidden list would otherwise take them.
let drawn = 0;
const own = (art) => { drawn += 1; return art.replace(/id="(\w+)"/g, `id="$1-${drawn}"`).replace(/url\(#(\w+)\)/g, `url(#$1-${drawn})`); };
const appButton = ([icon, name, fn]) => {
  const b = el('button', { type: 'button', onclick: () => { click(); $('#startmenu').hidden = true; $('#start').setAttribute('aria-expanded', 'false'); fn(); } });
  b.innerHTML = own(ICON[icon]);
  b.append(el('span', {}, name));
  return b;
};
function shelf() {
  $('#icons').replaceChildren(...APPS.map((a) => el('li', {}, appButton(a))));
  const user = el('header', {}, $('#face').cloneNode(), el('span', {}, 'Me'));
  avatar(user.firstChild, 'me');
  user.firstChild.removeAttribute('id');
  const grid = el('div', { className: 'two' }, ...APPS.map(appButton));
  const off = el('button', { type: 'button', className: 'off', onclick: () => shutDown() }, 'Log off');
  $('#startmenu').replaceChildren(user, grid, off);
}
$('#start').addEventListener('click', () => {
  const menu = $('#startmenu');
  menu.hidden = !menu.hidden;
  $('#start').setAttribute('aria-expanded', String(!menu.hidden));
});
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#startmenu, #start')) { $('#startmenu').hidden = true; $('#start').setAttribute('aria-expanded', 'false'); }
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!$('#startmenu').hidden) { $('#startmenu').hidden = true; $('#start').focus(); return; }
  const top = [...open].find(([, w]) => w.node.classList.contains('top') && !w.node.hidden);
  if (top) close(top[0]);
});
const mute = $('#mute');
mute.innerHTML = ICON.sound;
mute.addEventListener('click', () => {
  muted = !muted;
  if (muted) { stopMusic(); open.get('music')?.node.classList.remove('playing'); }
  mute.innerHTML = muted ? ICON.muted : ICON.sound;
  mute.setAttribute('aria-pressed', String(muted));
});

