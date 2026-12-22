// Other places to look, shown on every page and not only after a miss. Where the site takes a search in its address we
// carry the visitor's words over; otherwise we link to its front page. We only link: nothing is fetched from them.
const SITES = [
  { name: 'Internet Archive', home: 'https://archive.org/details/manuals', search: (q) => `https://archive.org/search?query=${q}` },
  { name: 'ManualsBase', home: 'https://www.manualsbase.com/', search: (q) => `https://www.manualsbase.com/manual/search/?q=${q}` },
  { name: 'iFixit repair guides', home: 'https://www.ifixit.com/Guide', search: (q) => `https://www.ifixit.com/Search?query=${q}` },
  { name: 'Manuals+', home: 'https://manuals.plus/deep-search', search: (q) => `https://manuals.plus/deep-search?query=${q}` },
  { name: 'ManualsLib', home: 'https://www.manualslib.com/' },
  { name: 'HiFi Engine', home: 'https://www.hifiengine.com/library.shtml' },
  { name: 'Notice Facile', home: 'https://www.notice-facile.com/en' },
];

export function elsewhere(q = '') {
  const words = encodeURIComponent(String(q).trim().slice(0, 100));
  return SITES.map((s) => ({ name: s.name, url: words && s.search ? s.search(words) : s.home, carriesSearch: Boolean(words && s.search) }));
}
