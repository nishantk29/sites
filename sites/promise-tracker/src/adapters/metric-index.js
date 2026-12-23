// Auto-rating source registry. Each source is (criteria, ctx) => observation,
// where ctx gives { fetch, env, cache, sleep, today } and an observation is
// { ok, exists?, value?, sourceUpdated?, evidenceUrl?, numbers?, ambiguous?, reason?, skipped? }.
// These read official data; they are separate from the document adapters in index.js.
import nycgovPage from './metric-nycgov-page.js';
import socrata from './metric-socrata.js';
import checkbook from './metric-checkbook.js';
import congressBill from './metric-congress-bill.js';
import { DISABLED, disabledSource } from './metric-disabled.js';

export const metricSources = {
  'nycgov-page': nycgovPage,
  'nyc-open-data': socrata,
  'ny-open-data': socrata,
  'checkbook-nyc': checkbook,
  'congress-gov-bill': congressBill,
  ...Object.fromEntries(Object.keys(DISABLED).map((k) => [k, disabledSource(k)])),
};

/** Hosts an auto-rating evidence link may point to (an approval refuses any other). */
export const EVIDENCE_HOSTS = ['www.nyc.gov', 'nyc.gov', 'rentguidelinesboard.cityofnewyork.us', 'rules.cityofnewyork.us', 'legistar.council.nyc.gov', 'data.cityofnewyork.us', 'data.ny.gov', 'www.checkbooknyc.com', 'checkbooknyc.com', 'www.congress.gov', 'congress.gov'];
