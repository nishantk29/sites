// Turns a raw archive title into { brand, model, type, kind }, or null when we cannot be sure enough to show it.
// Dropping an item is better than showing a wrong one: it stays findable through the "search elsewhere" links.
import { BRANDS } from './brands.mjs';
import { classify, deviceFor } from './model-types.mjs';

// First match wins, so the narrower words come first ("microwave oven" before "oven").
const TYPES = [
  ['Phones and tablets', /\b(iphone|ipad|cell ?phone|smartphones?|phone|telephone|tablet|pda|pdas)\b/i],
  ['Computers and printers', /\b(laserjet|deskjet|officejet|bjc|omnibook|macbook|imac|laptop|notebook|computer|desktop|printer|scanner|router|switch|modem|keyboard|server|network)\b/i],
  ['TVs and video', /\b(led|lcd|dlp|plasma|tv|television|projector|monitor|dvd|blu[- ]?ray|vcr)\b/i],
  ['Cameras', /\b(camera|camcorder|lens)\b/i],
  ['Kitchen and laundry', /\b(dishwashers|washing machine|washtower|washer|dryer|refrigerator|freezer|dishwasher|microwave|oven|range|cooktop|blender|mixer grinder|coffee|toaster)\b/i],
  ['Heating, cooling and cleaning', /\b(dehumidifier|vacuum|air conditioner|furnace|heater|thermostat|humidifier|purifier|fan)\b/i],
  ['Audio and DJ', /\b(headphones?|speakers?|amplifier|receiver|stereo|radio|cassette|microphone|mixer|turntable|synthesizer|drums?|keyboard amplifier|soundbar|audio|mp3)\b/i],
  ['Games consoles', /\b(playstation|psp|xbox|game|games|console)\b/i],
  ['Health, fitness and watches', /\b(watch|fitness|treadmill|monitor band|scale)\b/i],
  ['Lawn Mower', /\b(tractor|mower|trimmer|chainsaw|blower|tiller|lawn|garden|hedge|generator)\b/i],
  ['Power Tool', /\b(drill|saw|sander|grinder|nailer|impact driver|jigsaw|planer|router|power tool|cordless)\b/i],
];

// Fields where a good archive already exists: we send people there instead of indexing them.
// Cars and tools are in the library now (2026-12-31); only sewing and toys still go to outside archives.
const LINKED_OUT = /\b(sewing|toys?)\b/i;

// Car and motorcycle makers: their titles are a model name and years ("Honda Civic 1996-2000"), not a model number.
const MAKERS = new Set(['Toyota', 'Honda', 'Ford', 'Chevrolet', 'Nissan', 'BMW', 'Mercedes-Benz', 'Volkswagen', 'Hyundai', 'Kia', 'Mazda', 'Subaru', 'Jeep', 'Dodge', 'Chrysler', 'Volvo', 'Audi', 'Lexus', 'Acura', 'Tesla', 'Suzuki', 'Kawasaki', 'Harley-Davidson', 'Buick', 'Cadillac', 'GMC', 'Pontiac', 'Mitsubishi', 'Land Rover', 'Porsche', 'Fiat', 'Peugeot', 'Renault', 'Infiniti', 'Lincoln', 'Mercury', 'Oldsmobile', 'Ducati', 'Triumph']);
const MOTORCYCLE = /\b(motorcycle|scooter|cbr|cbf|vfr|crf|xr ?\d+|vstrom|gsx|ninja|ducati|harley|davidson|sportster|dyna)\b/i;
// Honda and Suzuki make cars and bikes: their bike codes ("CB1100", "VFR800", "GS500E", "GZ125", "Bandit") say which this is.
const BIKE_CODE = /\b(cb|cbr|vfr|vt|vtx|xr|crf|gs|gsx|gsf|gsr|gz|dr|rm|tm)[ -]?\d{2,4}[a-z]{0,2}\b|\b(bandit|hayabusa|goldwing|gold wing|for motorcycles)\b/i;
const BIKE_BRANDS = new Set(['Honda', 'Suzuki', 'Yamaha', 'Kawasaki', 'BMW']);
// Publisher and workshop books are left out; so is anything about an engine or a tractor alone.
// Roof racks, car stereos and navigation units are not about the vehicle itself.
const NOT_VEHICLE_MANUAL = /\b(haynes|chilton|clymer|bentley|workshop|shop manual|training|tractor|engine|catalog(ue)?|thule|stereo|radio|navigation|audio|roof rack)\b/i;
const FILLER = /^(automobiles?|cars?|trucks?|vehicles?|pages?|\d+(st|nd|rd|th)|s)$/i;
const KIND_WORDS = /\b(factory|service|repair|owner'?s?|users?|operators?|operating|instruction|technical|maintenance|manuals?|guide|handbook|book|supplement|edition|pdf|and|the)\b/gi;

function vehicle(title, brand, kind) {
  if (NOT_VEHICLE_MANUAL.test(title)) return null;
  let rest = title;
  for (const s of SPELLINGS.filter((x) => x.brand === brand)) rest = rest.replace(s.re, '$1');
  // "OCR 242 Pages" is a scan note, not part of the name; repeated words ("2004, 2004") count once.
  const words = [...new Set(rest.replace(/\bocr\b.*$/i, ' ').replace(KIND_WORDS, ' ').replace(/[,:;'"’`]/g, ' ').split(/\s+/).filter((w) => w && !FILLER.test(w)))];
  // A name and a year ("RAV4 2006-2012"), short enough to be a name and not a sentence.
  const isYear = (w) => /^(19|20)\d\d([-–](19|20)?\d\d)?$/.test(w);
  // The year is what says it is a vehicle: Honda also makes mowers and generators with just a model number.
  if (!words.length || words.length > 6 || !words.some((w) => /^(19|20)\d\d/.test(w)) || words.every(isYear)) return null;
  // Years go last ('RAV4 2006-2012'), so a search for the name finds it.
  const model = [...words.filter((w) => !isYear(w)), ...words.filter(isYear)].join(' ').toUpperCase().slice(0, 40);
  const device = brand.name === 'Harley-Davidson' || brand.name === 'Kawasaki' || brand.name === 'Ducati' || brand.name === 'Triumph' || MOTORCYCLE.test(title) || (BIKE_BRANDS.has(brand.name) && BIKE_CODE.test(rest)) ? 'motorcycles' : 'cars';
  return { brand: brand.name, priority: brand.priority, model, models: [model], type: 'Vehicle', device, kind };
}

const KINDS = [
  ['service-manual', /\b(service (manual|notes?|guide)|repair (manual|guide)|workshop manual|tech(nical)? sheet)\b/i],
  ['parts-list', /\b(spare )?parts? (list|catalog(ue)?|manual)\b/i],
  ['quick-start', /\b(quick[- ]?start|quick reference)( guide)?\b/i],
  ['setup-guide', /\b(install(ation)?|set[- ]?up) (manual|guide|instructions)\b/i],
  ['spec-sheet', /\b(spec(ification)?s? sheet|data ?sheet)\b/i],
  ['user-manual', /\b((owner|user|operat(or|ing|ion)|instruction)('|’)?s?('|’)? (manual|guide|book)|user guide|manual|guide|instructions)\b/i],
];

export const KIND_LABEL = {
  'user-manual': 'User manual',
  'quick-start': 'Quick start guide',
  'setup-guide': 'Setup guide',
  'service-manual': 'Service and repair',
  'parts-list': 'Parts list',
  'spec-sheet': 'Spec sheet',
};

// Brands that make one sort of thing, for titles that don't say which.
const BRAND_TYPE = { Roland: 'Audio and DJ', Korg: 'Audio and DJ', Shure: 'Audio and DJ', Dyson: 'Heating, cooling and cleaning', Nintendo: 'Games consoles', IKEA: 'Furniture', Ashley: 'Furniture', 'La-Z-Boy': 'Furniture', Sauder: 'Furniture', 'Bush Furniture': 'Furniture', 'Herman Miller': 'Furniture', Steelcase: 'Furniture', Flexsteel: 'Furniture', Bassett: 'Furniture', Broyhill: 'Furniture', Serta: 'Furniture', 'Sleep Number': 'Furniture', 'Tempur-Pedic': 'Furniture', 'Pottery Barn': 'Furniture', 'Crate & Barrel': 'Furniture', 'Southern Enterprises': 'Furniture', Prepac: 'Furniture' };

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SPELLINGS = BRANDS.flatMap((b) => [b.name, ...b.also].map((s) => ({ brand: b, re: new RegExp(`(^|[^a-z0-9])${escape(s)}(?![a-z0-9])`, 'gi'), length: s.length })))
  // Longest first, so "Pioneer DJ" is not read as "Pioneer".
  .sort((a, b) => b.length - a.length);

// A model number: letters and digits with dashes or slashes, holding at least one digit. Years and sizes are not models.
const MODEL = /^(?=.*\d)[a-z0-9][a-z0-9/.+-]{1,29}$/i;
// Also part and print numbers ("3828ER3052K", "MFL31245109"): they name the paper, not the product.
const NOT_MODEL = /^(19|20)\d\d$|^\d{4}[a-z]{2}\d{4}[a-z]?$|^mfl\d+$|^w1\d{7}$|^\d+(st|nd|rd|th)$|^\d+(\.\d+)?(in|inch|mm|cm|v|w|hz|gb|tb|mb)$/i;
// Words before a model number that belong to it ("DRI 1804" style lines such as "XMAX 400" or "SM 58").
const PREFIX = /^[A-Z]{2,5}$/;
const NOT_PREFIX = new Set(['TV', 'PDA', 'PDAS', 'DVD', 'VCR', 'USB', 'LCD', 'LED', 'HD', 'DJ', 'MP', 'PC', 'AC', 'DC', 'THE', 'FOR']);

export function clean(raw) {
  // "Toyota Avensis owner's manual (AVENSIS_EE (OM20B44E))": bracketed codes are print numbers, not models.
  let title = String(raw.title ?? '').replace(/_/g, ' ');
  // Inside a model number they go without splitting it: "WD(M)-10220(5)FD" is WD-10220FD.
  for (let prev = ''; prev !== title; ) { prev = title; title = title.replace(/(?<=\S)\([^()]{0,8}\)(?![a-z]{3})/g, '').replace(/\([^()]*\)|\[[^[\]]*\]/g, ' '); }
  // Some uploads lose the space: "washing machineWD-A1226ED".
  title = title.replace(/(machine|washer|dryer)(?=[A-Z]{2})/g, '$1 ').replace(/\s+/g, ' ').trim();

  if (LINKED_OUT.test(title)) return null;

  // A car maker named inside another brand's title ("Pioneer stereo for Honda") loses to that other brand.
  const hits = SPELLINGS.filter((s) => { s.re.lastIndex = 0; return s.re.test(title); });
  const hit = hits.find((s) => !MAKERS.has(s.brand.name)) ?? hits[0];
  if (!hit) return null;
  const { brand } = hit;

  const kind = KINDS.find(([, re]) => re.test(title))?.[0];
  if (!kind) return null;

  if (MAKERS.has(brand.name)) return vehicle(title, brand, kind);

  let rest = title;
  for (const s of SPELLINGS.filter((x) => x.brand === brand)) rest = rest.replace(s.re, '$1');
  for (const [, re] of KINDS) rest = rest.replace(new RegExp(re.source, 'gi'), ' ');
  // "A/B/C" lists several models; "WM2233H*" stands for every finish of WM2233H.
  const words = rest.replace(/\*+[A-Z]{0,3}/g, ' ').replace(/[,:;'"’]| - /g, ' ').split(/\s+/).filter(Boolean)
    .flatMap((w) => {
      const parts = w.split('/');
      // "WD-S8010/N8010": the later ones leave off the letters they share.
      const lead = parts[0].match(/^[a-z]+-(?=[a-z])/i)?.[0] ?? '';
      const whole = parts.filter((x) => /^([a-z]+-)?[a-z]+-?\d[a-z0-9-]{2,}$/i.test(x))
        .map((x) => (lead && !x.includes('-') ? lead + x : x));
      return whole.length > 1 ? whole : [parts.length > 1 && parts.at(-1).length < 3 ? parts[0] : w];
    });

  const isModel = (w) => MODEL.test(w) && !NOT_MODEL.test(w);
  const at = words.findIndex(isModel);
  if (at < 0) return null;
  let model = words[at];
  const before = words[at - 1];
  if (/^\d+$/.test(model)) {
    // A bare number needs its letters ("XMAX 400"); on its own it is as likely a page count or a series.
    if (before && PREFIX.test(before) && !NOT_PREFIX.has(before)) model = `${before} ${model}`;
    else if (model.length < 4) return null;
  } else if (before && /^[A-Z]{2,4}$/.test(before) && !NOT_PREFIX.has(before)) {
    model = `${before} ${model}`;
  }
  // Model numbers listed one after another share the manual ("WM2277H WM2077CW WM2177H").
  const models = [model];
  for (let i = at + 1; i < words.length && /^([a-z]+-)?[a-z]+-?\d[a-z0-9-]{2,}$/i.test(words[i]) && isModel(words[i]); i += 1) models.push(words[i]);

  const byTitle = TYPES.find(([, re]) => re.test(title))?.[0] ?? BRAND_TYPE[brand.name];
  const sorted = byTitle ? { type: byTitle, device: byTitle === 'Furniture' ? 'furniture' : deviceFor(byTitle, brand.name, model) } : classify({ brand: brand.name, model, subjects: raw.subject });
  const type = sorted?.type ?? 'Everything else', device = sorted?.device ?? null;
  return { brand: brand.name, priority: brand.priority, model: model.toUpperCase(), models: [...new Set(models.map((m) => m.toUpperCase()))], type, device, kind };
}
