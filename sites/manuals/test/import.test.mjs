import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clean } from '../import/clean.mjs';
import { group } from '../import/group.mjs';
import { items, query } from '../import/adapters/internet-archive.mjs';
import { BRANDS } from '../import/brands.mjs';
import { elsewhere, bestPlace } from '../src/lib/elsewhere.js';

const read = (title) => {
  const c = clean({ title });
  return c && [c.brand, c.model, c.type, c.kind];
};

// Titles seen in the Internet Archive's Manual Library on 2026-12-22.
test('real titles give brand, model, device type and kind', () => {
  const cases = {
    'Roland Drums TR-808 user manual': ['Roland', 'TR-808', 'Audio and DJ', 'user-manual'],
    'Roland: Roland TR 808 Service Manual': ['Roland', 'TR 808', 'Audio and DJ', 'service-manual'],
    'Cisco Systems Switch SFS 3012 User Guide': ['Cisco', 'SFS 3012', 'Computers and printers', 'user-manual'],
    'Radio Shack PDAs & Smartphones 96K User Guide': ['RadioShack', '96K', 'Phones and tablets', 'user-manual'],
    'Lenoxx Electronics Clock Radio CR-776 User Guide': ['Lenoxx', 'CR-776', 'Audio and DJ', 'user-manual'],
    'Yamaha Corporation Yamaha XMAX 400 User Manual': ['Yamaha', 'XMAX 400', 'Everything else', 'user-manual'],
    'Sony Radio Cassette Corder CFS W 404 User Manual': null,
    'Samsung DV330AEW Tech Sheet': ['Samsung', 'DV330AEW', 'Everything else', 'service-manual'],
    'LG WD-S8010(0~9)/N8010(0~9)/T8010(0~9)washing machine Manual': ['LG', 'WD-S8010', 'Kitchen and laundry', 'user-manual'],
    'LG washing machineWD-A1226ED Manual': ['LG', 'WD-A1226ED', 'Kitchen and laundry', 'user-manual'],
    'LG Electronics LG Washing Machine WD(M)-10220(5)FD user manual': ['LG', 'WD-10220FD', 'Kitchen and laundry', 'user-manual'],
    'LG Electronics WM2688H*MA user manual': ['LG', 'WM2688H', 'Everything else', 'user-manual'],
    'LG Electronics Washer 3828ER3052K User Guide': null,
    'HONDA HS521 OWNER\'S MANUAL': null,
    'Husqvarna Viking Optima 600 Series - Spare parts list': null,
    'Shure SM58 Microphone User Guide': ['Shure', 'SM58', 'Audio and DJ', 'user-manual'],
  };
  for (const [title, want] of Object.entries(cases)) assert.deepEqual(read(title), want, title);
});

test('a manual that names several models is listed under each', () => {
  const { products } = group([{ source: 'internet-archive', title: 'LG washing machine XQB50-W3MT XQB60-W3TT XQB70-W3TT Manual', url: 'https://a/1' }]);
  assert.deepEqual(products.map((p) => p.model), ['XQB50-W3MT', 'XQB60-W3TT', 'XQB70-W3TT']);
});

test('junk and titles we cannot place are dropped', () => {
  for (const title of ['How To Get The Women You Desire In To Bed', 'How to use', 'kohler_108799-2-A', 'Anche le formiche nel loro piccolo si incazzano'])
    assert.equal(clean({ title }), null, title);
});

test('one entry per product, its manuals together, without copies', () => {
  const doc = (title, url) => ({ source: 'internet-archive', title, url });
  const { products, dropped } = group([
    doc('Roland TR-808 Service Notes', 'https://a/1'),
    doc("Roland TR-808 Owner's Manual", 'https://a/2'),
    doc('Roland Drums TR-808 User Guide', 'https://a/3'),
    doc('How to use', 'https://a/4'),
  ]);
  assert.equal(dropped, 1);
  assert.equal(products.length, 1);
  assert.equal(products[0].type, 'Audio and DJ');
  assert.deepEqual(products[0].docs.map((d) => d.url), ['https://a/2', 'https://a/1']);
});

test('the Internet Archive adapter pages through the results and stops at the limit', async () => {
  const doc = (i) => ({ identifier: i === 0 ? 'a b' : `d${i}`, title: `Sony X${i} manual` });
  const asked = [];
  const fetchFn = async (url) => {
    asked.push(new URL(url));
    const start = (asked.length - 1) * 1000;
    return { ok: true, json: async () => ({ response: { docs: Array.from({ length: 1000 }, (_, i) => doc(start + i)) } }) };
  };
  const out = [];
  for await (const item of items(BRANDS[2], { limit: 1001, fetchFn })) out.push(item);
  assert.equal(out.length, 1001);
  assert.equal(out[0].embed, 'https://archive.org/embed/a%20b');
  assert.deepEqual(asked.map((u) => u.searchParams.get('page')), ['1', '2']);
  assert.match(query(BRANDS[2]), /-subject:manualzilla/);
});

test('links to other archives are always there, and carry the search where they can', () => {
  assert.ok(elsewhere().length >= 6);
  assert.ok(elsewhere().every((s) => !s.carriesSearch));
  assert.equal(elsewhere().at(-1).url, 'https://fmhy.net/');
  assert.ok(!elsewhere('sony wh-1000xm5').some((s) => s.url.includes('fmhy')), 'not offered for a search');
  const ia = elsewhere('sony wh-1000xm5 & co')[0];
  assert.equal(ia.url, 'https://archive.org/search?query=sony%20wh-1000xm5%20%26%20co');
});

test('a field we do not index is sent to the best place for it', () => {
  assert.equal(bestPlace('2019 chevrolet cobalt').url, 'https://www.chevrolet.com/support/vehicle/manuals-guides');
  assert.equal(bestPlace('lego 42100').name, 'LEGO building instructions');
  assert.equal(bestPlace('ikea kallax').url, 'https://www.manualslib.com/brand/ikea/');
  assert.equal(bestPlace('IKEA Billy bookcase').url, 'https://www.manualslib.com/products/Ikea-Billy-8705628.html');
  assert.equal(bestPlace('sony wh-1000xm5'), null);
});

test('toSql shares a day between brands and skips rows already there', async () => {
  const { toSql } = await import('../import/sync.mjs');
  const doc = (n) => ({ kind: 'Manual', source: 'internet-archive', title: n, url: `https://archive.org/details/${n}` });
  const product = (brand, model, key) => ({ key, brand, model, type: 'Everything else', docs: [doc(`${key}x`)] });
  const products = [product('A', 'm1', 'a1'), product('A', 'm2', 'a2'), product('A', 'm3', 'a3'), product('B', 'n1', 'b1'), product('B', 'n2', 'b2')];
  const lines = toSql(products, new Set(), { perRun: 4 });
  assert.equal(lines.length, 4);
  assert.equal(lines.filter((l) => l.includes("'B'")).length, 2);
  const have = new Set(['a1|Manual|internet-archive']);
  assert.equal(toSql(products, have, { perRun: 10 }).length, 4);
});

test('a brand with more than 10,000 items is read in date windows that together cover every item', async () => {
  const { allItems } = await import('../import/adapters/internet-archive.mjs');
  // 20,000 fake items, one per half day from 2010-01-01; the fake archive answers counts and pages for any window.
  const start = Date.parse('2010-01-01'); const all = Array.from({ length: 20_000 }, (_, i) => ({ identifier: `i${i}`, title: `Sony M${i}`, t: start + i * 43_200_000 }));
  const fetchFn = async (url) => {
    const q = new URL(url).searchParams;
    const m = /publicdate:\[(\S+) TO (\S+)\]/.exec(q.get('q'));
    const inside = m ? all.filter((d) => d.t >= Date.parse(m[1]) && d.t <= Date.parse(m[2])) : all;
    const rows = Number(q.get('rows')); const page = Number(q.get('page') || 1);
    return { ok: true, json: async () => ({ response: { numFound: inside.length, docs: inside.slice((page - 1) * rows, page * rows).slice(0, rows) } }) };
  };
  const seen = new Set();
  for await (const it of allItems({ name: 'Sony', also: [] }, { fetchFn, from: '2010-01-01', to: '2040-01-01' })) seen.add(it.url);
  assert.equal(seen.size, 20_000);
});

test('car, motorcycle and tool titles are in the library', async () => {
  const { clean } = await import('../import/clean.mjs');
  const c = (title) => clean({ title, subject: [] });
  assert.deepEqual([c('2006-2012 Toyota Rav4 Service Manual').model, c('2006-2012 Toyota Rav4 Service Manual').type], ['RAV4 2006-2012', 'Vehicle']);
  assert.equal(c('Honda XR 150 1998 Service manual').device, 'motorcycles');
  assert.equal(c('Honda CB1100 2013-2016 Service manual').device, 'motorcycles');
  assert.equal(c('Suzuki GS500E 1988 Service manual').device, 'motorcycles');
  assert.equal(c('Lexus GS 2008 Owner manual').device, 'cars');
  assert.equal(c('Honda HS521 owner\'s manual'), null, 'no year: could be a snowblower');
  assert.equal(c('Honda Civic 1996-2000 Service Manual').device, 'cars');
  assert.equal(c('BMW Technical Training Documents'), null, 'no model or year');
  assert.equal(c('Audi A4 2004-2009 Workshop manuals'), null, 'publisher and workshop books are left out');
  assert.equal(c('DeWalt DCD771 Drill Instruction Manual').type, 'Power Tool');
  assert.equal(c('John Deere 2140 Tractor Technical Manual').device, 'lawn-garden');
  assert.equal(c('Singer 401 sewing machine manual'), null, 'sewing and toys still go elsewhere');
  assert.equal(c('Pioneer car stereo DEH-P400 owner manual').device, 'car-audio', 'car audio is audio');
});

test('a vehicle needs a name as well as a year, and no filler', async () => {
  const { clean } = await import('../import/clean.mjs');
  const c = (title) => clean({ title, subject: [] });
  assert.equal(c('Hyundai Automobile 2003 User Guide'), null);
  assert.equal(c('Chevrolet 1959 Cars Owner\'s Manual (English) 3rd Edition'), null);
  assert.equal(c('Honda Automobiles 2010 CR-V user manual').model, 'CR-V 2010');
  assert.equal(c('Thule Honda 770 2007 user manual'), null, 'a roof rack');
  assert.equal(c('Chrysler 2004, 2004 Pacifica Owner\'s manual').model, 'PACIFICA 2004');
});

test('another brand wins over a car maker named in the title', async () => {
  const { clean } = await import('../import/clean.mjs');
  assert.equal(clean({ title: 'Pioneer DEH-P400 stereo owner manual for Honda 2005', subject: [] })?.brand, 'Pioneer');
});
