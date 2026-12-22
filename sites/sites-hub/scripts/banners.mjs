// Card banners: a small, redrawn piece of each site's real screen, built from that site's own data in this repo at build
// time, so a banner changes when the site's data does. Each is an inline SVG on a 400x250 canvas, in the site's own paper
// look (2px ink lines, Geist), and the colours come from classes in public/site.css, so light and dark follow the page.
// No inline style attributes (the CSP has no 'unsafe-inline'). A banner whose data is missing falls back to an empty frame.
import fs from 'node:fs';

const W = 400, H = 250;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const read = (f) => JSON.parse(fs.readFileSync(`../../${f}`, 'utf8'));
const t = (x, y, s, cls = 'b-t', anchor) => `<text x="${x}" y="${y}" class="${cls}"${anchor ? ` text-anchor="${anchor}"` : ''}>${esc(s)}</text>`;
const frame = (body) => `<svg class="banner__svg" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false"><rect class="b-bg" width="${W}" height="${H}"/>${body}</svg>`;

// Policy Receipts: the scorecard, "Where the N promises stand", with its status bar and counts (the current mayor's).
function receipts() {
  const dir = '../../sites/promise-tracker/data/politicians';
  const people = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => read(`sites/promise-tracker/data/politicians/${f}`));
  const now = people.reduce((a, p) => (p.termStart > a.termStart ? p : a));
  const items = now.items.filter((i) => i.section === 'platform' || i.section === 'promise');
  const rows = [['kept', 'Done', 'done'], ['in_progress', 'Working on it', 'working'], ['stalled', 'Stuck', 'stuck'], ['broken', 'Broken', 'broken'], ['not_started', 'Not started', 'none']]
    .map(([k, label, cls]) => ({ label, cls, n: items.filter((i) => i.status === k).length }));
  const total = items.length;
  let x = 24, bar = '';
  for (const r of rows) { const w = (r.n / total) * 352; bar += `<rect class="b-st-${r.cls}" x="${x.toFixed(1)}" y="62" width="${w.toFixed(1)}" height="14"/>`; x += w; }
  const list = rows.map((r, i) => {
    const y = 112 + i * 29;
    return `${t(24, y, r.label)}<rect class="b-track" x="190" y="${y - 10}" width="140" height="8" rx="4"/><rect class="b-st-${r.cls}" x="190" y="${y - 10}" width="${Math.max(4, (r.n / total) * 140).toFixed(1)}" height="8" rx="4"/>${t(376, y, String(r.n), 'b-t b-strong', 'end')}`;
  }).join('');
  return frame(`${t(24, 44, `Where the ${total} promises stand`, 'b-t b-head')}<clipPath id="b-rc"><rect x="24" y="62" width="352" height="14" rx="7"/></clipPath><g clip-path="url(#b-rc)">${bar}</g>${list}`);
}

// Wrap text into lines of at most n characters, on spaces.
const wrap = (s, n) => s.split(' ').reduce((ls, w) => { const l = ls[ls.length - 1]; if (l && (l + ' ' + w).length <= n) ls[ls.length - 1] = l + ' ' + w; else ls.push(w); return ls; }, []);

// NYC Trains: a saved stop as the site shows it: the station card and arrival rows with real route colours.
// The minutes are not live (the build never fetches the feeds), so the card says Sample times.
function nyctrains() {
  const routes = read('sites/nyc-trains/public/data/routes.json').routes;
  const station = read('sites/nyc-trains/public/data/stations.json').stations.find((s) => s.name === 'Times Sq-42 St');
  const pick = ['1', '7', 'N'].filter((r) => station.routes.includes(r)).map((id) => routes.find((r) => r.id === id && r.sys === 'subway'));
  const mins = [['Now', '4 min · 9 min'], ['2 min', '6 min · 11 min'], ['5 min', '13 min · 21 min']];
  const rows = pick.map((r, i) => {
    const y = 124 + i * 40;
    return `<circle cx="44" cy="${y - 5}" r="12" fill="#${r.color}"/><text x="44" y="${y}" class="b-t b-strong" fill="#${r.text}" text-anchor="middle">${esc(r.short)}</text>${t(66, y, r.name.split(' - ').pop(), 'b-t b-strong')}${t(366, y, mins[i][0], 'b-t b-strong', 'end')}${t(66, y + 18, `then ${mins[i][1]}`, 'b-t b-tiny b-muted')}`;
  }).join('');
  return frame(`<rect class="b-card" x="16" y="16" width="368" height="218" rx="4"/>${t(32, 46, station.name, 'b-t b-head')}${t(32, 74, 'Sample times', 'b-t b-small b-muted')}${t(32, 100, 'Uptown', 'b-t b-small b-strong')}${rows}`);
}

// Reelmap: the watch sheet's "Step by step" list, in the site's own words: the step strings are read from its
// src/shared/watch.ts (manualSteps) and filled in for Netflix in the United Kingdom, any VPN.
function reelmap() {
  const src = fs.readFileSync('../../sites/reelmap/src/shared/watch.ts', 'utf8');
  // The last list manualSteps returns is the normal path: connect, check, then search (the reopen step in between is too long to fit).
  const body = src.slice(src.indexOf('export function manualSteps'), src.indexOf('export const SYSTEM_VPN_STEPS'));
  const fill = (s) => s.replace(/\$\{app\}/g, 'your VPN app').replace(/\$\{countryName\}/g, 'the UK').replace(/\$\{serviceName\}/g, 'Netflix');
  const texts = (from) => [...from.matchAll(/`([^`]+)`/g)].map((m) => fill(m[1])).filter((s) => !s.includes('${'));
  const open = texts(body.match(/const open = .*/)?.[0] ?? '');
  const steps = [...texts(body.slice(body.lastIndexOf('return ['))), ...open];
  if (steps.length < 3) throw new Error('reelmap steps not found');
  let y = 100;
  const list = steps.slice(0, 3).map((s, i) => {
    const lines = wrap(s, 34).slice(0, 2);
    const out = `<circle class="b-accent" cx="42" cy="${y - 5}" r="12"/>${t(42, y, String(i + 1), 'b-t b-small b-strong b-on-accent', 'middle')}${lines.map((l, j) => t(66, y + j * 19, l)).join('')}`;
    y += lines.length * 19 + 12;
    return out;
  }).join('');
  return frame(`<rect class="b-card" x="16" y="16" width="368" height="218" rx="4"/>${t(32, 46, 'Step by step', 'b-t b-head')}${t(32, 68, 'Netflix in the UK', 'b-t b-small b-muted')}${list}`);
}

// Manuals: the search box with a model typed in, and the result it finds, with the clean file name the site saves it as.
async function manuals() {
  const { manualFilename, formatBytes } = await import('../../manuals/src/lib/names.js');
  const all = fs.readdirSync('../../sites/manuals/data/catalog').filter((f) => f.endsWith('.json')).flatMap((f) => read(`sites/manuals/data/catalog/${f}`));
  const d = all.find((x) => x.brand === 'Bose' && x.model === 'SoundLink Flex');
  const doc = d.docs.find((x) => x.type === 'user-manual') || d.docs[0];
  const file = manualFilename({ brand: d.brand, model: d.model, type: doc.type, lang: doc.lang });
  return frame(`<rect class="b-field" x="24" y="24" width="352" height="44" rx="4"/><circle class="b-line" cx="46" cy="44" r="7"/><path class="b-line" d="M51 49l6 6"/>${t(66, 52, d.model)}<rect class="b-red" x="24" y="80" width="352" height="40" rx="4"/>${t(200, 106, 'Find manual', 'b-t b-strong b-on-red', 'middle')}<rect class="b-card" x="24" y="136" width="352" height="96" rx="6"/>${t(40, 166, `${d.brand} ${d.model}`, 'b-t b-strong')}${t(40, 190, `${doc.title}, ${formatBytes(doc.bytes)}`, 'b-t b-muted')}<rect class="b-tag" x="40" y="200" width="320" height="24" rx="3"/>${t(50, 217, file, 'b-t b-small')}`);
}

// Game Night: the first three games on its shelf, as their real cover tiles (colour, ink, mark and player count).
function gamenight(listed) {
  const js = fs.readFileSync('../../games/hub/public/games.js', 'utf8');
  const blocks = js.split(/\n  \{\n/).slice(1);
  const games = blocks.map((b) => ({
    id: /id: "([^"]+)"/.exec(b)?.[1], visible: /visible: true/.test(b), kind: /kind: "([a-z]+)"/.exec(b)?.[1],
    name: /name: "([^"]+)"/.exec(b)?.[1], players: /players: "([0-9]+(?:-[0-9]+|\+)?)/.exec(b)?.[1],
    color: /color: "(#[0-9A-Fa-f]{6})"/.exec(b)?.[1], ink: /ink: "(#[0-9A-Fa-f]{6})"/.exec(b)?.[1], mark: /mark: '([^']*)'/.exec(b)?.[1],
  })).filter((g) => g.visible && g.kind === 'game' && listed(g.id) && g.color && g.ink && g.mark).slice(0, 3);
  const tiles = games.map((g, i) => {
    const x = 18 + i * 126;
    const mark = g.mark.replace(/ style="fill:var\(--c\)"/g, ` fill="${g.color}"`);
    const name = wrap(g.name, 9).slice(0, 2).map((l, j) => `<text x="${x + 14}" y="${150 + j * 21}" class="b-t b-strong" fill="${g.ink}">${esc(l)}</text>`).join('');
    const pw = 16 + 9 * g.players.length;
    return `<rect x="${x}" y="20" width="114" height="210" rx="4" fill="${g.color}"/><g transform="translate(${x + 14} 36) scale(1.5)" fill="${g.ink}">${mark}</g>${name}<rect x="${x + 14}" y="194" width="${pw}" height="22" rx="3" fill="none" stroke="${g.ink}" stroke-width="1.5"/><text x="${x + 14 + pw / 2}" y="210" class="b-t b-small" fill="${g.ink}" text-anchor="middle">${esc(g.players)}</text>`;
  }).join('');
  return frame(tiles);
}

// Power: its home screen, the three section buttons and the teal intro panel, with the plant count and check date from its data.
function power() {
  const d = read('sites/power/public/data/inputs.json');
  const n = Object.keys(d.cases).length;
  const day = new Date(`${d.checked}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const btn = (x, w, label) => `<rect class="b-field" x="${x}" y="20" width="${w}" height="38" rx="4"/>${t(x + w / 2, 44, label, 'b-t b-small', 'middle')}`;
  return frame(`${btn(20, 112, 'Cost to build')}${btn(140, 112, 'How it works')}${btn(260, 120, 'Prices')}<rect class="b-teal" x="20" y="74" width="360" height="156" rx="4"/>${t(40, 116, 'Power', 'b-t b-big b-on-teal')}${t(40, 148, 'What new power plants cost to build,', 'b-t b-strong b-on-teal')}${t(40, 170, 'with a source for every number.', 'b-t b-strong b-on-teal')}${t(40, 206, `${n} plant types, checked ${day}`, 'b-t b-on-teal')}`);
}

// Battles: the opening of its home page, Cannae as a floor mosaic laid tile by tile, with the button that plays it.
async function battles() {
  const { BATTLES } = await import('../../battles/battles.mjs');
  const first = BATTLES.find((b) => b.ready);
  const tiles = (colour, at) => `<path fill="${colour}" d="${at.map(([x, y]) => `M${x} ${y}h8v8h-8z`).join('')}"/>`;
  const rows = (x, y, across, down) => Array.from({ length: across * down }, (_, i) => [x + (i % across) * 11, y + Math.floor(i / across) * 11]);
  // Rome stands in a deep block; Carthage faces it in a crescent that bulges forward.
  const crescent = Array.from({ length: 19 }, (_, i) => [96 + i * 14, Math.round(150 - 30 * Math.sin((Math.PI * i) / 18))]);
  const border = Array.from({ length: 26 }, (_, i) => [22 + i * 14, 22]);
  // The ground is rows of laid stones: one dashed line each, so the whole floor costs a few hundred bytes.
  const floor = Array.from({ length: 19 }, (_, i) => `M${i % 2 ? 10 : 16} ${32 + i * 11}H384`).join('');
  return frame(`<rect fill="#a8966c" x="16" y="16" width="368" height="218" rx="4"/><path fill="none" stroke="#cfbd93" stroke-width="9" stroke-dasharray="9 2" d="${floor}"/><rect fill="#a8966c" x="10" y="16" width="6" height="218"/>${tiles('#3b2f26', border)}<path fill="none" stroke="#2f6f78" stroke-width="24" d="M50 34C92 90 30 150 66 232"/><path fill="none" stroke="#cfbd93" stroke-width="24" stroke-dasharray="2 9" opacity=".35" d="M50 34C92 90 30 150 66 232"/>${tiles('#9e3b2a', rows(153, 62, 9, 4))}${tiles('#4a3760', crescent)}${tiles('#4a3760', [...rows(100, 160, 3, 2), ...rows(300, 160, 3, 2)])}<rect class="b-red" x="196" y="188" width="176" height="34" rx="4"/>${t(284, 210, `Watch ${first.name}, ${first.year}`, 'b-t b-small b-strong b-on-red', 'middle')}`);
}

export async function banners({ listedGame = () => true } = {}) {
  const out = {};
  const safe = async (k, f) => { try { out[k] = await f(); } catch (e) { if (process.env.BANNER_DEBUG) console.error(k, e); out[k] = frame(""); } };
  await safe('receipts', receipts);
  await safe('nyctrains', nyctrains);
  await safe('reelmap', reelmap);
  await safe('manuals', manuals);
  await safe('gamenight', () => gamenight(listedGame));
  await safe('power', power);
  await safe('battles', battles);
  return out;
}
export { frame, t as text };
