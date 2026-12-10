import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { mergePeople, rosterToPerson } from '../src/member-page.js';
import { NOT_SOURCED } from '../src/render.js';

const members = [
  {
    id: 'C000127', name: 'Maria Cantwell', office: 'U.S. Senator', chamber: 'senate', state: 'WA',
    channels: [], sources: [], seatId: 'us-senate-WA-class-1',
  },
  { id: 'B001314', name: 'Example Representative', office: 'U.S. Representative', chamber: 'house', state: 'NY', district: '10', channels: [], sources: [] },
  {
    id: 'christopher-marte', name: 'Christopher Marte', office: 'New York City Council Member', chamber: 'nyc-city-council',
    borough: 'Manhattan', district: '1', state: 'NY', channels: [], sources: [],
  },
];

const people = mergePeople([], members);
const app = createApp([], { rosterPeople: people });
const get = (path) => app.fetch(new Request(`https://promises.example${path}`));

describe('roster member pages', () => {
  it('drops members of Congress from the people list and keeps NYC officials', () => {
    expect(people.map((p) => p.id)).toEqual(['christopher-marte']);
    // rosterToPerson alone still maps any record; the filter lives in mergePeople.
    expect(rosterToPerson(members[0]).id).toBe('C000127');
  });

  it('renders a Council member page and does not invent promises', async () => {
    const html = await (await get('/christopher-marte/')).text();
    expect(html).toContain('Christopher Marte');
    expect(html).toContain(NOT_SOURCED);
    expect(html).not.toContain('119th Congress');
  });

  it('answers a member-of-Congress URL with the shared 404, in any letter case', async () => {
    for (const path of ['/C000127/', '/c000127/', '/B001314/', '/B001314/data.json']) {
      const res = await get(path);
      expect(res.status, path).toBe(404);
      expect(await res.text(), path).toContain('Page not found');
    }
  });
});
