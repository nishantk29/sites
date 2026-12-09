import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { mergePeople, rosterToPerson } from '../src/member-page.js';
import { withOverlays } from '../src/overlays.js';
import { FakeKV } from './helpers.js';
import { NOT_SOURCED } from '../src/render.js';

const people = [
  rosterToPerson({
    id: 'C000127',
    name: 'Maria Cantwell',
    office: 'U.S. Senator',
    chamber: 'senate',
    state: 'WA',
    channels: [{ type: 'official_site', url: 'https://www.cantwell.senate.gov', verifiedBy: 'https://www.senate.gov' }],
    sources: ['https://www.senate.gov'],
    termStart: '2025-01-03',
    termStartSource: 'https://www.senate.gov',
    photo: { url: 'https://unitedstates.github.io/images/congress/450x550/C000127.jpg', source: 'https://github.com/unitedstates/images', license: 'Public domain' },
    seatId: 'us-senate-WA-class-1',
  }),
  rosterToPerson({
    id: 'christopher-marte',
    name: 'Christopher Marte',
    office: 'New York City Council Member',
    chamber: 'nyc-city-council',
    borough: 'Manhattan',
    district: '1',
    state: 'NY',
    channels: [],
    sources: [],
  }),
];

const pageData = {
  C000127: {
    votes: [{ voteId: 'senate-119-1-1', position: 'Yea', question: 'On Cloture on the Motion to Proceed S. 5', result: 'Agreed to', date: '2025-01-09', sourceUrl: 'https://www.senate.gov/legislative/LIS/roll_call_votes/vote1191/vote_119_1_00001.xml' }],
    bills: { sponsor: [{ id: '119-s-5', title: 'A bill to require custody', url: 'https://www.congress.gov/bill/119th-congress/senate-bill/5', latestActionDate: '2025-01-09', latestAction: 'Cloture agreed to' }], cosponsor: [] },
  },
};

const app = createApp([], { rosterPeople: people, pageData });
const get = (path) => app.fetch(new Request(`https://promises.example${path}`));

describe('roster member pages', () => {
  it('renders a Senator page with official votes and bills behind See the votes and See the bills, and does not invent promises', async () => {
    const res = await get('/C000127/');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('Maria Cantwell');
    expect(html).toContain(NOT_SOURCED);
    expect(html).toContain('Votes in the 119th Congress');
    expect(html).toContain('Bills in the 119th Congress');
    expect(html).toContain('<summary>See the votes</summary>');
    expect(html).toContain('<summary>See the bills</summary>');
    expect(html).toContain('On Cloture on the Motion to Proceed S. 5');
    expect(html).toContain('https://www.senate.gov/legislative/LIS/roll_call_votes/vote1191/vote_119_1_00001.xml');
    expect(html).toContain('A bill to require custody');
    expect(html).toContain('https://www.congress.gov/bill/119th-congress/senate-bill/5');
  });

  it('redirects a lowercase bioguide to the canonical id and renders a Council member page', async () => {
    const redir = await get('/c000127/');
    expect(redir.status).toBe(301);
    expect(redir.headers.get('location')).toContain('/C000127/');
    const html = await (await get('/christopher-marte/')).text();
    expect(html).toContain('Christopher Marte');
    expect(html).toContain(NOT_SOURCED);
    expect(html).not.toContain('Votes in the 119th Congress');
  });

  it('a promise file with a lowercase bioguide id joins the roster member and keeps the roster id', async () => {
    const roster = { id: 'X000001', name: 'Test Member', office: 'U.S. Representative', chamber: 'house', state: 'NY', district: '30', channels: [], sources: [], termStart: '2025-01-03', termStartSource: 'https://www.house.gov' };
    const file = { id: 'x000001', name: 'Test Member', office: 'U.S. Representative', jurisdiction: 'NY', termStart: '2025-01-03', items: [{ id: 'fix-roads', title: 'Fix roads', status: 'in_progress', sources: [] }], topics: [] };
    const merged = mergePeople([file], [roster]);
    expect(merged).toHaveLength(1);
    expect(merged[0].id).toBe('X000001');
    expect(merged[0].chamber).toBe('house');
    expect(merged[0].promisesSourced).toBe(true);
    expect(merged[0].items.map((i) => i.id)).toEqual(['fix-roads']);

    // An approval is stored under the file id; the roster page still shows it.
    const kv = new FakeKV();
    kv.store.set('overlay:x000001', JSON.stringify([{ politicianId: 'x000001', itemId: 'fix-roads', status: 'kept', stage: 'in_effect', date: '2026-02-01', rationale: 'Signed into law.', source: { url: 'https://www.congress.gov/bill/119th-congress/house-bill/1', title: 'H.R.1', publisher: 'Congress.gov' } }]));
    const [shown] = await withOverlays(merged, { QUEUE: kv }, ['x000001']);
    expect(shown.items[0].status).toBe('kept');
  });
});
