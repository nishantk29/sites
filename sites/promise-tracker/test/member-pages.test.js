import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { rosterToPerson } from '../src/member-page.js';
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
    // Votes and bills sit side by side in one section rather than two near-empty ones.
    expect(html).toContain('<section class="section" aria-label="Record in the 119th Congress"><div class="wrap two">');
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
});
