import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createApp } from '../src/app.js';
import { NOT_GATHERED, headline, votesDetails, billsDetails, officeLine, renderTracker } from '../src/render.js';
import { politicians as realPoliticians, seats } from '../src/generated/registry.js';
import { seedPoliticians } from './helpers.js';
import { promiseScore, stagedScore, STATUS_LABEL } from '../src/score.js';
import { mergePeople } from '../src/member-page.js';
import { readFilters } from '../src/filters.js';

const zips = JSON.parse(readFileSync(new URL('../data/geo/nyc-zips.json', import.meta.url), 'utf8'));

// Exact-row assertions run against the frozen seed file, not the growing real data.
const politicians = seedPoliticians();
const app = createApp(politicians, { zips });
const get = (path, env = {}) => app.fetch(new Request(`https://promises.example${path}`), env);
const real = createApp(realPoliticians, { seats, zips });
const getReal = async (path) => (await real.fetch(new Request(`https://promises.example${path}`))).text();

/** ids of rows that are rendered visible (no hidden attribute). */
function visibleRows(html) {
  return [...html.matchAll(/<li class="item[^"]*" id="([^"]+)" data-item[^>]*?(\shidden)?>/g)].filter((m) => !m[2]).map((m) => m[1]);
}

describe('content-security-policy', () => {
  it('is unchanged: strict scripts, local images, no inline styles needed', async () => {
    const res = await get('/');
    const csp = res.headers.get('content-security-policy');
    const dir = (name) => csp.split(';').map((s) => s.trim()).find((s) => s.startsWith(`${name} `));
    expect(dir('script-src')).toBe("script-src 'self' https://static.cloudflareinsights.com");
    expect(dir('connect-src')).toBe("connect-src 'self' https://cloudflareinsights.com");
    expect(dir('img-src')).toBe("img-src 'self' data: https://unitedstates.github.io");
    expect(dir('style-src')).toBe("style-src 'self'");
    for (const path of ['/', '/zohran-mamdani/', '/methodology/', '/about-the-score/']) {
      const html = await getReal(path);
      expect(html, path).not.toMatch(/\sstyle="/);
      expect(html, path).not.toMatch(/<style/);
      expect(html, path).not.toMatch(/<script>(?!<)/);
    }
  });
});

describe('layout', () => {
  it('every page links the design system first, then the site stylesheet, with the shared top bar and footer, and no Dark toggle', async () => {
    for (const path of ['/', '/methodology/', '/about-the-score/', '/nobody/']) {
      const html = await getReal(path);
      const order = ['/ds/css/tokens.css', '/ds/css/base.css', '/ds/css/components.css', '/ds/css/chrome.css', '/styles.css'].map((h) => html.indexOf(`href="${h}"`));
      expect(order.every((i) => i > 0), path).toBe(true);
      expect([...order].sort((a, b) => a - b)).toEqual(order);
      expect(html).toContain('<header class="nk-top">');
      expect(html).toMatch(/<footer class="nk-foot">[\s\S]*Made by hatethespurs/);
      expect(html).toContain('<a class="skip" href="#main">');
      expect(html).not.toMatch(/newsreader|public-sans/i);
      expect(html).not.toContain('data-theme-toggle');
    }
  });

  it('Mamdani’s page uses the same template as every other person page, with a small credited portrait', async () => {
    for (const path of ['/zohran-mamdani/', '/eric-adams/', '/bill-de-blasio/']) {
      const html = await getReal(path);
      expect(html, path).toContain('<header class="nk-top">');
      expect(html, path).toMatch(/<section class="hero"><div class="wrap hero__grid hero__grid--solo">/);
      expect(html, path).toMatch(/<h1 class="display">[^<]+<\/h1>/);
      expect(html, path).toContain('class="nk-score"');
      expect(html, path).toContain('id="all"');
      expect(html, path).not.toMatch(/ios[-.]/);
      expect(html, path).not.toMatch(/\sstyle="/);
    }
    expect(await getReal('/zohran-mamdani/')).toContain('NYC Mayor’s Office, CC BY 4.0, via Wikimedia Commons');
  });
});

describe('home page', () => {
  const NOT_BUILT = /not built|isn['’]t built|aren['’]t built/i;

  it('/ has the hero (accent line, name search, ZIP lookup), the scorecard, the people grid and how it works', async () => {
    const res = await get('/');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toMatch(/<h1 class="display">What did they promise\? <span class="hero__accent">What got done\?<\/span><\/h1>/);
    expect(html).toMatch(/<form class="nk-search hero__search" role="search" action="\/#people" method="get"/);
    expect(html).toMatch(/<label class="nk-search__label" for="zip">Or enter your NYC ZIP code<\/label>[\s\S]*?<input class="nk-search__input hero__zip-input num" id="zip" name="zip"/);
    expect(html).toContain('The first full scorecard');
    expect(html).toContain('People we track');
    expect(html).toContain('How it works');
    expect(html).toContain('href="/zohran-mamdani/"');
    expect(html).not.toContain('noindex');
  });

  it('has no borough map, no street-address field, no disabled fields and no "not built" copy', async () => {
    for (const path of ['/', '/?zip=11372', '/?zip=11201', '/?zip=90210', '/?q=mamdani', '/?address=1+Centre+St']) {
      const html = await getReal(path);
      expect(html, path).not.toMatch(NOT_BUILT);
      expect(html, path).not.toMatch(/name="address"|Street address|class="map"/);
      expect(html, path).not.toMatch(/<(input|select|textarea|button)[^>]*\sdisabled/);
    }
  });

  it('hero is the headline and the two ways in: no crowd photo and no score ring', async () => {
    const html = await getReal('/');
    const hero = html.slice(html.indexOf('class="hero hero--home"'), html.indexOf('id="feat-h"'));
    expect(hero).toContain('id="name-q"');
    expect(hero).toContain('id="zip"');
    expect(hero).not.toMatch(/<img|<figure|nk-ring/);
    expect(html).not.toContain('mamdani-inauguration.jpg');
  });

  it('featured scorecard: no score ring, promise counts from the data, real days in office, no invented party', async () => {
    const mamdani = realPoliticians.find((p) => p.id === 'zohran-mamdani');
    const s = promiseScore(mamdani);
    const neu = stagedScore(mamdani);
    const html = await getReal('/');
    const feat = html.slice(html.indexOf('id="feat-h"'), html.indexOf('id="people"'));
    expect(neu.score).toBeGreaterThan(0);
    expect(feat).not.toContain('nk-ring');
    for (const [k, label] of Object.entries(STATUS_LABEL)) {
      expect(feat).toMatch(new RegExp(`<span class="bars__l">${label}</span>.*?<span class="bars__n num">${s.counts[k]}</span>`));
    }
    expect(s.total).toBe(s.counts.kept + s.counts.in_progress + s.counts.stalled + s.counts.broken + s.counts.not_started);
    expect(feat).toContain(`Day <span class="num">${s.day.toLocaleString('en-US')}</span> of <span class="num">${s.full.toLocaleString('en-US')}</span> in this term.`);
    expect(feat).toContain(`See all ${s.total} promises`);
    expect(feat).not.toMatch(/Democratic|Democrat/);
    expect(feat).toContain('src="/img/mamdani-portrait.jpg"');
  });

  it('name search works without JS', async () => {
    expect(await getReal('/?q=mamdani')).toContain('One person matches “mamdani”');
    const none = await getReal('/?q=nobody+here');
    expect(none).toContain('No one we track matches “nobody here”');
  });

  it('ZIP lookup: NYC ZIP -> mayor, others -> not covered, invalid -> asks for 5 digits', async () => {
    const nyc = await getReal('/?zip=11372');
    expect(nyc).toContain('11372 is in New York City. The mayor represents the whole city');
    expect(nyc).toMatch(/<li><a href="\/zohran-mamdani\/">Zohran Mamdani<\/a>, Mayor of New York City<\/li>/);
    expect(await getReal('/?zip=90210')).toContain('We only cover New York City so far.');
    expect(await getReal('/?zip=abc')).toContain('Type a 5-digit ZIP code');
    expect(await getReal('/?q=%3Cscript%3E')).not.toContain('<script>alert');
  });
});

describe('home page: people grid over the full roster', () => {
  const roster = mergePeople(realPoliticians, JSON.parse(readFileSync(new URL('../data/roster/members.json', import.meta.url), 'utf8')));
  const zctaCd = JSON.parse(readFileSync(new URL('../data/roster/zip-to-district.json', import.meta.url), 'utf8')).lookup;
  const full = createApp(realPoliticians, { seats, zips, rosterPeople: roster, zctaCd });
  const getFull = async (path) => (await full.fetch(new Request(`https://promises.example${path}`))).text();
  const cards = (html) => [...html.matchAll(/<li><a class="nk-official official[^"]*" href="\/([^/]+)\/">/g)].map((m) => m[1]);

  it('renders one page of 12 cards out of the whole roster, scored officials first by staged-credit score', async () => {
    const html = await getFull('/');
    const ids = cards(html);
    expect(ids).toHaveLength(12);
    expect(ids.slice(0, 3)).toEqual(['zohran-mamdani', 'bill-de-blasio', 'eric-adams']);
    expect(html).toContain(`Showing <span class="num">1 to 12</span> of <span class="num">${roster.length.toLocaleString('en-US')}</span>`);
    expect(html.match(/official--scored/g)).toHaveLength(3);
    expect(html).toContain('Not scored yet');
  });

  it('people not scored yet get compact cards under one heading, after the scored ones', async () => {
    const html = await getFull('/');
    const rest = html.slice(html.indexOf('class="people__rest"'));
    expect(html.indexOf('official--scored')).toBeLessThan(html.indexOf('class="people__rest"'));
    expect(rest).toContain('<h3 class="title3 people__group">Not scored yet</h3>');
    expect(rest.match(/official--plain/g)).toHaveLength(9);
    // The label is said once for the group, not on every card.
    expect(html.match(/Not scored yet/g)).toHaveLength(1);
    const p2 = await getFull('/?page=2');
    expect(p2).not.toContain('official--scored');
    expect(p2).toContain('people__group">Not scored yet</h3>');
  });

  it('cards: GPO portrait with size and lazy loading, or initials; party only when present', async () => {
    const html = await getFull('/?office=senate');
    expect(html).toMatch(/<img src="https:\/\/unitedstates\.github\.io\/images\/congress\/450x550\/[A-Z0-9]+\.jpg" data-initials="[A-Z]{1,2}" width="450" height="550" alt="" loading="lazy"/);
    expect(html).toMatch(/official__party">(Democrat|Republican|Independent)</);
    const council = await getFull('/?office=council');
    expect(council).toContain('class="nk-official__initials"');
    const mayor = await getFull('/?office=citywide');
    const m = mayor.slice(mayor.indexOf('<a class="nk-official official official--scored" href="/zohran-mamdani/"'));
    expect(m.slice(0, m.indexOf('</a>'))).not.toContain('official__party');
    expect(m.slice(0, m.indexOf('</a>'))).toContain('src="/img/mamdani-portrait.jpg"');
  });

  it('office filters, search and pager work together from query params', async () => {
    const senate = await getFull('/?office=senate');
    expect(senate).toContain('Showing <span class="num">1 to 12</span> of <span class="num">100</span>');
    expect(senate).toMatch(/<a href="\/\?office=senate#people" aria-current="true">Senate<\/a>/);
    const p2 = await getFull('/?office=senate&page=2');
    expect(p2).toContain('Showing <span class="num">13 to 24</span> of <span class="num">100</span>');
    expect(p2).toContain('href="/?office=senate&amp;page=3#people" rel="next"');
    expect(p2).toContain('href="/?office=senate#people" rel="prev"');
    const last = await getFull('/?office=senate&page=999');
    expect(last).toContain('Showing <span class="num">97 to 100</span> of <span class="num">100</span>');
    expect(last).not.toContain('rel="next"');
    const ny = await getFull('/?office=house&q=new+york');
    expect(ny).toMatch(/people match “new york”/);
    expect(ny).toContain('<input type="hidden" name="office" value="house">');
    expect(ny).toContain('href="/?q=new+york&amp;office=house&amp;page=2#people"');
    const council = await getFull('/?office=council');
    expect(council).toContain('of <span class="num">51</span>');
    const scored = await getFull('/?scored=1');
    expect(cards(scored)).toEqual(['zohran-mamdani', 'bill-de-blasio', 'eric-adams']);
    expect(await getFull('/?office=bogus')).toMatch(/<a href="\/#people" aria-current="true">All<\/a>/);
  });

  it('ZIP lookup adds the House member from the ZCTA when that data exists', async () => {
    const html = await getFull('/?zip=11201');
    expect(html).toContain('11201 is in New York City.');
    expect(html).toMatch(/House member/);
    expect(html).toContain('from the Census area with this number');
    // only the mayor in office today, never a former mayor
    expect(html).toContain('href="/zohran-mamdani/">Zohran Mamdani</a>, Mayor of New York City');
    expect(html).not.toContain('href="/eric-adams/">Eric Adams</a>, Mayor');
    expect(html).not.toContain('href="/bill-de-blasio/">Bill de Blasio</a>, Mayor');
    expect(html).not.toMatch(/not built|isn['’]t built|aren['’]t built/i);
  });

  it('home render stays small: only 12 cards even for the full roster', async () => {
    const html = await getFull('/?office=house');
    expect(cards(html)).toHaveLength(12);
    expect(html.length).toBeLessThan(80_000);
  });
});

describe('politician page (seed data)', () => {
  it('renders the hero, office line, and a row for every item', async () => {
    const res = await get('/zohran-mamdani/');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('<h1 class="display">Zohran Mamdani</h1>');
    expect(html).toContain('<p class="hero__kicker">Mayor of New York City</p>');
    expect(html).toContain('In office since January 1, 2026. Checked through November 22, 2026.');
    for (const id of ['executive-order-03-tenant-office', 'freeze-the-rent', 'rgb-votes-zero-percent-2026']) {
      expect(html).toContain(`id="${id}"`);
      expect(html).toContain(`href="/zohran-mamdani/${id}/"`);
    }
    expect(html).toContain('item-d__title">Freeze the rent for rent-stabilized tenants</span>');
    expect(html).not.toContain('noindex');
    expect(html).not.toContain('data-theme-toggle');
  });

  it('/zohran-mamdani redirects to the trailing-slash URL', async () => {
    const res = await get('/zohran-mamdani?status=kept');
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe('https://promises.example/zohran-mamdani/?status=kept');
  });

  it('/zohran-mamdani/data.json returns the raw data file (raw statuses)', async () => {
    const res = await get('/zohran-mamdani/data.json');
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.id).toBe('zohran-mamdani');
    expect(data.items).toHaveLength(3);
    expect(data.items[0].status).toBe('kept');
  });

  it('/methodology/ explains statuses, the weekly job and corrections', async () => {
    const html = await (await get('/methodology/')).text();
    expect(html).toContain('<h1>Method and sources</h1>');
    expect(html).toContain('only <em>suggests</em>');
    expect(html).toContain('a clear reversal or abandonment');
    expect(html).toContain('Each page is checked again every week, and a status changes when a source shows it should.');
    expect(html).toContain('href="/about-the-score/"');
    expect(html).not.toContain('noindex');
  });

  it('unknown paths render the 404 page', async () => {
    for (const p of ['/nobody/', '/zohran-mamdani/extra', '/nope.css']) {
      const res = await get(p);
      expect(res.status).toBe(404);
      expect(await res.text()).toContain('<h1>Page not found</h1>');
    }
  });

  it('static paths are served from env.ASSETS', async () => {
    const ASSETS = { fetch: async (r) => new Response(`asset:${new URL(r.url).pathname}`) };
    expect(await (await get('/styles.css', { ASSETS })).text()).toBe('asset:/styles.css');
    expect(await (await get('/og/zohran-mamdani.png', { ASSETS })).text()).toBe('asset:/og/zohran-mamdani.png');
  });
});

describe('server-side filters (no JS)', () => {
  const seed = politicians[0];
  const page = (qs) => renderTracker(seed, readFilters(new URLSearchParams(qs.replace(/^\?/, '')), seed));
  const rows = (qs) => visibleRows(page(qs));

  it('section filter', () => {
    expect(rows('?section=action').sort()).toEqual(['executive-order-03-tenant-office', 'rgb-votes-zero-percent-2026']);
    const html = page('?section=action');
    expect(html).toMatch(/data-section-block="platform"[^>]*hidden/);
    expect(html).toContain('Showing 2 of 3 promises and actions.');
    expect(html).toContain('<option value="action" selected>');
  });

  it('search query', () => {
    expect(rows('?q=executive+order')).toEqual(['executive-order-03-tenant-office']);
    expect(rows('?q=RENT%20guidelines')).toEqual(expect.arrayContaining(['freeze-the-rent', 'rgb-votes-zero-percent-2026']));
    expect(rows('?q=zzzz')).toEqual([]);
  });

  it('status and topic filters', () => {
    expect(rows('?status=broken')).toEqual([]);
    expect(rows('?status=kept&topic=housing').length).toBe(3);
    expect(rows('?topic=transit').length).toBe(0);
    const empty = page('?topic=transit');
    expect(empty).toMatch(/<p class="empty" data-empty>Nothing matches these filters\./);
    expect(empty).not.toMatch(/<p class="empty" data-empty hidden>/);
    expect(page('')).toMatch(/<p class="empty" data-empty hidden>/);
  });

  it('ignores unknown filter values and escapes the query', () => {
    expect(rows('?status=bogus&section=nope').length).toBe(3);
    const html = page('?q=%3Cscript%3E');
    expect(html).not.toContain('<script>');
    expect(html).toContain('value="&lt;script&gt;"');
  });
});

describe('politician page (real data)', () => {
  it('the full list shows 5 rows per section with Show all; the rest stay in the page, hidden, and filters still count them', async () => {
    const html = await getReal('/zohran-mamdani/');
    const m = realPoliticians.find((p) => p.id === 'zohran-mamdani');
    const rows = [...html.matchAll(/<li class="item nk-row item-row" id="([^"]+)"[^>]*?(\shidden)?>/g)];
    expect(rows).toHaveLength(m.items.length);
    for (const sec of ['platform', 'promise', 'action']) {
      const n = m.items.filter((i) => i.section === sec).length;
      const block = html.slice(html.indexOf(`id="section-${sec}"`), html.indexOf('</section>', html.indexOf(`id="section-${sec}"`)));
      const shown = [...block.matchAll(/<li class="item nk-row item-row"[^>]*>/g)].filter((r) => !/\shidden>$/.test(r[0])).length;
      expect(shown, sec).toBe(Math.min(5, m.items.filter((x) => x.section === sec && x.status !== 'not_started').length));
      const active = m.items.filter((x) => x.section === sec && x.status !== 'not_started').length;
      if (active > 5) expect(block).toContain(`href="/zohran-mamdani/?show=all#section-${sec}" data-more>Show `);
    }
    expect(html).toContain(`Showing all ${m.items.length} promises and actions.`);
    const all = await getReal('/zohran-mamdani/?show=all');
    expect(all).not.toMatch(/<li class="item nk-row item-row"[^>]*\shidden>/);
    expect(all).not.toContain('data-more');
    const filtered = await getReal('/zohran-mamdani/?status=kept&show=all');
    expect(filtered).not.toContain('data-more');
  });

  it('a person with no sourced promises gets one line in the header, not an empty section', async () => {
    const html = await getReal('/zohran-mamdani/');
    expect(html).not.toContain('hero__note');
    const app = createApp([{ ...realPoliticians[0], id: 'no-items', items: [] }], { seats });
    const empty = await (await app.fetch(new Request('https://promises.example/no-items/'))).text();
    expect(empty).toContain('<p class="hero__note"><b>Not scored yet.</b>');
    expect(empty).not.toContain('id="promises-h"');
  });

  const p = realPoliticians.find((x) => x.id === 'zohran-mamdani');

  it('renders every item, with headlines that never start with a bill or order number', async () => {
    const html = await getReal('/zohran-mamdani/');
    const heads = [...html.matchAll(/<li class="item nk-row item-row" id="([^"]+)" data-item[\s\S]*?<span class="item-d__title">([^<]+)<\/span>/g)].map((m) => [m[1], m[2]]);
    const ids = heads.map(([id]) => id);
    expect(ids).toEqual(expect.arrayContaining(p.items.map((i) => i.id)));
    expect(new Set(ids).size).toBe(p.items.length);
    for (const [, h] of heads) expect(h).not.toMatch(/^(Executive Order|EO|Int|Intro|Local Law|Res|Resolution|Bill)\.?\s*(No\.?\s*)?\d/i);
  });

  it('hero, one published score, charts, compare and the full list are present', async () => {
    const html = await getReal('/zohran-mamdani/');
    const p = realPoliticians.find((x) => x.id === 'zohran-mamdani');
    const score = stagedScore(p).score.toFixed(1);
    expect(html).toContain(`<p class="nk-score__value">${score}<small>/ 10</small></p>`);
    expect(html).toContain('<p class="foot">Scored at day 327 of 1,461.</p>');
    expect(html).toContain('href="/about-the-score/">How the score works');
    expect(html).toContain('Compared with past mayors');
    expect(html).toContain('Progress so far');
    expect(html).toContain('id="all"');
    expect(html).not.toContain('Previous formula');
  });

  it('header shows day N of M, reviewed date, a small portrait with size and credit, and no big photo', async () => {
    const html = await getReal('/zohran-mamdani/');
    expect(html).toContain('In office since January 1, 2026. Checked through November 23, 2026, day 327 of 1,461 in this term.');
    expect(html).toMatch(/<span class="hero__portrait"><img src="\/img\/mamdani-portrait\.jpg" width="640" height="800" alt=""/);
    expect(html).toContain('NYC Mayor’s Office, CC BY 4.0, via Wikimedia Commons');
    expect(html).not.toContain('mamdani-inauguration.jpg');
  });

  it('compare section scores everyone at day 327, gives whole terms, and cites the Green Book', async () => {
    const html = await getReal('/zohran-mamdani/');
    expect(html).toContain('<h2 class="title1" id="cmp-h">Compared with past mayors</h2>');
    expect(html).toContain('Everyone is scored at day 327 of their term, the day this page is checked through.');
    expect(html).toContain('<time datetime="2022-01-01">Jan 1, 2022</time> to <time datetime="2025-12-31">Dec 31, 2025</time>');
    expect(html).toContain('<time datetime="2014-01-01">Jan 1, 2014</time> to <time datetime="2021-12-31">Dec 31, 2021</time>');
    expect(html).toContain('<b class="cmp__val num">2.4</b>');
    expect(html).toContain('At day 327. Whole term: 3.2 / 10.');
    expect(html).toContain('<b class="cmp__val num">4.1</b>');
    expect(html).toContain('At day 327. Whole term: 5.6 / 10.');
    expect(html).toContain('href="https://www.nyc.gov/site/dcas/about/green-book-mayors-of-the-city-of-new-york.page"');
    expect(html).toContain('NYC Green Book, Mayors of the City of New York');
    expect(html).not.toContain('wikipedia.org/wiki/List_of_mayors');
    expect(html).not.toMatch(/Not enough record yet|Not gathered yet/);
  });

  it('official channels as a plain labelled list, with no Bluesky', async () => {
    const html = await getReal('/zohran-mamdani/');
    expect(html).toContain('<span>Official website</span><a href="https://www.nyc.gov/mayors-office" rel="noopener">nyc.gov/mayors-office</a>');
    for (const u of ['https://x.com/NYCMayor', 'https://www.instagram.com/nycmayor/', 'https://www.facebook.com/NYCMayor/', 'https://www.youtube.com/nycmayorsoffice', 'https://www.tiktok.com/@zohran_k_mamdani', 'https://www.youtube.com/@ZohranforNYC']) expect(html).toContain(`href="${u}"`);
    expect(html).not.toMatch(/bsky|bluesky/i);
  });

  it('share card meta tags use absolute URLs', async () => {
    const html = await getReal('/zohran-mamdani/');
    expect(html).toContain('<meta property="og:image" content="https://receipts.hatethespurs.com/og/zohran-mamdani.png">');
    expect(html).toContain('<meta property="og:image:width" content="1200">');
    expect(html).toContain('<meta property="og:image:height" content="630">');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image">');
    expect(html).toContain('<meta name="twitter:image" content="https://receipts.hatethespurs.com/og/zohran-mamdani.png">');
  });

  it('the Citi Bike item page uses the official announcement and the site template', async () => {
    const res = await real.fetch(new Request('https://promises.example/zohran-mamdani/act-citi-bike-member-cap/'));
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('<header class="nk-top">');
    expect(html).toContain('<a class="back-link" href="/zohran-mamdani/#act-citi-bike-member-cap">All of Zohran Mamdani’s promises</a>');
    expect(html).toContain('Announced, counts for 15%');
    expect(html).not.toMatch(/ios[-.]/);
    expect(html).toContain('https://x.com/NYCMayor/status/2124864353702998131');
    expect(html).toContain('/img/nyc-citi-bikes-42nd.jpg');
    expect(html).not.toContain('data-theme-toggle');
    const redirect = await real.fetch(new Request('https://promises.example/zohran-mamdani/act-citi-bike-member-cap'));
    expect(redirect.status).toBe(301);
  });

  it('/credits/ lists licences and does not name a private person', async () => {
    const html = await getReal('/credits/');
    expect(html).toContain('Photo credits');
    expect(html).toContain('CC BY 4.0');
    expect(html).toMatch(/<footer class="nk-foot">[\s\S]*Made by hatethespurs/);
    expect(html).not.toMatch(/Nishant/i);
  });
});

describe('/about-the-score/', () => {
  it('explains the score in plain words with a worked example from the live numbers', async () => {
    const res = await real.fetch(new Request('https://promises.example/about-the-score/'));
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('On November 23, 2026, Zohran Mamdani had 83 campaign and in-office promises with a total weight of 174, and 82 actions on record.');
    expect(html).toContain('The promises earned 89.6 of 174 points from the stages they reached.');
    expect(html).toContain('Their weight is capped at 25% of the promise weight');
    expect(html).toContain('Score: 10 × 126.8 ÷ 217.5 = 5.8 out of 10.');
    expect(html).toContain('Score: 10 × 9.3 ÷ 29.0 = 3.2 out of 10.');
    expect(html).not.toContain('Previous formula');
    const redirect = await real.fetch(new Request('https://promises.example/about-the-score'));
    expect(redirect.status).toBe(301);
  });
});

describe('headline()', () => {
  it('prefers plainTitle, strips leading bill / order numbers, falls back to the summary', () => {
    expect(headline({ title: 'Official', plainTitle: 'Plain' })).toBe('Plain');
    expect(headline({ title: 'EO 13 citywide audit and agency protocol updates' })).toBe('Citywide audit and agency protocol updates');
    expect(headline({ title: 'Int 0757-2026 — A Local Law about wages' })).toBe('A Local Law about wages');
    expect(headline({ title: 'Executive Order No. 16', summary: 'Creates an office for tenants. More text.' })).toBe('Creates an office for tenants.');
    expect(headline({ title: 'A 2% city income tax on earnings above $1 million' })).toBe('A 2% city income tax on earnings above $1 million');
  });
});

describe('section counts and robots.txt', () => {
  it('each section heading shows its item count, narrowed by filters', () => {
    const seed = politicians[0];
    const html = renderTracker(seed, readFilters(new URLSearchParams(), seed));
    for (const id of ['platform', 'promise', 'action']) {
      const n = seed.items.filter((i) => i.section === id).length;
      if (!n) { expect(html).not.toContain(`id="h-${id}"`); continue; }
      expect(html).toMatch(new RegExp(`id="h-${id}"[^>]*>.*?data-section-count>${n}<`));
    }
    const filtered = renderTracker(seed, readFilters(new URLSearchParams('section=action'), seed));
    expect(filtered).toMatch(/id="h-platform"[^>]*>.*?data-section-count>0 of \d+</);
  });

  it('public/robots.txt disallows /review only', () => {
    const txt = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8');
    expect(txt).toMatch(/^Disallow: \/review$/m);
    expect(txt.match(/^Disallow:/gm)).toHaveLength(1);
  });
});

describe('roster votes and bills behind See the details', () => {
  it('copies official vote questions, positions, results, dates and source URLs', () => {
    const html = votesDetails([{
      voteId: 'house-119-1-2',
      position: 'Aye',
      question: 'On Passage',
      result: 'Passed',
      date: '2025-01-03',
      sourceUrl: 'https://clerk.house.gov/evs/2025/roll002.xml',
    }]);
    expect(html).toContain('<summary>See the votes</summary>');
    expect(html).toContain('Aye');
    expect(html).toContain('On Passage');
    expect(html).toContain('Passed');
    expect(html).toContain('https://clerk.house.gov/evs/2025/roll002.xml');
  });

  it('copies official bill titles and CRS summaries, and invents nothing when a summary is missing', () => {
    const html = billsDetails({
      sponsor: [{ id: '119-hr-1', title: 'Example Jobs Act', url: 'https://www.congress.gov/bill/119th-congress/house-bill/1', latestActionDate: '2025-02-01', latestAction: 'Became Public Law', summary: 'CRS text', summarySource: 'CRS' }],
      cosponsor: [],
    });
    expect(html).toContain('Example Jobs Act');
    expect(html).toContain('CRS text');
    expect(html).toContain('https://www.congress.gov/bill/119th-congress/house-bill/1');
    expect(billsDetails({ sponsor: [], cosponsor: [] })).toBe('');
  });

  it('prints a House district in the office line without a raw chamber slug', () => {
    expect(officeLine({ office: 'U.S. Representative', chamber: 'house', state: 'AL', district: '4' })).toBe('U.S. Representative, AL-4');
    expect(officeLine({ office: 'Mayor of New York City' })).toBe('Mayor of New York City');
  });
});

describe('a finished term reads as finished', () => {
  it('Eric Adams: past-tense term line and Mamdani listed after him, not before', async () => {
    const html = await getReal('/eric-adams/');
    expect(html).toContain('In office from January 1, 2022 to December 31, 2025.');
    expect(html).not.toContain('Today is day');
    expect(html).toContain('Compared with other mayors');
    const order = ['Mayor now</p><h3 class="title3"><a href="/zohran-mamdani/">Zohran Mamdani', 'Former mayor (this page)</p><h3 class="title3">Eric Adams', 'Former mayor</p><h3 class="title3"><a href="/bill-de-blasio/">Bill de Blasio'].map((t) => html.indexOf(t));
    expect(order.every((i) => i > 0)).toBe(true);
    expect(html).toContain('Zohran Mamdani hasn’t reached day 1,461 yet.');
    expect(html).toContain('Everyone is scored at day 1,461 of their term');
  });
});
