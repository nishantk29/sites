// The device types people browse by. A catalog category belongs to one; anything new and unlisted falls to "Home and cleaning"
// until it is added here.
export const GROUPS = [
  ['cars', 'Cars', ['Vehicle']],
  ['phones', 'Phones and wearables', ['Smartphone', 'Phone', 'Tablet', 'E-reader', 'Smartwatch', 'Fitness Tracker', 'Power bank']],
  ['computers', 'Computers', ['Laptop', 'Single-board computer', 'Monitor', 'Keyboard', 'DJ software']],
  ['tv', 'TV and games', ['OLED TV', 'Streaming device', 'Streaming player', 'Smart display', 'Game Console']],
  ['audio', 'Audio', ['Headphones', 'Earbuds', 'Smart speaker', 'Bluetooth Speaker', 'Portable speaker', 'Soundbar', 'Studio monitor', 'Microphone', 'Audio interface']],
  ['dj', 'DJ and music', ['DJ controller', 'Standalone DJ system', 'DJ media player', 'DJ mixer', 'All-in-one DJ system', 'Mixing console', 'Drum machine']],
  ['cameras', 'Cameras', ['Mirrorless Camera']],
  ['kitchen', 'Kitchen', ['Espresso Machine', 'Dishwasher', 'Multi-Cooker', 'French Door Refrigerator']],
  ['cleaning', 'Home and cleaning', ['Cordless Vacuum', 'Robot Vacuum', 'Robot vacuum', 'Air purifier', 'Hair Styler']],
  ['smarthome', 'Smart home', ['Z-Wave sensor', 'Smart plug', 'Contact sensor', 'Smart hub', 'Video doorbell', 'Smart bulb', 'Light strip', 'Smart relay', 'Security camera', 'Home security', 'Tracker', 'Thermostat', 'Thermometer / hygrometer']],
  ['networking', 'Networking', ['Wi-Fi router', 'Router', 'Mesh Wi-Fi', 'Access point']],
  ['tools', 'Tools and garden', ['Power Tool', 'Lawn Mower']],
  // Only the Internet Archive library has these (src/lib/directory.js sorts its rows in). They borrow a drawing until they get their own.
  ['furniture', 'Furniture', [], 'cleaning'],
  ['other', 'Everything else', [], 'smarthome'],
].map(([slug, name, categories, drawing]) => ({ slug, name, categories, drawing: drawing ?? slug }));

const BY_CATEGORY = new Map(GROUPS.flatMap((g) => g.categories.map((c) => [c, g])));
export const groupOf = (entry) => BY_CATEGORY.get(entry.category) ?? GROUPS.find((g) => g.slug === 'cleaning');

export const LETTERS = [...'abcdefghijklmnopqrstuvwxyz', '0-9'];
export const letterOf = (name) => (/^[a-z]/i.test(name) ? name[0].toLowerCase() : '0-9');
