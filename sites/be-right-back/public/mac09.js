// The 2009 Mac: graphite windows, a glass dock and Cover Flow, drawn from how it looked. Every drawing is ours.
const GEL = {
  finder: AQUA.finder, compass: AQUA.compass, itunes: AQUA.itunes, trash: AQUA.trash,
  drive: AQUA.drive,
  ipod: big('<rect x="11" y="3" width="26" height="42" rx="6" fill="#d5dae2" stroke="#6b7280"/><rect x="15" y="7" width="18" height="15" rx="2" fill="#3c6fb8"/><circle cx="24" cy="33" r="9" fill="#fff" stroke="#8b919c"/><circle cx="24" cy="33" r="3.500" fill="#d5dae2"/>'),
  glass: svg('<circle cx="13" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="3"/><path d="M19 19l9 9" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/>'),
};
ICON.finder09 = GEL.finder;
ICON.trash09 = GEL.trash;
ICON.safari09 = GEL.compass;

// Album covers, painted rather than copied: two colours and a shape each.
const SLEEVES = [['#ff3d8b', '#3d1e8a'], ['#1c1c1c', '#c81e3a'], ['#ffb300', '#c2185b'], ['#1565c0', '#80deea'], ['#f5d0a9', '#b0603c'], ['#263238', '#8d6e63'], ['#ff7043', '#6a1b9a'], ['#37474f', '#ffd54f']];
const sleeve = (i) => {
  const [a, b] = SLEEVES[i];
  const shapes = ['<circle cx="24" cy="24" r="13"/>', '<path d="M8 40L24 8l16 32z"/>', '<path d="M4 30c10-18 30-18 40 0z"/>', '<path d="M10 10h28v28H10z"/>'];
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" fill="${a}"/><g fill="${b}" opacity=".85">${shapes[i % 4]}</g><circle cx="${12 + (i * 7) % 26}" cy="13" r="4" fill="#fff" opacity=".8"/></svg>`;
};

// Cover Flow: the chosen sleeve faces you, the others lean away on each side.
function coverFlow() {
  let at = 2;
  const stage = el('div', { className: 'flow' }), name = el('b', {}), by = el('span', {});
  const hear = el('a', { target: '_blank', rel: 'noopener', className: 'link' }, 'hear it on YouTube');
  const covers = SONGS_2009.map(([title], i) => { const b = el('button', { type: 'button', 'aria-label': title, onclick: () => go(i) }); b.innerHTML = sleeve(i); return b; });
  stage.append(...covers);
  function go(i) {
    at = (i + covers.length) % covers.length;
    covers.forEach((b, k) => {
      const d = k - at, side = Math.sign(d);
      b.style.transform = d ? `translateX(${side * (58 + Math.abs(d) * 24)}px) rotateY(${-side * 62}deg) scale(.8)` : 'none';
      b.style.zIndex = 20 - Math.abs(d);
      b.hidden = Math.abs(d) > 4;
      b.setAttribute('aria-current', String(!d));
      b.tabIndex = d ? -1 : 0;
    });
    const [title, artist] = SONGS_2009[at];
    name.textContent = title; by.textContent = artist;
    hear.href = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} ${artist}`)}`;
  }
  go(at);
  let from = null;
  stage.addEventListener('touchstart', (e) => { from = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    const moved = from === null ? 0 : e.changedTouches[0].clientX - from;
    from = null;
    if (Math.abs(moved) > 30) { e.preventDefault(); go(at - Math.sign(moved) * Math.max(1, Math.round(Math.abs(moved) / 60))); }
  });
  const step = (label, aria, n) => el('button', { type: 'button', 'aria-label': aria, onclick: () => go(at + n) }, label);
  return el('div', { className: 'coverflow' }, stage, el('div', { className: 'flowbar' }, step('◀', 'Previous cover', -1), el('p', {}, name, by, hear), step('▶', 'Next cover', 1)));
}

function finder09() {
  const side = [['DEVICES', [['drive', 'Macintosh HD', help2009], ['ipod', 'Sam’s iPod', itunes]]], ['PLACES', [['finder', 'me', photos2009], ['itunes', 'Music', itunes]]], ['SEARCH FOR', [['glass', 'Today', mail2009], ['glass', 'All Movies', youtube]]]];
  const list = el('ul', { className: 'side' }, ...side.flatMap(([head, rows]) => [el('li', { className: 'head' }, head), ...rows.map(([icon, name, fn]) => {
    const b = el('button', { type: 'button', onclick: () => { click(); fn(); } }); b.innerHTML = own(GEL[icon]); b.append(name);
    return el('li', { className: name === 'Music' ? 'on' : '' }, b);
  })]));
  const files = [['Photos from the farewell', photos2009], ['College essay FINAL (3)', help2009], ['iTunes', itunes]];
  const rows = el('ul', { className: 'pane files', tabIndex: 0, 'aria-label': 'Files' }, ...files.map(([name, fn]) => el('li', {}, el('button', { type: 'button', onclick: fn }, el('span', {}, name), el('span', { className: 'when' }, 'Today, 9:12 PM')))));
  makeWindow('finder09', 'Music', 'finder09',
    (W, H) => (phone() ? [4, 12, W - 8, Math.min(470, H - 16)] : [Math.max(14, W / 2 - 560), 60, 680, Math.min(490, H - 70)]), 'finder finder9',
    el('div', { className: 'ftools', 'aria-hidden': 'true' }, el('span', { className: 'seg' }, el('i', {}, '◀'), el('i', {}, '▶')), el('span', { className: 'seg' }, el('i', {}, '▦'), el('i', {}, '≡'), el('i', {}, '▥'), el('i', { className: 'on' }, '◫')), el('span', { className: 'seg' }, el('i', {}, '👁')), el('span', { className: 'find' }, '⌕')),
    el('div', { className: 'fbody' }, list, el('div', { className: 'fmain' }, coverFlow(), rows)),
    el('div', { className: 'status' }, `${files.length} items, 52.18 GB available`));
}

// Spotlight: type, and the Mac finds it.
function spotlight() {
  const out = el('ul', { className: 'hits' });
  const show = (q) => out.replaceChildren(...APPS.filter(([, name]) => name.toLowerCase().includes(q.toLowerCase())).map(([icon, name, fn]) => {
    const b = el('button', { type: 'button', onclick: () => { close('spot'); fn(); } }); b.innerHTML = own(ICON[icon]); b.append(el('span', {}, name)); return el('li', {}, b);
  }));
  show('');
  makeWindow('spot', 'Spotlight', 'finder09', (W) => (phone() ? [30, 8, W - 36] : [W - 332, 4, 320]), 'spot',
    el('input', { type: 'search', placeholder: 'Spotlight', 'aria-label': 'Search this Mac', oninput: (e) => show(e.target.value) }), out);
}

COMPUTERS[2009] = {
  ...COMPUTERS[2009],
  mac: {
    apps() {
      const keep = COMPUTERS[2009].apps().map(([icon, name, fn]) => (icon === 'ipod' ? ['ipod', 'iTunes', fn] : [icon, name, fn]));
      return [['finder09', 'Finder', finder09], ...keep.filter(([i]) => i === 'web').map(([, name, fn]) => ['safari09', name, fn]), ...keep.filter(([i]) => i !== 'web'), ['trash09', 'Trash', bin]];
    },
    start() {
      finder09();
      if (!phone()) {
        later(() => {
          facebook();
          // Beside the Finder rather than on top of it.
          const feed = open.get('fb').node;
          feed.style.left = `${Math.max(feed.offsetLeft, Math.min(innerWidth - feed.offsetWidth - 120, open.get('finder09').node.offsetLeft + 560))}px`;
        }, 700);
      }
      later(() => { signedIn(); toast('Sam is online', 'and wants help with a fence.'); }, 2500);
      later(() => { message(); toast('BBM', 'Sam: PING!!!'); }, 7000);
    },
    desktop() {
      const drives = el('ul', { className: 'extra drives' }, ...[['drive', 'Macintosh HD', finder09], ['ipod', 'Sam’s iPod', itunes]].map(([icon, name, fn]) => {
        const b = el('button', { type: 'button', onclick: fn }); b.innerHTML = own(GEL[icon]); b.append(el('span', {}, name)); return el('li', {}, b);
      }));
      $('#desk').insertBefore(drives, $('#windows'));
      const spot = el('button', { type: 'button', className: 'extra spotbtn', 'aria-label': 'Spotlight', onclick: spotlight });
      spot.innerHTML = GEL.glass;
      $('#macbar .right').append(spot);
    },
    login() {
      $('.hello').textContent = 'Family Mac';
      $('#login small').textContent = 'Tap your name to log in';
    },
  },
};
