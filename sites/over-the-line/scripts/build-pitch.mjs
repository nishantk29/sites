// Where every regular of 2017/18 touched the ball and took their shots, from the one season of positions that is free to publish
// (Wyscout, CC BY 4.0, Pappalardo and others 2019). That season is over, so this runs once and its output is committed.
//   node scripts/build-pitch.mjs <folder with events_England.json, players.json, teams.json, matches_England.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), src = process.argv[2], data = join(here, '../public/data');
const read = (f) => JSON.parse(readFileSync(join(src, f), 'utf8'));
const league = JSON.parse(readFileSync(join(data, 'league.json'), 'utf8')), people = JSON.parse(readFileSync(join(data, 'people.json'), 'utf8'));
export const COLS = 12, ROWS = 8;
const S = 2017;
const plain = (s) => JSON.parse(`"${s.replace(/"/g, '\\"')}"`).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ø/g, 'o').replace(/ı/g, 'i').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/ +/g, ' ').trim();

const clubOf = new Map(read('teams.json').map((t) => [t.wyId, league.teams.findIndex((x) => x.startsWith(plainClub(t.name)))]));
function plainClub(n) { return { 'AFC Bournemouth': 'Bournemouth', 'Brighton & Hove Albion': 'Brighton' }[n] || n; }
const who = new Map(read('players.json').map((p) => [p.wyId, p]));
const squad = people.players.map((p, id) => ({ id, p })).filter(({ p }) => (p.s || []).some((s) => s[0] === S));
const touch = new Map(), shots = new Map(), teamTouch = {}, onBall = new Set([8, 10, 3, 7]);
for (const e of read('events_England.json')) {
  if (!e.playerId || !(onBall.has(e.eventId) || e.subEventId === 11) || !e.positions.length) continue;
  const t = clubOf.get(e.teamId), key = `${t}|${e.playerId}`, { x, y } = e.positions[0];
  const cell = Math.min(COLS - 1, Math.floor((x / 100) * COLS)) + COLS * Math.min(ROWS - 1, Math.floor((y / 100) * ROWS));
  (touch.get(key) || touch.set(key, Array(COLS * ROWS).fill(0)).get(key))[cell]++;
  (teamTouch[t] ||= Array(COLS * ROWS).fill(0))[cell]++;
  if (e.eventId === 10 || e.subEventId === 33 || e.subEventId === 35) {
    if (!shots.has(key)) shots.set(key, []);
    shots.get(key).push(x, y, e.tags.some((g) => g.id === 101) ? 1 : 0);
  }
}
const men = [], missed = [];
for (const [key, grid] of touch) {
  const [t, wy] = key.split('|').map(Number), n = grid.reduce((a, b) => a + b, 0), p = who.get(wy);
  if (n < 350) continue;
  const names = [p.shortName, p.firstName, p.middleName, p.lastName].flatMap((s) => plain(s || '').split(' ')).filter((w) => w.length > 2);
  const score = ({ p: q }) => plain(q.n).split(' ').filter((w) => names.includes(w)).length / plain(q.n).split(' ').length;
  const best = squad.filter(({ p: q }) => q.s.some((s) => s[0] === S && s[1] === t)).map((q) => [score(q), q]).sort((a, b) => b[0] - a[0]);
  if (!best.length || best[0][0] < 0.5 || (best[1] && best[1][0] === best[0][0])) { missed.push(`${plain(p.shortName)} (${league.teams[t]}, ${n})`); continue; }
  men.push([best[0][1].id, t, grid, shots.get(key) || []]);
}
men.sort((a, b) => a[0] - b[0]);
// ids in people.json can move when it is rebuilt, so players are kept by name here
const out = { season: S, cols: COLS, rows: ROWS, players: men.map(([id, t, g, s]) => [people.players[id].n, league.teams[t], g, s]), teams: Object.entries(teamTouch).map(([t, g]) => [league.teams[t], g]) };
const text = JSON.stringify(out);
writeFileSync(join(data, 'pitch.json'), text);
console.log(men.length, 'players', Math.round(text.length / 1024), 'KB; goals', men.reduce((n, m) => n + m[3].filter((_, i) => i % 3 === 2).reduce((a, b) => a + b, 0), 0), 'missed:', missed.join('; '));
