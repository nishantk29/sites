import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { citedUrls, fetchedOk, loadPoliticianFiles, validatePolitician } from '../scripts/validate.mjs';
import { ROOT } from './helpers.js';

const files = loadPoliticianFiles();
const sourcesLog = JSON.parse(readFileSync(join(ROOT, 'data', 'sources-log.json'), 'utf8'));
const STATUSES = ['kept', 'in_progress', 'stalled', 'broken', 'not_started'];
const ISO = /^\d{4}-\d{2}-\d{2}$/;

describe('politician data files', () => {
  it('has at least one politician file', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  for (const { file, data } of files) {
    describe(data.id, () => {
      it('passes the JSON schema and referential checks', () => {
        expect(validatePolitician(data, file)).toEqual([]);
      });

      it('every item has an allowed status, section, topics, ISO lastUpdated and https sources', () => {
        const topicIds = new Set(data.topics.map((t) => t.id));
        for (const item of data.items) {
          expect(STATUSES).toContain(item.status);
          expect(['platform', 'promise', 'action']).toContain(item.section);
          expect(item.topics.length).toBeGreaterThan(0);
          for (const t of item.topics) expect(topicIds.has(t), `${item.id} topic ${t}`).toBe(true);
          expect(item.dates.lastUpdated).toMatch(ISO);
          expect(item.sources.length).toBeGreaterThan(0);
          for (const s of item.sources) expect(s.url).toMatch(/^https:\/\//);
        }
      });

      it('has unique item ids and valid advances/relatedTo links', () => {
        const ids = data.items.map((i) => i.id);
        expect(new Set(ids).size).toBe(ids.length);
        const byId = new Map(data.items.map((i) => [i.id, i]));
        for (const item of data.items) {
          for (const ref of item.advances || []) {
            expect(item.section).toBe('action');
            expect(['platform', 'promise']).toContain(byId.get(ref)?.section);
          }
          for (const ref of item.relatedTo || []) {
            expect(item.section).toBe('promise');
            expect(byId.get(ref)?.section).toBe('platform');
          }
        }
      });

      it('every cited URL is in data/sources-log.json (proof it was fetched)', () => {
        for (const url of citedUrls(data)) {
          expect(sourcesLog[url], `missing from sources-log: ${url}`).toBeTruthy();
          expect(fetchedOk(sourcesLog[url]), `not a 200 fetch or a Parallel extract: ${url}`).toBe(true);
        }
      });
    });
  }

  it('a fetch counts only as HTTP 200 or a Parallel extract with its id, never a missing code', () => {
    expect(fetchedOk({ http_status: 200 })).toBe(true);
    expect(fetchedOk({ http_status: null, fetched_via: 'parallel-extract', extract_id: 'extract_5cbc9f47' })).toBe(true);
    expect(fetchedOk({ http_status: null, fetched_via: 'parallel-extract' })).toBe(false);
    expect(fetchedOk({ http_status: null })).toBe(false);
    expect(fetchedOk({ http_status: 404, fetched_via: 'parallel-extract', extract_id: 'extract_1' })).toBe(false);
    expect(fetchedOk({ http_status: null, fetched_via: 'browser', extract_id: 'extract_1' })).toBe(false);
  });

  it('sources-log only contains URLs that are cited', () => {
    const cited = new Set(files.flatMap(({ data }) => citedUrls(data)));
    for (const url of Object.keys(sourcesLog)) expect(cited.has(url), url).toBe(true);
  });

  it('rejects broken referential integrity', () => {
    const { data, file } = files.find((f) => f.data.items.some((i) => i.section === 'action'));
    const bad = structuredClone(data);
    bad.items.push({ ...structuredClone(bad.items.find((i) => i.section === 'action')), id: 'bad-action', advances: ['does-not-exist'], topics: ['no-such-topic'] });
    const errors = validatePolitician(bad, file);
    expect(errors.some((e) => e.includes('advances unknown item does-not-exist'))).toBe(true);
    expect(errors.some((e) => e.includes('unknown topic no-such-topic'))).toBe(true);
  });

  it('rejects an invalid status and a non-https source', () => {
    const { data, file } = files[0];
    const bad = structuredClone(data);
    bad.items[0].status = 'done';
    bad.items[0].sources[0].url = 'http://example.org/';
    expect(validatePolitician(bad, file).length).toBeGreaterThan(0);
  });
});
