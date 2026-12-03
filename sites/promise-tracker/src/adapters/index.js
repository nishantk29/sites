// Adapter registry. Each adapter is (config, fetch, since, ctx) => docs[],
// where docs are { url, title, date, kind, adapter, summary? } and ctx gives
// { env (for secrets), log(msg), skip(reason) }. Config is plain data in the
// politician file's sourceAdapters.
import nycgovNews from './nycgov-news.js';
import legistar from './legistar.js';
import rss from './rss.js';
import congressGov from './congress-gov.js';
import openstates from './openstates.js';
import firecrawlSearch from './firecrawl-search.js';
import parallelSearch from './parallel-search.js';

export const adapters = {
  'nycgov-news': nycgovNews,
  legistar,
  rss,
  'congress-gov': congressGov,
  openstates,
  'firecrawl-search': firecrawlSearch,
  'parallel-search': parallelSearch,
};
