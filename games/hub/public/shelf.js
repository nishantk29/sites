// Hub logic, shared by the page (app.js) and the no-JavaScript prerender (scripts/prerender-games.mjs).
// Pure functions only: no DOM, no network. Classic script; tests load it with node:vm.
(() => {
  'use strict';
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

  // Words for the ids games.js uses (situations and styles). The sheet prints them; there is no filter on them any more.
  const LABEL = {
    'living-room': 'Living room', 'road-trip': 'Road trip', dinner: 'Dinner', 'big-group': 'Big group',
    'one-phone': 'One phone', 'own-phones': "Everyone's own phone", 'secret-roles': 'Secret roles', 'no-setup': 'No setup',
  };

  // Collections (owner, 2026-12-21): the hub is shelves, not one long list. Ids only, so a games.js change merges cleanly.
  // A visible entry that no collection names lands on "More games" (games) or "Helpers" (helper tools), so a newly unlocked
  // game always shows. test/collections.test.js checks that every visible entry sits on exactly one shelf.
  const COLLECTIONS = [
    { id: 'party', title: 'Party games', blurb: "For the whole room, on one phone passed round or everyone's own.", ids: ['mafia', 'imposter', 'odd', 'clue', 'bluff', 'lastletter'] },
    { id: 'cards', title: 'Card table', blurb: 'Play the computer, or pass the phone.', ids: ['gin-rummy', 'hearts', 'spades', 'cribbage', 'eightswild', 'propertydeal'] },
    { id: 'daily', title: 'Daily puzzles', blurb: 'A new puzzle every day, for one.', ids: ['fourgroups', 'whodunit', 'numberpath', 'wordladder', 'breaker'] },
  ];
  // Puzzles with a puzzle of the day; the rest of the daily set (Code Breaker) deals a new code each game.
  const DAILY = ['fourgroups', 'whodunit', 'numberpath', 'wordladder'];
  // Games that only run in an online room (a Durable Object), so they need a connection. Both are hidden today.
  const ROOM_ONLY = ['quest', 'gilded'];

  const isGame = (g) => g.kind === 'game';
  const gamesOf = (list) => list.filter(isGame);
  const helpersOf = (list) => list.filter((g) => g.kind === 'helper');

  // The quick filter: how many of you are there. A game fits a bucket when its player range overlaps it.
  const PLAYERS = [
    { id: 'any', label: 'Any' },
    { id: '1', label: '1', lo: 1, hi: 1 },
    { id: '2', label: '2', lo: 2, hi: 2 },
    { id: '3-4', label: '3-4', lo: 3, hi: 4 },
    { id: '5+', label: '5+', lo: 5, hi: Infinity },
  ];
  function fits(g, bucket) {
    const b = PLAYERS.find((p) => p.id === bucket);
    if (!b || b.id === 'any') return true;
    return g.min <= b.hi && (g.max == null || g.max >= b.lo);
  }

  // The collections with their visible entries, in collection order, then the leftovers. Empty shelves are dropped.
  function shelves(visible) {
    const named = new Set(COLLECTIONS.flatMap((c) => c.ids));
    const byId = Object.fromEntries(visible.map((g) => [g.id, g]));
    const out = COLLECTIONS.map((c) => ({ id: c.id, title: c.title, blurb: c.blurb, games: c.ids.map((id) => byId[id]).filter((g) => g && isGame(g)) }));
    out.push({ id: 'more', title: 'More games', blurb: '', games: gamesOf(visible).filter((g) => !named.has(g.id)) });
    return out.filter((s) => s.games.length);
  }

  // "2-6 players", "5+ players", "1 player": one form for every tile, from the numbers (games.js wording varies).
  function playersShort(g) {
    if (g.max == null) return `${g.min}+ players`;
    if (g.min === g.max) return `${g.min} ${g.min === 1 ? 'player' : 'players'}`;
    return `${g.min}-${g.max} players`;
  }
  function howPlayed(g) {
    const one = g.styles.includes('one-phone'), own = g.styles.includes('own-phones');
    if (one && own) return "One phone or everyone's own";
    return one ? 'One phone' : own ? "Everyone's own phone" : 'Phone and a deck of cards';
  }
  const worksOffline = (g) => !ROOM_ONLY.includes(g.id);
  const isDaily = (g) => DAILY.includes(g.id);
  const note = (g) => (isDaily(g) ? "Today's puzzle" : g.id === 'breaker' ? 'A new code every game' : playersShort(g));

  // ---- colour: every cover sits in one lightness band, so a bright mint and a deep red read as equals (owner, 2026-12-21:
  // "orange muddy vs bright mint"). The hue stays the game's own; only lightness and the loudest chroma move. OKLab.
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
  function toLab(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }
  function fromLab([L, A, B]) {
    const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
    const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0004196086 * l - 0.7034186147 * m + 1.707614701 * s];
    return '#' + rgb.map((c) => Math.round(Math.min(1, Math.max(0, gam(Math.min(1, Math.max(0, c))))) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  const BAND = { light: { lo: 0.7, hi: 0.78, c: 0.11 }, dark: { lo: 0.5, hi: 0.57, c: 0.1 } };
  function tone(hex, mode) {
    const b = BAND[mode];
    const [L, A, B] = toLab(hex);
    const C = Math.hypot(A, B), k = C > b.c ? b.c / C : 1;
    return fromLab([Math.min(b.hi, Math.max(b.lo, L)), A * k, B * k]);
  }
  const lum = (h) => { const c = [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const INK = '#1B1A17', CREAM = '#FBF6EC';
  // The mark on a cover is ink in light and cream in dark, the same on every cover; it switches only where that would fall
  // under 3:1 (the graphics minimum), and then to whichever reads better.
  const inkOn = (c, mode = 'light') => {
    const want = mode === 'dark' ? CREAM : INK;
    if (ratio(c, want) >= 3) return want;
    return ratio(c, INK) >= ratio(c, CREAM) ? INK : CREAM;
  };
  // The four custom properties a cover reads: --cl/--tl in light, --cd/--td in dark (styles.css picks one pair as --c/--t).
  function paint(g) {
    const cl = tone(g.color, 'light'), cd = tone(g.color, 'dark');
    return `--cl:${cl};--tl:${inkOn(cl)};--cd:${cd};--td:${inkOn(cd, 'dark')}`;
  }

  // Games with a picture of their own (tools/art). A game without one yet shows its flat mark in its colour.
  const ART = ['mafia', 'imposter', 'odd', 'clue', 'bluff', 'lastletter', 'gin-rummy', 'hearts', 'spades', 'cribbage', 'eightswild', 'propertydeal', 'fourgroups', 'whodunit', 'numberpath', 'wordladder', 'breaker', 'brass'];
  const picture = (g) => (ART.includes(g.id)
    ? `<img class="art" src="/art/${esc(g.id)}.webp" alt="" width="400" height="320" decoding="async">`
    : `<svg class="mark" viewBox="0 0 48 48" focusable="false">${g.mark}</svg>`);
  const cover = (g, cls = '') => `<span class="cover${cls}${ART.includes(g.id) ? '' : ' cover--mark'}" aria-hidden="true">${picture(g)}</span>`;

  // One tile, for every game and helper tool: a link to the game (so the page works without JavaScript; app.js opens the
  // details sheet instead), the game's picture, the name, one note and "Works offline".
  function tile(g, row = false) {
    const off = worksOffline(g) ? '<span class="off">Works offline</span>' : '';
    return `<li class="item"><a class="box${row ? ' box--row' : ''}" href="${esc(g.href)}" data-id="${esc(g.id)}" style="${paint(g)}">` +
      cover(g) +
      `<span class="cap"><span class="name">${esc(g.name)}</span><span class="note">${esc(g.kicker || note(g))}</span>${off}</span>` +
      '</a></li>';
  }

  // A shelf: a heading and a list that scrolls sideways on a phone (scroll-snap) and lays out flat on a laptop.
  function shelf(s) {
    const row = s.id === 'daily' || s.id === 'helpers'; // compact sets: rows, not big covers
    return `<section class="shelf-sec" data-shelf="${esc(s.id)}" aria-labelledby="sh-${esc(s.id)}">` +
      `<div class="shelf-head"><h2 class="shelf-title" id="sh-${esc(s.id)}">${esc(s.title)}</h2>${s.blurb ? `<p class="shelf-blurb">${esc(s.blurb)}</p>` : ''}</div>` +
      `<ul class="shelf${row ? ' shelf--rows' : ''}" aria-labelledby="sh-${esc(s.id)}">${s.games.map((g) => tile(g, row)).join('')}</ul></section>`;
  }

  // Tonight's pick: one game a day, the same for everyone that day, from the games that fit the players chosen. Daily puzzles
  // only when nothing else fits (one player). `day` is a whole-day number; `turn` steps on with "Another pick".
  function tonight(visible, bucket, day, turn = 0) {
    const fit = gamesOf(visible).filter((g) => fits(g, bucket));
    const social = fit.filter((g) => !COLLECTIONS[2].ids.includes(g.id));
    const list = social.length ? social : fit;
    if (!list.length) return null;
    const i = (((day + turn) % list.length) + list.length) % list.length;
    return list[i];
  }
  const facts = (g) => [playersShort(g), howPlayed(g), worksOffline(g) ? 'Works offline' : 'Needs a connection'];

  // The hero card. The Play link is the page's one filled primary.
  function hero(g, title = "Tonight's pick") {
    return `<div class="pick" data-id="${esc(g.id)}" style="${paint(g)}">` + cover(g, ' cover--hero') +
      `<div class="pick-body"><div class="pick-top"><p class="pick-kicker" id="pick-kicker">${esc(title)}</p>` +
      '<button class="f-btn f-btn--secondary pick-next" id="pick-next" type="button" hidden>Another pick</button></div>' +
      `<h2 class="pick-name">${esc(g.name)}</h2><p class="pick-tag">${esc(g.tag)}</p>` +
      `<ul class="facts">${facts(g).map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` +
      `<div class="pick-actions"><a class="f-btn f-btn--primary" id="pick-play" href="${esc(g.href)}">Play</a>` +
      '<button class="f-btn f-btn--secondary" id="pick-info" type="button" hidden>Details</button></div></div></div>';
  }

  // The details sheet's body (app.js puts it in the dialog). Play is a link, so it opens the game like the tile did.
  function details(g) {
    const where = (g.situations || []).map((s, i) => (i ? LABEL[s].toLowerCase() : LABEL[s])).filter(Boolean).join(', ');
    const rows = [['Players', playersShort(g)], ["How it's played", howPlayed(g)], ['Good for', where], ['Offline', worksOffline(g) ? 'Works offline' : 'Needs a connection']].filter((r) => r[1]);
    return `<div class="sheet-cover" style="${paint(g)}">${cover(g, ' cover--sheet')}</div>` +
      `<h2 class="f-sheet__title" id="sheet-title">${esc(g.name)}</h2>` +
      (g.kicker ? `<p class="sheet-kicker">${esc(g.kicker)}</p>` : '') +
      `<p class="sheet-about">${esc(g.about)}</p>` +
      `<dl class="sheet-facts">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` +
      `<div class="sheet-actions"><a class="f-btn f-btn--primary" href="${esc(g.href)}" data-play="${esc(g.id)}">Play</a>` +
      `<a class="f-btn f-btn--secondary" href="${esc(g.href)}/help">How to play</a></div>`;
  }

  const api = { ART, LABEL, COLLECTIONS, DAILY, ROOM_ONLY, PLAYERS, isGame, gamesOf, helpersOf, fits, shelves, playersShort, howPlayed, worksOffline, isDaily, note, tone, inkOn, ratio, paint, tile, shelf, tonight, facts, hero, details, esc };
  if (typeof window !== 'undefined') window.gnShelf = api;
})();
