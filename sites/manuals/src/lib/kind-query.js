// "samsung tv", "bosch dishwasher", "washing machine": a brand and a kind of device, or a kind alone. Those searches have
// a page of their own, so they go to it. Every word has to be accounted for; a model number is left to the search.
import { normalize } from './names.js';

const WORDS = {
  televisions: 'tv television smarttv oledtv ledtv lcdtv plasmatv monitor computermonitor',
  'video-players': 'dvdplayer bluray blurayplayer vcr videorecorder dvdrecorder',
  consoles: 'console gameconsole gamesconsole',
  'home-audio': 'soundbar stereo receiver amplifier speaker smartspeaker hifi turntable recordplayer',
  'car-audio': 'carstereo carradio caraudio',
  'portable-audio': 'headphone earbud earphone',
  instruments: 'synthesizer synth digitalpiano',
  'pro-audio': 'microphone audiointerface djcontroller mixer',
  cameras: 'camera digitalcamera camcorder',
  phones: 'phone smartphone cellphone mobilephone tablet',
  watches: 'smartwatch fitnesstracker',
  computers: 'laptop notebook computer pc',
  printers: 'printer scanner',
  network: 'router wifirouter modem',
  dishwashers: 'dishwasher',
  refrigerators: 'fridge refrigerator freezer fridgefreezer',
  laundry: 'washer dryer washingmachine tumbledryer washerdryer clothesdryer',
  cooking: 'oven stove range cooker cooktop microwave microwaveoven',
  'espresso-machine': 'espressomachine coffeemachine',
  'air-conditioners': 'airconditioner heater thermostat airpurifier',
  vacuums: 'vacuum vacuumcleaner robotvacuum hoover',
};
const KIND_OF = new Map(Object.entries(WORDS).flatMap(([kind, words]) => words.split(' ').map((w) => [w, kind])));
const kindOf = (word) => KIND_OF.get(word) ?? KIND_OF.get(word.replace(/s$/, '')) ?? null;

// { brand: slug or null, kind: slug }, or null when any word is something else.
export function kindQuery(brands, q) {
  const words = String(q ?? '').split(/\s+/).map(normalize).filter(Boolean);
  while (['manual', 'manuals'].includes(words.at(-1))) words.pop();
  if (!words.length || words.length > 6) return null;
  const alone = kindOf(words.join(''));
  if (alone) return { brand: null, kind: alone };
  const bySlug = new Map(brands.map((b) => [normalize(b.name), b.slug]));
  for (let i = 1; i < words.length; i += 1) {
    const front = words.slice(0, i).join('');
    const back = words.slice(i).join('');
    if (bySlug.has(front) && kindOf(back)) return { brand: bySlug.get(front), kind: kindOf(back) };
    if (bySlug.has(back) && kindOf(front)) return { brand: bySlug.get(back), kind: kindOf(front) };
  }
  return null;
}
