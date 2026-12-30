// Which computer is on: a year and a system. Years register themselves in COMPUTERS.
const YEARS = [2004, 2009, 2014, 2019];
let year = 2004, os = 'win', epoch = 0;

// The space windows may use, between whatever bars this computer has.
function area() {
  const top = os === 'mac' ? $('#macbar').offsetHeight : 0;
  const bottom = os === 'mac' ? $('#dock').offsetHeight + 6 : $('#taskbar').offsetHeight;
  return { top, height: innerHeight - top - bottom };
}

// A timer that dies with the computer that set it.
function later(fn, ms) {
  const mine = epoch;
  return setTimeout(() => { if (mine === epoch) fn(); }, ms);
}
function every(fn, ms) {
  const mine = epoch;
  const id = setInterval(() => { if (mine !== epoch || fn() === false) clearInterval(id); }, ms);
  return id;
}

COMPUTERS[2004] = COMPUTERS[2004] || {};
Object.assign(COMPUTERS[2004], {
  clock: '4:10 PM', date: 'Sat 17 Jul', foot: 'after school, 2004',
  apps: () => (os === 'win' ? APPS_2004 : APPS_2004.map(([icon, name, fn]) => [icon, { bin: 'Trash', music: 'iTunes', folder: 'iPhoto', chat: 'iChat', web: 'Safari' }[icon] || name, fn])),
  start() {
    player(false);
    messenger();
    if (phone()) hide('music'), front('chat');
    later(() => { signedIn(); toast('chloe (in London)', 'has just signed in.'); }, 2500);
    later(() => toast('Connected at 46.6 Kbps', 'Nobody pick up the phone.', 'tip'), 8000);
  },
});

/* ---------- Wallpapers: all painted here ---------- */
function paintWall() {
  if (year === 2004 && os === 'win') { wallpaper(); return; }
  const c = $('#wall');
  const w = c.width = innerWidth, h = c.height = innerHeight;
  const g = c.getContext('2d');
  const r = seeded(year + (os === 'mac' ? 7 : 0));
  const sky = (...stops) => { const s = g.createLinearGradient(0, 0, w * 0.3, h); stops.forEach((col, i) => s.addColorStop(i / (stops.length - 1), col)); g.fillStyle = s; g.fillRect(0, 0, w, h); };
  const glow = (x, y, rad, col) => { const s = g.createRadialGradient(x, y, 0, x, y, rad); s.addColorStop(0, col); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); };
  const ribbon = (y, amp, col, width, phase) => { g.strokeStyle = col; g.lineWidth = width; g.beginPath(); for (let x = -20; x <= w + 20; x += 12) g.lineTo(x, y + Math.sin(x / w * 4 + phase) * amp - x * 0.18); g.stroke(); };
  const ridge = (top, col, jag) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); let y = h * top; for (let x = 0; x <= w + 40; x += 40) { y = h * top + (r() - 0.5) * h * jag; g.lineTo(x, y); } g.lineTo(w, h); g.fill(); };
  const stars = (n) => { for (let i = 0; i < n; i += 1) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.fillRect(r() * w, r() * h, r() > 0.95 ? 2 : 1, r() > 0.95 ? 2 : 1); } };
  if (year === 2004) {
    sky('#2b62ad', '#1d5096', '#0b2a63'); glow(w * 0.3, h * 0.12, h * 0.6, 'rgba(120,180,240,.45)');
    const sweep = (y0, y1, bend, a) => { const s = g.createLinearGradient(0, y0 * h, 0, (y0 + 0.2) * h); s.addColorStop(0, `rgba(150,205,255,${a})`); s.addColorStop(1, 'rgba(150,205,255,0)'); g.fillStyle = s; g.beginPath(); g.moveTo(-20, y0 * h); g.quadraticCurveTo(w * 0.45, (y0 - bend) * h, w + 20, y1 * h); g.lineTo(w + 20, (y1 + 0.3) * h); g.quadraticCurveTo(w * 0.45, (y0 - bend + 0.3) * h, -20, (y0 + 0.3) * h); g.fill(); };
    sweep(0.42, 0.05, 0.02, 0.3); sweep(0.55, 0.3, 0.12, 0.34); sweep(0.78, 0.45, 0.14, 0.22);
  }
  if (year === 2009 && os === 'win') {
    sky('#0a4ca8', '#0d6fd0', '#0a4fae'); const cx = w * 0.56, cy = h * 0.5;
    glow(cx, cy, Math.max(w, h) * 0.55, 'rgba(120,220,255,.85)'); glow(cx, cy, h * 0.22, 'rgba(235,252,255,.85)');
    const arc = (y, bend, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(0, h * y); g.quadraticCurveTo(w * 0.5, h * (y - bend), w, h * (y + 0.12)); g.stroke(); };
    arc(0.93, 0.2, 'rgba(255,255,255,.75)', 3); arc(0.97, 0.16, 'rgba(255,255,255,.35)', 10); arc(0.86, 0.3, 'rgba(255,255,255,.14)', 1);
    const leaf = (x, y, rot, col, len) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; g.beginPath(); g.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, 7); g.fill(); g.restore(); };
    const s = Math.min(w, h) / 9;
    [[-2.5, '#ff9a2e'], [-0.7, '#8fd436'], [0.7, '#ffe14a'], [2.4, '#3fa9f5']].forEach(([rot, col], i) => { leaf(cx, cy, rot, col, s * 1.7); leaf(cx, cy, rot + 0.42, col, s); });
    glow(cx, cy, s * 0.8, 'rgba(255,255,255,.95)');
    for (let i = 0; i < 26; i += 1) glow(cx + (r() - 0.5) * s * 7, cy + (r() - 0.5) * s * 5, 3 + r() * 9, 'rgba(255,255,255,.55)');
  }
  if (year === 2009 && os === 'mac') { sky('#05031a', '#1d1150', '#0a0620'); stars(700); for (let i = 0; i < 5; i += 1) ribbon(h * (0.55 + i * 0.05), h * 0.14, ['rgba(180,80,220,.25)', 'rgba(80,120,255,.22)', 'rgba(255,120,200,.14)'][i % 3], 30 + r() * 50, i); glow(w * 0.6, h * 0.45, h * 0.4, 'rgba(200,150,255,.35)'); }
  if (year === 2014 && os === 'win') { sky('#f59a06', '#ffc107'); const tri = (col, ...pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h))); g.fill(); }; tri('#ee7d00', [0, 0.2], [0.3, 0.55], [0, 0.9]); tri('#ffd34d', [0.35, 1], [1, 0.3], [1, 1]); tri('#fff0cf', [0.55, 1], [0.66, 0.72], [0.92, 1]); tri('#c9b08a', [0.66, 0.72], [0.92, 1], [0.7, 1]); }
  if (year === 2014 && os === 'mac') { sky('#f7b58c', '#d9779a', '#4a3f7d'); glow(w * 0.7, h * 0.35, h * 0.2, 'rgba(255,240,200,.9)'); ridge(0.55, '#8b5a86', 0.1); ridge(0.66, '#5a3f6e', 0.12); ridge(0.78, '#342a52', 0.1); }
  if (year === 2019 && os === 'win') { sky('#05070d', '#0b1a2e', '#05070d'); for (let i = 7; i > 0; i -= 1) { g.strokeStyle = `rgba(70,170,255,${0.32 - i * 0.035})`; g.lineWidth = 18; g.beginPath(); g.arc(w * 0.85, h * 0.45, i * Math.min(w, h) * 0.11, 0, 7); g.stroke(); } glow(w * 0.85, h * 0.45, h * 0.35, 'rgba(120,210,255,.45)'); }
  if (year === 2019 && os === 'mac') { sky('#070b1d', '#1c2348', '#3b3a5e'); stars(260); ridge(0.68, '#6d5a63', 0.05); ridge(0.74, '#4a3d52', 0.09); ridge(0.86, '#231f33', 0.06); }
}

/* ---------- Turning a computer on and off ---------- */
const nameOf = () => `${year} ${os === 'mac' ? 'Mac' : 'Windows'}`;
function chooser() {
  document.body.className = `y${year} ${os}`;
  $('#years').replaceChildren(...YEARS.map((y) => el('button', { type: 'button', 'aria-pressed': String(y === year), onclick: () => { year = y; chooser(); } }, String(y))));
  $('#systems').replaceChildren(...[['win', 'Windows'], ['mac', 'Mac']].map(([id, label]) => el('button', { type: 'button', 'aria-pressed': String(id === os), onclick: () => { os = id; chooser(); } }, label)));
  $('.hello').textContent = year === 2004 && os === 'win' ? 'welcome' : String(year);
  $('.band.foot').textContent = `Family ${os === 'mac' ? 'Mac' : 'computer'} · ${COMPUTERS[year].foot}`;
  $('#login small').textContent = 'Tap to log on';
  $('#login').disabled = false;
  COMPUTERS[year][os]?.login?.();
}
function shutDown() {
  epoch += 1;
  document.querySelectorAll('.extra').forEach((n) => n.remove());
  for (const id of [...open.keys()]) close(id);
  stopMusic();
  $('#toasts').replaceChildren();
  $('#startmenu').hidden = true;
  document.body.classList.remove('busy');
  $('#desk').hidden = true;
  $('#welcome').hidden = false;
  chooser();
}
function switchOn() {
  const machine = COMPUTERS[year];
  APPS.splice(0, APPS.length, ...(machine[os]?.apps || machine.apps)());
  $('#welcome').hidden = true;
  $('#desk').hidden = false;
  shelf();
  $('#dock').replaceChildren(...APPS.map((a) => { const b = appButton(a); b.title = a[1]; return b; }));
  $('#appname').textContent = 'Finder';
  $('#clock').textContent = machine.clock;
  $('#macclock').textContent = phone() ? machine.clock : `${machine.date}  ${machine.clock}`;
  $('#title').textContent = `A family computer, ${nameOf()}`;
  paintWall();
  if (year === 2004) startupSound(); else if (os === 'mac') [[53, 0], [60, 0], [65, 0], [69, 0]].forEach(([n]) => note(n, 0, 1.8, 'triangle', 0.07)); else [[67, 0], [72, 0.14], [79, 0.3]].forEach(([n, t]) => note(n, t, 0.9, 'sine', 0.1));
  (machine[os]?.start || machine.start)();
  machine[os]?.desktop?.();
}

// One way back to the time machine, in the taskbar and in the Mac menu bar.
function travel(id) {
  return el('button', { type: 'button', className: 'travel', id, onclick: shutDown }, '');
}
$('#tray').prepend(travel('travel'));
$('#macbar').append(el('span', { className: 'right' }, travel('mactravel'), mute2(), el('time', { id: 'macclock' })));
function mute2() {
  return el('button', { type: 'button', className: 'mmute', 'aria-label': 'Mute sound', onclick: () => $('#mute').click() }, '🔊');
}
$('#mute').addEventListener('click', () => { $('.mmute').textContent = muted ? '🔇' : '🔊'; });
const relabel = () => document.querySelectorAll('.travel').forEach((b) => { b.textContent = `${year} ▾`; b.setAttribute('aria-label', `${nameOf()}. Change year or computer`); });

avatar($('#face'), 'me');
$('#login').addEventListener('click', async () => {
  $('#login').disabled = true;
  $('#login small').textContent = 'Loading your personal settings...';
  document.body.classList.add('busy');
  ctx();
  const mine = epoch;
  await wait(calm ? 100 : 900);
  document.body.classList.remove('busy');
  if (mine !== epoch) return;
  relabel();
  switchOn();
});
let resize = 0;
addEventListener('resize', () => { clearTimeout(resize); resize = setTimeout(() => { if (!$('#desk').hidden) paintWall(); }, 200); });
// A link can open straight on one computer, for example #2009-mac.
const [hashYear, hashOs] = location.hash.slice(1).split('-');
if (COMPUTERS[hashYear]) year = +hashYear;
if (hashOs === 'mac') os = 'mac';
chooser();
