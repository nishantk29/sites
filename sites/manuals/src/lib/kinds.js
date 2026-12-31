// Kinds of device inside each group: the second step of the path group, kind, brand, model. A kind has a short, plain
// label, the group it belongs to, and a line on where to find the model number on that sort of device. The library's
// rows carry a kind slug (docs.device); the catalog's models get one from their category.
// [slug, label, group slug, where to find the model number]
export const KINDS = [
  ['televisions', 'Televisions and monitors', 'tv', 'On a sticker on the back, or in Settings, then Support, then About this TV.'],
  ['video-players', 'Video players and recorders', 'tv', 'On the sticker on the back or the underside.'],
  ['consoles', 'Games consoles', 'tv', 'On the sticker on the underside or the back.'],
  ['home-audio', 'Stereos and home audio', 'audio', 'On the sticker on the back panel, next to the power socket.'],
  ['car-audio', 'Car audio', 'audio', 'On the front of the unit; slide it out of the dash for the label on the side.'],
  ['portable-audio', 'Portable audio and headphones', 'audio', 'On the underside, inside the battery door, or on the headband.'],
  ['instruments', 'Keyboards and instruments', 'audio', 'On the underside or the back, near the power input.'],
  ['pro-audio', 'Microphones, mixers and DJ gear', 'audio', 'On the underside or back panel.'],
  ['cameras', 'Cameras and camcorders', 'cameras', 'Under the camera, or inside the battery door.'],
  ['phones', 'Phones and tablets', 'phones', 'In Settings, then About; or on the back or under the battery.'],
  ['watches', 'Watches and fitness', 'phones', 'On the back of the case.'],
  ['computers', 'Computers and laptops', 'computers', 'On the sticker under the laptop or on the back of the case.'],
  ['printers', 'Printers and scanners', 'computers', 'On the front or top of the printer, or inside the cover.'],
  ['network', 'Routers and network gear', 'computers', 'On the sticker on the underside.'],
  ['dishwashers', 'Dishwashers', 'kitchen', 'On the edge of the door or inside the tub, on the rating plate.'],
  ['refrigerators', 'Refrigerators and freezers', 'kitchen', 'Inside the fridge on the left wall, or on the frame at the door.'],
  ['laundry', 'Washers and dryers', 'kitchen', 'Inside the door, or on the back edge of the top.'],
  ['cooking', 'Ovens, ranges and microwaves', 'kitchen', 'On the frame around the oven door, or inside the microwave door.'],
  ['espresso-machine', 'Espresso machines', 'kitchen', 'On the underside, or inside the water tank.'],
  ['small-kitchen', 'Small kitchen appliances', 'kitchen', 'On the underside or the back.'],
  ['kitchen-appliances', 'Other kitchen and laundry appliances', 'kitchen', 'Look for a rating plate with a model number on the back or inside the door.'],
  ['air-conditioners', 'Air conditioners and heating', 'cleaning', 'On the rating plate on the side or back of the unit.'],
  ['vacuums', 'Vacuums and floor care', 'cleaning', 'On the underside, or behind the dust bin.'],
  ['cars', 'Cars and trucks', 'cars', 'In the driver\'s door jamb, on the dashboard by the windscreen (the VIN), or on the registration. Manuals are by make, model and year.'],
  ['motorcycles', 'Motorcycles and scooters', 'cars', 'On the frame near the steering head, or on the registration. Manuals are by make, model and year.'],
  ['power-tools', 'Power tools', 'tools', 'On the rating plate on the housing, often near the handle or under the battery.'],
  ['lawn-garden', 'Lawn and garden machines', 'tools', 'On the rating plate on the frame, or in the owner\'s manual\'s first page.'],
  ['furniture', 'Furniture', 'furniture', 'On the label on the back or the underside, or on the instruction sheet.'],
];

const BY_SLUG = new Map(KINDS.map((k) => [k[0], { slug: k[0], label: k[1], group: k[2], tip: k[3] }]));
export const kindBySlug = (slug) => BY_SLUG.get(slug) ?? null;
export const kindsInGroup = (group) => [...BY_SLUG.values()].filter((k) => k.group === group);

// The catalog's own categories (src/groups.js) mapped to a kind.
const CATEGORY_KIND = {
  'OLED TV': 'televisions', Monitor: 'televisions', 'Streaming device': 'televisions', 'Streaming player': 'televisions', 'Game Console': 'consoles',
  Headphones: 'portable-audio', Earbuds: 'portable-audio', 'Smart speaker': 'home-audio', 'Bluetooth Speaker': 'home-audio', 'Portable speaker': 'portable-audio', Soundbar: 'home-audio',
  'Studio monitor': 'pro-audio', Microphone: 'pro-audio', 'Audio interface': 'pro-audio', 'DJ controller': 'pro-audio', 'Standalone DJ system': 'pro-audio', 'DJ media player': 'pro-audio', 'DJ mixer': 'pro-audio', 'All-in-one DJ system': 'pro-audio', 'Mixing console': 'pro-audio', 'Drum machine': 'instruments',
  'Mirrorless Camera': 'cameras', Smartphone: 'phones', Phone: 'phones', Tablet: 'phones', 'E-reader': 'phones', Smartwatch: 'watches', 'Fitness Tracker': 'watches',
  Laptop: 'computers', 'Single-board computer': 'computers', Keyboard: 'computers', 'Wi-Fi router': 'network', Router: 'network', 'Mesh Wi-Fi': 'network', 'Access point': 'network',
  Dishwasher: 'dishwashers', 'French Door Refrigerator': 'refrigerators', 'Espresso Machine': 'espresso-machine', 'Multi-Cooker': 'small-kitchen',
  'Cordless Vacuum': 'vacuums', 'Robot Vacuum': 'vacuums', 'Robot vacuum': 'vacuums', 'Air purifier': 'air-conditioners', Thermostat: 'air-conditioners',
};
export const kindOfCategory = (category) => CATEGORY_KIND[category] ?? null;
