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
  { name: 'RepairWiki', home: 'https://repair.wiki/' },
  { name: 'ManualsOnline', home: 'https://www.manualsonline.com/' },
  { name: 'Manualzz', home: 'https://manualzz.com/' },
  { name: 'ManualsDir', home: 'https://www.manualsdir.com/' },
  { name: 'UserManual.wiki', home: 'https://usermanual.wiki/' },
  { name: 'FCC ID, wireless device manuals', home: 'https://fccid.io/' },
  { name: 'Bitsavers, old computer manuals', home: 'https://bitsavers.org/' },
  { name: 'YouTube repair videos', home: 'https://www.youtube.com/', search: (q) => `https://www.youtube.com/results?search_query=${q}+repair` },
  { name: 'Google, PDF results only', home: 'https://www.google.com/', search: (q) => `https://www.google.com/search?q=${q}+manual+filetype%3Apdf` },
];
// Not about manuals, so it is listed only where there is no search: never as somewhere to go after finding nothing.
const DIRECTORY = { name: 'FMHY, a general link directory', home: 'https://fmhy.net/' };

export function elsewhere(q = '') {
  const words = encodeURIComponent(String(q).trim().slice(0, 100));
  return (words ? SITES : [...SITES, DIRECTORY]).map((s) => ({ name: s.name, url: words && s.search ? s.search(words) : s.home, carriesSearch: Boolean(words && s.search) }));
}

// Fields we do not index: the search leads to the best place for them instead. Carmaker addresses come from
// third-party lists and have not been opened from the build environment.
const gm = (brand) => `https://www.${brand}.com/support/vehicle/manuals-guides`;
const MOPAR = 'https://www.mopar.com/en-us/care/owners-manual.html';
const CAR_MAKERS = {
  Acura: 'https://mygarage.honda.com/s/manuals-search?brand=acura',
  Audi: 'https://ownersmanual.audiusa.com/',
  BMW: 'https://www.bmwusa.com/owners-manuals.html',
  Buick: gm('buick'),
  Cadillac: gm('cadillac'),
  Chevrolet: gm('chevrolet'),
  GMC: gm('gmc'),
  Chrysler: MOPAR,
  Dodge: MOPAR,
  Fiat: MOPAR,
  Jeep: MOPAR,
  Genesis: 'https://owners.genesis.com/us/en/resources/manuals-warranties.html',
  Honda: 'https://owners.honda.com/',
  Hyundai: 'https://owners.hyundaiusa.com/content/myhyundai/us/en/resources/manuals-warranties.html',
  Kia: 'https://owners.kia.com/content/owners/en/manuals.html',
  Lexus: 'https://www.lexus.com/My-Lexus/resources',
  Volkswagen: 'https://www.vw.com/en/owners-and-services/about-my-vehicle/owners-manuals.html',
};
const OTHER_FIELDS = [
  // IKEA forbids links deep into its own site, so IKEA searches go to archives that hold its instructions.
  { words: /\bikea\b.*\bbilly\b|\bbilly\b.*\bikea\b/i, name: 'IKEA BILLY manuals on ManualsLib', url: 'https://www.manualslib.com/products/Ikea-Billy-8705628.html' },
  { words: /\bikea\b/i, name: 'IKEA manuals on ManualsLib', url: 'https://www.manualslib.com/brand/ikea/' },
  { words: /\blego\b/i, name: 'LEGO building instructions', url: 'https://www.lego.com/en-us/service/building-instructions' },
  { words: /\b(car|truck|motorcycle|toyota|ford|nissan|mazda|subaru|tesla)\b/i, name: 'Car manuals at the Internet Archive', url: 'https://archive.org/details/manuals' },
  { words: /\b(mower|chainsaw|tractor|drill|saw|sewing)\b/i, name: 'Tool and yard manuals on ManualsLib', url: 'https://www.manualslib.com/' },
];

// The one place to send a search that belongs to a field we do not index, or null.
export function bestPlace(q = '') {
  const text = String(q);
  const make = Object.keys(CAR_MAKERS).find((m) => new RegExp(`\\b${m}\\b`, 'i').test(text));
  if (make) return { name: `${make} owner's manuals`, url: CAR_MAKERS[make] };
  const field = OTHER_FIELDS.find((f) => f.words.test(text));
  return field ? { name: field.name, url: field.url } : null;
}
