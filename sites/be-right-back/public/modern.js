// 2014 and 2019, each with the screen people remember it by: live tiles, Launchpad, the Action Center, a dark Mac.
const press = (icon, name, fn, cls = '') => {
  const b = el('button', { type: 'button', className: cls, onclick: () => { click(); $('#startmenu').hidden = true; $('#start').setAttribute('aria-expanded', 'false'); fn(); } });
  b.innerHTML = own(ICON[icon]);
  b.append(el('span', {}, name));
  return b;
};
const app = (id) => APPS.find((a) => a[0] === id);
const extra = (node, where, before) => { node.classList.add('extra'); where.insertBefore(node, before || null); return node; };
// A panel that slides in from the side and goes again when asked twice.
function drawer(cls, label, ...kids) {
  const there = $(`#desk > .${cls}`);
  if (there) { there.remove(); return; }
  const panel = el('aside', { className: `drawer ${cls}`, 'aria-label': label }, el('button', { type: 'button', className: 'shut', 'aria-label': `Close ${label}`, onclick: () => panel.remove() }, '✕'), ...kids);
  extra(panel, $('#desk'));
  $('.shut', panel).focus();
}
const card = (head, ...lines) => el('section', {}, el('h3', {}, head), ...lines.map((l) => el('p', {}, l)));

/* =================== 2014 Windows: the Start screen =================== */
function startScreen() {
  // [app, colour, wide, what the tile is showing now, and what it flips to]
  const tiles = [['globe', '#2b6cb0', false, 'Chrome', '31 tabs'], ['wa', '#128c5e', true, 'Mum: 🌹 good morning sweetheart', 'Old classmates: 187 unread'], ['mail', '#c0392b', true, 'HR: your first payslip', 'Sam: are we still on for Friday?'],
    ['folder', '#6b3fa0', false, 'Office party', '214 new'], ['stream', '#1e7d46', false, 'Happy', 'on repeat, again'], ['tube', '#b31217', false, 'Gangnam Style', '2 billion views'],
    ['camera', '#0b6fb8', false, 'Selfie', 'no, another one'], ['duck', '#0f7c8a', false, 'Best: 3', 'so close'], ['grid', '#b4690e', false, 'Best: 512', 'just one more'], ['vine', '#00875f', false, 'Loop', 'and loop'], ['help', '#4a4f5c', false, 'About', '2014']];
  const grid = el('div', { className: 'tiles' }, ...tiles.filter(([id]) => app(id)).map(([id, colour, wide, now, next]) => {
    const [icon, name, fn] = app(id);
    const b = press(icon, name, fn, wide ? 'tile wide' : 'tile');
    b.style.background = colour;
    b.append(el('small', { className: 'live' }, el('i', {}, now), el('i', {}, next)));
    return b;
  }));
  const off = el('button', { type: 'button', className: 'off', onclick: shutDown }, 'Log off');
  $('#startmenu').replaceChildren(el('header', {}, el('b', {}, 'Start'), el('span', {}, 'Me'), off), grid);
}

/* =================== 2019 Windows: Start, search and the Action Center =================== */
function start10() {
  const list = el('ul', { className: 'all10' }, ...APPS.map((a) => el('li', {}, press(a[0], a[1], a[2]))));
  const tiles = el('div', { className: 'tiles ten' }, ...['wa', 'globe', 'movie', 'stream', 'folder', 'shorts'].filter(app).map((id) => press(...app(id), 'tile')));
  const off = el('button', { type: 'button', className: 'off', onclick: shutDown }, 'Log off');
  $('#startmenu').replaceChildren(el('div', { className: 'col' }, list, off), el('div', { className: 'col' }, el('h3', {}, 'Life at a glance'), tiles));
}
function actionCenter() {
  const toggle = (name, on) => el('button', { type: 'button', 'aria-pressed': String(on), onclick: (e) => e.currentTarget.setAttribute('aria-pressed', String(e.currentTarget.getAttribute('aria-pressed') !== 'true')) }, name);
  drawer('action', 'Action Center',
    card('Windows Update', 'Restart required. We’ll pick a time that suits us.'),
    card('WhatsApp', '187 new messages in 6 chats'),
    card('Phone', 'Storage almost full. Again.'),
    el('div', { className: 'quick' }, toggle('Wi-Fi', true), toggle('Night light', true), toggle('Focus assist', false), toggle('Battery saver', false)));
}

/* =================== 2014 Mac: Launchpad and the Today panel =================== */
function launchpad() {
  const old = $('#desk > .launch');
  if (old) { old.remove(); return; }
  const gone = () => sheet.remove();
  const sheet = el('div', { className: 'launch', role: 'dialog', 'aria-label': 'Launchpad', onclick: (e) => { if (e.target === sheet || e.target.tagName === 'UL') gone(); }, onkeydown: (e) => { if (e.key === 'Escape') gone(); } },
    el('button', { type: 'button', className: 'shut', 'aria-label': 'Close Launchpad', onclick: gone }, '✕'),
    el('ul', {}, ...APPS.map(([icon, name, fn]) => el('li', {}, press(icon, name, () => { gone(); fn(); })))));
  extra(sheet, $('#desk'));
  $('.shut', sheet).focus();
}
const today14 = () => drawer('today', 'Today',
  card('Thursday, 11 December', 'Standup at 9:30. You are not ready.', 'Lunch with Sam, 1 pm'),
  card('Dubai', '☀️ 27° and sunny. Everyone at home says it is freezing.'),
  card('Stocks', 'You do not own any yet. A colleague says you should.'),
  card('Tomorrow', 'Payday. Act normal.'));

/* =================== 2019 Mac: the Music app and Screen Time =================== */
function music19() {
  const tops = SONGS_2019.slice(0, 6);
  makeWindow('music19', 'Music', 'stream',
    (W, H) => (phone() ? [4, 30, W - 8, H - 34] : [Math.max(16, W / 2 - 520), 70, 520, Math.min(520, H - 90)]), 'darkwin music19',
    el('div', { className: 'pane scroll songs', tabIndex: 0, 'aria-label': 'Listen Now' },
      el('h3', {}, 'Listen Now'), el('p', {}, 'iTunes has gone. This is Music now. Your 4,000 songs came with it, mostly.'),
      el('div', { className: 'mixes' }, ...[['New Year’s Eve', '#c81e5b', '#3b1d8f'], ['2019 Replay', '#0f7c8a', '#14213d'], ['Sad, but danceable', '#b4690e', '#5b1a18']].map(([name, a, b]) => {
        const m = el('div', {}, name); m.style.background = `linear-gradient(150deg, ${a}, ${b})`; return m;
      })),
      el('h3', {}, 'Recently played'), el('ol', {}, ...songList(tops))));
}
const screenTime = () => {
  const bars = el('div', { className: 'bars', role: 'img', 'aria-label': 'Hours on screen this week, Monday to Sunday: 5, 6, 7, 5, 8, 9, 3' }, ...[5, 6, 7, 5, 8, 9, 3].map((h) => { const i = el('i'); i.style.height = `${h * 10}px`; return i; }));
  drawer('today', 'Screen Time', el('section', {}, el('h3', {}, 'Screen Time'), el('p', {}, el('b', {}, '6 h 12 min'), ' daily average'), bars),
    card('Most used', 'WhatsApp, Instagram, Netflix'), card('Tomorrow', 'Nothing. 2020 is wide open.'));
};

/* ---------- Putting each on its computer ---------- */
const barButton = (label, glyph, fn) => extra(el('button', { type: 'button', className: 'barbtn', 'aria-label': label, onclick: fn }, glyph), $('#macbar .right'));
const trayButton = (label, glyph, fn) => extra(el('button', { type: 'button', className: 'barbtn', 'aria-label': label, onclick: fn }, glyph), $('#tray'));
const dockFirst = (name, art, fn) => {
  const b = el('button', { type: 'button', title: name, onclick: () => { click(); fn(); } });
  b.innerHTML = art; b.append(el('span', {}, name));
  extra(b, $('#dock'), $('#dock').firstChild);
};
const ROCKET = svg('<circle cx="16" cy="16" r="15" fill="#8a909c"/><path d="M16 5c6 4 7 11 4 17h-8C9 16 10 9 16 5z" fill="#fff"/><circle cx="16" cy="13" r="2.500" fill="#5b8def"/><path d="M12 19l-4 6 5-2zM20 19l4 6-5-2z" fill="#e8532f"/><path d="M14 23h4l-2 5z" fill="#ffb300"/>');

COMPUTERS[2014] = {
  ...COMPUTERS[2014],
  win: { desktop() { startScreen(); trayButton('Start screen', '▦', () => $('#start').click()); $('#startmenu').hidden = false; $('#start').setAttribute('aria-expanded', 'true'); } },
  mac: { desktop() { dockFirst('Launchpad', ROCKET, launchpad); barButton('Today and notifications', '☰', today14); if (!phone()) later(today14, 1500); } },
};
COMPUTERS[2019] = {
  ...COMPUTERS[2019],
  win: {
    desktop() {
      start10();
      const search = el('input', { type: 'search', className: 'search10', placeholder: 'Type here to search', 'aria-label': 'Search this computer', onkeydown: (e) => {
        if (e.key !== 'Enter') return;
        const hit = APPS.find(([, name]) => name.toLowerCase().includes(e.target.value.trim().toLowerCase()));
        if (hit && e.target.value.trim()) { e.target.value = ''; hit[2](); }
      } });
      extra(search, $('#taskbar'), $('#tasks'));
      trayButton('Action Center', '💬', actionCenter);
    },
  },
  mac: { apps() { return COMPUTERS[2019].apps().map(([icon, name, fn]) => (icon === 'stream' ? [icon, 'Music', music19] : [icon, name, fn])); }, desktop() { barButton('Screen Time', '⌛', screenTime); if (!phone()) later(screenTime, 2500); } },
};
