// Skins: names only. Each skin renames the ten colour sets and their plots; set sizes, rents, card counts, colours,
// letters and the computer players never change. Each set is [set name, ...one name per plot]. Classic has no entry
// here: it uses the names in cards-data.js. City skins use public neighbourhood names; the rest are made up for this game.
import { COLOURS } from './cards-data.js';

export const DEFAULT_SKIN = 'classic';
const KEY = 'property-deal:skin';

const city = (id, title, sets) => ({ id, title, group: 'Cities', sets });

export const SKINS = [
  city('new-york', 'New York', {
    brick: ['Bronx', 'Fordham', 'Riverdale'],
    sky: ['Upper West', 'Lincoln Square', 'Morningside', 'Manhattan Valley'],
    moss: ['Central Park', 'Sheep Meadow', 'The Ramble', 'Great Lawn'],
    plum: ['Harlem', 'Sugar Hill', 'Hamilton Heights', 'Strivers Row'],
    sand: ['Midtown', 'Times Square', 'Hell’s Kitchen', 'Murray Hill', 'Turtle Bay'],
    ink: ['Financial District', 'Wall Street', 'Battery Park'],
    rose: ['Village', 'SoHo', 'Tribeca', 'Chelsea'],
    teal: ['Waterfront', 'DUMBO', 'Red Hook', 'Brooklyn Heights'],
    ember: ['Queens', 'Astoria', 'Flushing', 'Long Island City'],
    frost: ['Coast', 'Coney Island', 'Rockaway', 'Brighton Beach', 'Sheepshead Bay'],
  }),
  city('chicago', 'Chicago', {
    brick: ['The Loop', 'LaSalle Street', 'State Street'],
    sky: ['North Side', 'Lincoln Park', 'Lakeview', 'Old Town'],
    moss: ['Lakefront', 'Grant Park', 'Millennium Park', 'Navy Pier'],
    plum: ['West Side', 'Wicker Park', 'Bucktown', 'Logan Square'],
    sand: ['South Side', 'Hyde Park', 'Bronzeville', 'Pilsen', 'Bridgeport'],
    ink: ['Gold Coast', 'Streeterville', 'River North'],
    rose: ['Near West', 'West Loop', 'Greektown', 'Little Italy'],
    teal: ['Riverwalk', 'Fulton Market', 'Chinatown', 'Printers Row'],
    ember: ['Far North', 'Andersonville', 'Uptown', 'Rogers Park'],
    frost: ['Far South', 'Beverly', 'Pullman', 'South Shore', 'Chatham'],
  }),
  city('los-angeles', 'Los Angeles', {
    brick: ['Downtown LA', 'Bunker Hill', 'Arts District'],
    sky: ['Hollywood Hills', 'Los Feliz', 'Laurel Canyon', 'Silver Lake'],
    moss: ['Griffith Park', 'Echo Park', 'Elysian Park', 'Highland Park'],
    plum: ['Westside', 'Westwood', 'Brentwood', 'Bel Air'],
    sand: ['Beach Cities', 'Venice', 'Santa Monica', 'Marina del Rey', 'Playa Vista'],
    ink: ['The Hills', 'Beverly Hills', 'Mulholland'],
    rose: ['Mid-City', 'Koreatown', 'Fairfax', 'Miracle Mile'],
    teal: ['Harbor', 'San Pedro', 'Wilmington', 'Long Beach'],
    ember: ['Eastside', 'Boyle Heights', 'East LA', 'Lincoln Heights'],
    frost: ['The Valley', 'Studio City', 'Sherman Oaks', 'Encino', 'Burbank'],
  }),
  city('mumbai', 'Mumbai', {
    brick: ['South Mumbai', 'Colaba', 'Fort'],
    sky: ['Marine Drive', 'Nariman Point', 'Churchgate', 'Girgaon'],
    moss: ['Malabar Hill', 'Walkeshwar', 'Breach Candy', 'Pedder Road'],
    plum: ['Central Mumbai', 'Dadar', 'Parel', 'Worli'],
    sand: ['Western Suburbs', 'Bandra', 'Khar', 'Santacruz', 'Juhu'],
    ink: ['Business District', 'Lower Parel', 'Bandra Kurla'],
    rose: ['Old Town', 'Byculla', 'Mazgaon', 'Kalbadevi'],
    teal: ['Harbour', 'Sewri', 'Wadala', 'Chembur'],
    ember: ['North West', 'Andheri', 'Versova', 'Goregaon'],
    frost: ['Far North', 'Malad', 'Borivali', 'Kandivali', 'Dahisar'],
  }),
  city('delhi', 'Delhi', {
    brick: ['Old Delhi', 'Chandni Chowk', 'Daryaganj'],
    sky: ['Central Delhi', 'Connaught Place', 'Janpath', 'Karol Bagh'],
    moss: ['Lutyens Delhi', 'Lodhi Garden', 'Chanakyapuri', 'Golf Links'],
    plum: ['South Delhi', 'Hauz Khas', 'Greater Kailash', 'Saket'],
    sand: ['West Delhi', 'Rajouri Garden', 'Janakpuri', 'Punjabi Bagh', 'Dwarka'],
    ink: ['Diplomatic Enclave', 'Shanti Path', 'Sardar Patel Marg'],
    rose: ['Heritage Quarter', 'Mehrauli', 'Nizamuddin', 'Defence Colony'],
    teal: ['Riverside', 'Yamuna Bank', 'Mayur Vihar', 'Laxmi Nagar'],
    ember: ['North Delhi', 'Civil Lines', 'Kamla Nagar', 'Model Town'],
    frost: ['East Delhi', 'Preet Vihar', 'Shahdara', 'Patparganj', 'Gandhi Nagar'],
  }),
  city('bengaluru', 'Bengaluru', {
    brick: ['Old City', 'Chickpet', 'Basavanagudi'],
    sky: ['Central', 'MG Road', 'Brigade Road', 'Church Street'],
    moss: ['Garden City', 'Cubbon Park', 'Lalbagh', 'Sadashivanagar'],
    plum: ['South', 'Jayanagar', 'JP Nagar', 'Banashankari'],
    sand: ['Tech Corridor', 'Whitefield', 'Marathahalli', 'Bellandur', 'Electronic City'],
    ink: ['Uptown', 'Indiranagar', 'Koramangala'],
    rose: ['North', 'Malleshwaram', 'Hebbal', 'Yelahanka'],
    teal: ['Lakeside', 'Ulsoor', 'Sankey Tank', 'Agara'],
    ember: ['East', 'Frazer Town', 'Cox Town', 'HSR Layout'],
    frost: ['West', 'Rajajinagar', 'Vijayanagar', 'Yeshwanthpur', 'Kengeri'],
  }),
  city('london', 'London', {
    brick: ['East End', 'Whitechapel', 'Bethnal Green'],
    sky: ['North London', 'Camden', 'Islington', 'Hampstead'],
    moss: ['Royal Parks', 'Hyde Park', 'Regent’s Park', 'Green Park'],
    plum: ['West End', 'Soho', 'Covent Garden', 'Mayfair'],
    sand: ['South Bank', 'Southwark', 'Waterloo', 'Bermondsey', 'Borough'],
    ink: ['The City', 'Bank', 'Moorgate'],
    rose: ['Kensington', 'Chelsea', 'Knightsbridge', 'Notting Hill'],
    teal: ['Docklands', 'Canary Wharf', 'Greenwich', 'Wapping'],
    ember: ['South London', 'Brixton', 'Peckham', 'Clapham'],
    frost: ['Outer London', 'Richmond', 'Wimbledon', 'Ealing', 'Croydon'],
  }),
  city('paris', 'Paris', {
    brick: ['Montmartre', 'Pigalle', 'Abbesses'],
    sky: ['Left Bank', 'Saint-Germain', 'Latin Quarter', 'Montparnasse'],
    moss: ['Gardens', 'Luxembourg', 'Tuileries', 'Buttes-Chaumont'],
    plum: ['Le Marais', 'Bastille', 'Place des Vosges', 'Temple'],
    sand: ['Grand Boulevards', 'Opéra', 'Madeleine', 'Saint-Lazare', 'Bonne Nouvelle'],
    ink: ['Golden Triangle', 'Champs-Élysées', 'Avenue Montaigne'],
    rose: ['The Islands', 'Île de la Cité', 'Île Saint-Louis', 'Pont Neuf'],
    teal: ['Canal Saint-Martin', 'République', 'Belleville', 'Oberkampf'],
    ember: ['West Paris', 'Trocadéro', 'Passy', 'Auteuil'],
    frost: ['Outer Paris', 'Batignolles', 'Bercy', 'La Villette', 'Neuilly'],
  }),
  city('berlin', 'Berlin', {
    brick: ['Mitte', 'Alexanderplatz', 'Hackescher Markt'],
    sky: ['Prenzlauer Berg', 'Kollwitzkiez', 'Mauerpark', 'Helmholtzplatz'],
    moss: ['Tiergarten', 'Großer Stern', 'Moabit', 'Hansaviertel'],
    plum: ['Kreuzberg', 'Bergmannkiez', 'Görlitzer Park', 'Oranienstraße'],
    sand: ['Charlottenburg', 'Kurfürstendamm', 'Savignyplatz', 'Westend', 'Wilmersdorf'],
    ink: ['Government Quarter', 'Unter den Linden', 'Gendarmenmarkt'],
    rose: ['Friedrichshain', 'Boxhagener Platz', 'Simon-Dach-Kiez', 'Ostkreuz'],
    teal: ['The Spree', 'Museum Island', 'East Side', 'Treptow'],
    ember: ['Neukölln', 'Schillerkiez', 'Rixdorf', 'Tempelhof'],
    frost: ['The Lakes', 'Wannsee', 'Grunewald', 'Müggelsee', 'Spandau'],
  }),
  city('rome', 'Rome', {
    brick: ['Ancient Rome', 'Colosseo', 'Palatino'],
    sky: ['Centro Storico', 'Pantheon', 'Piazza Navona', 'Campo de’ Fiori'],
    moss: ['Villa Borghese', 'Pincio', 'Parioli', 'Flaminio'],
    plum: ['Trastevere', 'Gianicolo', 'Santa Cecilia', 'Porta Portese'],
    sand: ['Tridente', 'Spanish Steps', 'Via del Corso', 'Piazza del Popolo', 'Trevi'],
    ink: ['Prati', 'Borgo', 'Castel Sant’Angelo'],
    rose: ['Monti', 'Esquilino', 'Celio', 'Aventino'],
    teal: ['The Tiber', 'Testaccio', 'Ostiense', 'Isola Tiberina'],
    ember: ['San Lorenzo', 'Pigneto', 'Termini', 'Nomentano'],
    frost: ['Outer Rome', 'Ostia', 'EUR', 'Appia Antica', 'Garbatella'],
  }),
  city('dubai', 'Dubai', {
    brick: ['Old Dubai', 'Deira', 'Al Fahidi'],
    sky: ['The Creek', 'Bur Dubai', 'Al Seef', 'Creek Harbour'],
    moss: ['Green Belt', 'Al Barsha', 'Al Quoz', 'Umm Suqeim'],
    plum: ['Downtown', 'Business Bay', 'DIFC', 'City Walk'],
    sand: ['Desert', 'Al Qudra', 'Al Marmoom', 'Lahbab', 'Hatta'],
    ink: ['Skyline', 'Sheikh Zayed Road', 'Trade Centre'],
    rose: ['Jumeirah', 'Jumeirah Beach', 'La Mer', 'Kite Beach'],
    teal: ['Marina', 'Dubai Marina', 'JBR', 'Bluewaters'],
    ember: ['The Souks', 'Gold Souk', 'Spice Souk', 'Textile Souk'],
    frost: ['The Palm', 'Palm Jumeirah', 'Al Sufouh', 'Emirates Hills', 'Jumeirah Islands'],
  }),
  city('istanbul', 'Istanbul', {
    brick: ['Old City', 'Sultanahmet', 'Fatih'],
    sky: ['Bosphorus', 'Bebek', 'Arnavutköy', 'Ortaköy'],
    moss: ['Gardens', 'Gülhane', 'Emirgan', 'Yıldız'],
    plum: ['Beyoğlu', 'Galata', 'Cihangir', 'Karaköy'],
    sand: ['Bazaars', 'Grand Bazaar', 'Eminönü', 'Beyazıt', 'Süleymaniye'],
    ink: ['Business District', 'Levent', 'Maslak'],
    rose: ['Nişantaşı', 'Teşvikiye', 'Maçka', 'Şişli'],
    teal: ['Golden Horn', 'Balat', 'Fener', 'Eyüp'],
    ember: ['Asian Side', 'Kadıköy', 'Moda', 'Üsküdar'],
    frost: ['The Islands', 'Büyükada', 'Heybeliada', 'Burgazada', 'Kınalıada'],
  }),
  { id: 'aurelian-reach', title: 'The Aurelian Reach', group: 'Worlds', sets: {
    brick: ['Cinder Marches', 'Ashgate', 'Kilnmoor'],
    sky: ['Windspire', 'Gullcrest', 'High Vane', 'Cloudhold'],
    moss: ['Thornwood', 'Mossmere', 'Briarhollow', 'Fernreach'],
    plum: ['Duskvale', 'Gloamwick', 'Nightbarrow', 'Violet Keep'],
    sand: ['Sunscour Flats', 'Dunewatch', 'Saltwell', 'Brasshaven', 'Mirage Ford'],
    ink: ['Inkdeep', 'Blackwater Hold', 'Hollow Crown'],
    rose: ['Petal Courts', 'Rosemantle', 'Bloomgard', 'Silkbridge'],
    teal: ['Tidereach', 'Coralmouth', 'Kelpharbour', 'Pearlstrand'],
    ember: ['Forgeheart', 'Anvilrun', 'Emberfell', 'Slagmouth'],
    frost: ['Rimewild', 'Glacier Gate', 'Hoarfrost', 'Icewater', 'Whitepeak'],
  } },
  { id: 'vesper-expanse', title: 'The Vesper Expanse', group: 'Worlds', sets: {
    brick: ['Red Drift', 'Cinderlane Station', 'Rustmoon'],
    sky: ['Cirrus Belt', 'Aerolis', 'Highwind Platform', 'Bluehalo'],
    moss: ['Verdant Rings', 'Greenreach', 'Mossfall Colony', 'Lumen Grove'],
    plum: ['Umbral Nebula', 'Violet Spindle', 'Nyxhaven', 'Shadeport'],
    sand: ['Dune Worlds', 'Ochre Prime', 'Sandglass', 'Siltara', 'Amber Mesa'],
    ink: ['Void Citadel', 'Blackstar Keep', 'Null Horizon'],
    rose: ['Coral Court', 'Rosalind Station', 'Blushmoor', 'Petalgate'],
    teal: ['Tidal Moons', 'Aquila Deep', 'Kelpstar', 'Mariner’s Rest'],
    ember: ['Forge Systems', 'Ember Reach', 'Solder Yards', 'Kilnstar'],
    frost: ['Rime Frontier', 'Iceveil', 'Cryos', 'Frostgate', 'Polar Lantern'],
  } },
  { id: 'stadiums', title: 'Stadium Circuit', group: 'Sports', sets: {
    brick: ['Old Grounds', 'Brickworks Field', 'Founders Oval'],
    sky: ['Skyline Domes', 'Summit Dome', 'Lakeside Dome', 'Northgate Dome'],
    moss: ['Ballparks', 'Riverside Ballpark', 'Meadow Park', 'Elm Street Park'],
    plum: ['Arenas', 'Harbour Arena', 'Civic Arena', 'Union Hall'],
    sand: ['Track and Field', 'Westside Track', 'Sandpit Stadium', 'Mile Oval', 'Relay Ground'],
    ink: ['Night Bowls', 'Midnight Bowl', 'Lantern Bowl'],
    rose: ['Courts', 'Centre Court', 'Garden Courts', 'Clay Court'],
    teal: ['Aquatics', 'Bayview Pool', 'Diving Hall', 'Rowing Basin'],
    ember: ['Speedways', 'Red Line Speedway', 'Canyon Circuit', 'Kart Ring'],
    frost: ['Ice Rinks', 'Glacier Rink', 'Polar Centre', 'Frostbite Hall', 'Curling House'],
  } },
];

// Every choice for the setup picker, Classic first.
export const SKIN_CHOICES = [{ id: DEFAULT_SKIN, title: 'Classic', group: 'Classic' }, ...SKINS.map(({ id, title, group }) => ({ id, title, group }))];

const byId = new Map(SKINS.map((s) => [s.id, s]));
export const skinFor = (id) => byId.get(id) ?? null;
export const isSkin = (id) => id === DEFAULT_SKIN || byId.has(id);

// The name a colour set shows under a skin.
export function setName(colour, id) {
  const s = skinFor(id);
  return s ? s.sets[colour][0] : COLOURS[colour].name;
}

// The name a card shows under a skin. Plot ids are p-<colour>-<n>, so plot n takes the skin's nth name for that set.
// Only plots, wilds and tolls name a set; money, actions and buildings keep their names in every skin.
export function cardName(card, id) {
  if (!card || !skinFor(id)) return card ? card.name : '';
  const cs = card.colours ?? [];
  if (card.kind === 'plot') {
    const n = Number(card.id.split('-')[2]);
    return skinFor(id).sets[cs[0]][n] ?? card.name;
  }
  if (card.kind === 'wild') return cs.length > 2 ? card.name : `${setName(cs[0], id)} or ${setName(cs[1], id)} wild`;
  if (card.kind === 'toll') return `Toll: ${setName(cs[0], id)} or ${setName(cs[1], id)}`;
  return card.name;
}

// The skin chosen last time on this device (localStorage), or Classic where storage is refused or the id is unknown.
// Reading globalThis.localStorage can itself throw (blocked storage), so it happens inside the try.
export function loadSkin(store) {
  try { const v = (store ?? globalThis.localStorage)?.getItem(KEY); return isSkin(v) ? v : DEFAULT_SKIN; } catch { return DEFAULT_SKIN; }
}
export function saveSkin(id, store) {
  try { if (isSkin(id)) (store ?? globalThis.localStorage)?.setItem(KEY, id); } catch { /* private mode: the pick still applies to this game */ }
}
