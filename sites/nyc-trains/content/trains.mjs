// Every train on the learn pages. Facts carry their sources; `art` is what the tile drawing needs (lengths in feet).
// Lines follow the MTA where it says, else NOTES.md (usual assignments, checked 2026-12-22).
export const CHECKED = 'December 24, 2026';

export const SOURCES = {
  capital: ['MTA, 2025-2029 capital plan', 'https://www.mta.info/document/174186'],
  r211d: ['MTA, R211 cars arrive on the D, July 2026', 'https://www.mta.info/press-release/mta-announces-rollout-of-first-r211-train-cars-d-line'],
  r211k: ['MTA board report, October 2026', 'https://www.mta.info/document/225436'],
  r262: ['MTA, seeking builders for new subway cars', 'https://www.mta.info/press-release/icymi-governor-hochul-announces-mta-seeking-companies-build-2390-subway-cars-largest'],
  roster: ['Consist, New York City Subway fleet roster', 'https://consist-na.com/operators/nyct'],
  r62: ['nycsubway.org, R-62 and R-62A', 'https://www.nycsubway.org/wiki/R-62_(Kawasaki)_--_R-62A_(Bombardier)'],
  r68: ['Wikipedia, R68', 'https://en.wikipedia.org/wiki/R68_(New_York_City_Subway_car)'],
  r142: ['Wikipedia, R142', 'https://en.wikipedia.org/wiki/R142_(New_York_City_Subway_car)'],
  r143: ['Wikipedia, R143', 'https://en.wikipedia.org/wiki/R143_(New_York_City_Subway_car)'],
  ntt: ['nycsubway.org, New Technology Trains', 'https://www.nycsubway.org/cars/r142.html'],
  r160: ['Kawasaki, first R160 delivered, 2006', 'https://global.kawasaki.com/en/corp/newsroom/news/detail/ba_c3061115.html'],
  r179: ['New York City Comptroller, audit of the R179 contract', 'https://comptroller.nyc.gov/reports/audit-report-on-the-new-york-city-transit-authoritys-oversight-of-its-agreement-with-bombardier-transit-corporation-for-the-design-production-and-delivery-of-the-r179-subway-cars'],
  r188: ['Kawasaki, the R188 order, 2010', 'https://global.kawasaki.com/en/corp/newsroom/news/detail/new_york_city_transit_to_order_new_model_subway_cars.html'],
  sir: ['MTA, all R211S cars in service, September 2025', 'https://www.mta.info/press-release/mta-announces-all-r211s-train-cars-service-staten-island-railway'],
  lirr: ['Wikipedia, LIRR rolling stock', 'https://en.wikipedia.org/wiki/Long_Island_Rail_Road_rolling_stock'],
  m7: ['Wikipedia, M7', 'https://en.wikipedia.org/wiki/M7_(railcar)'],
  m9: ['International Railway Journal, M9 enters service, 2019', 'https://www.railjournal.com/regions/north-america/long-island-rail-road-m9-emus-enter-service'],
  m9a: ['New York State, M9A order, June 2025', 'https://www.governor.ny.gov/news/governor-hochul-announces-mta-purchase-more-300-modern-commuter-railcars'],
  m8: ['Connecticut DOT, the M8 cars', 'https://portal.ct.gov/dot/ctdot-press-releases/archive/2016/mta-metro-north-railroad-to-receive-up-to-94-additional-m8-cars-for-the-new-haven-line'],
  pa5: ['Kawasaki, first PA5 cars delivered, 2009', 'https://global.kawasaki.com/en/corp/newsroom/news/detail/ba_c3090729_1.html'],
  pa5b: ['PATH capital program paper', 'https://dspace.njstatelib.org/server/api/core/bitstreams/0cb2da3c-3d1c-4002-88e7-302338b6eadd/content'],
  fleet: ['New York Transit Museum, about the trains', 'https://www.nytransitmuseum.org/about-the-trains'],
  lov: ['New York Transit Museum, the Lo-Vs', 'https://www.nytransitmuseum.org/meet-the-lovs'],
  arnine: ['New York Transit Museum, the Arnines', 'https://www.nytransitmuseum.org/meet-the-arnines/'],
  birds: ['New York Transit Museum, the Redbirds', 'https://www.nytransitmuseum.org/meet-the-birds'],
  r32: ['New York Transit Museum, R32 farewell', 'https://www.nytransitmuseum.org/R32'],
  r42: ['New York Transit Museum, R42 farewell', 'https://www.nytransitmuseum.org/R42'],
};

const steel = (ft, doors, more) => ({ ft, doors, body: 'steel', ...more });
const ribbed = (ft, doors, more) => ({ ft, doors, body: 'steel', ribbed: true, ...more });
const rail = (more) => ({ ft: 85, doors: 2, body: 'steel', windows: 'many', ...more });

export const GROUPS = [
  {
    id: 'subway', title: 'On the subway now',
    lede: 'The numbered lines and the 42 St shuttle use shorter, narrower cars, about 51 feet long. The lettered lines use cars of 60 or 75 feet.',
    trains: [
      { id: 'r46', name: 'R46', years: '1975 to 1978', builder: 'Pullman-Standard', lines: 'A, C, N, Q, R and W', art: ribbed(75, 4),
        text: 'The oldest cars still carrying riders. In 2026 the MTA measured how far each model goes between breakdowns: an R46 managed about 58,700 miles and a new R211 about 294,000.', src: ['r211d', 'r211k'] },
      { id: 'r62', name: 'R62 and R62A', years: '1983 to 1987', builder: 'Kawasaki in Japan (R62) and Bombardier (R62A)', lines: '1, 3, 6 and the 42 St shuttle', art: ribbed(51, 3),
        text: 'The R62 was the first New York subway car not built by an American company. The MTA has asked builders to bid on new cars to replace both.', src: ['r62', 'capital', 'r262'] },
      { id: 'r68', name: 'R68 and R68A', years: '1985 to 1989', builder: 'Westinghouse-Amrail in France (R68) and Kawasaki (R68A)', lines: 'B, D, N and W', art: ribbed(75, 4),
        text: '625 long, heavy cars: 425 R68s and 200 R68As. The first one to arrive could not get round a curve on the freight track in Brooklyn, and the curve had to be rebuilt. R211s are now replacing them.', src: ['r68', 'r211d', 'roster'] },
      { id: 'r142', name: 'R142 and R142A', years: '1999 to 2003', builder: 'Bombardier (R142) and Kawasaki (R142A)', lines: '2, 4 and 5', art: steel(51, 3),
        text: 'The first of the cars with recorded station announcements and lit maps that show your next stop. They replaced the last of the Redbirds. 1,030 R142s were built.', src: ['r142', 'ntt'] },
      { id: 'r143', name: 'R143', years: '2001 to 2003', builder: 'Kawasaki', lines: 'L', art: steel(60, 4),
        text: '212 cars bought for the L, which was re-signalled so that computers could space the trains. They started carrying riders in February 2002.', src: ['r143', 'ntt'] },
      { id: 'r160', name: 'R160', years: '2006 to 2010', builder: 'Alstom and Kawasaki', lines: 'E, F, J, L, M, R and Z', art: steel(60, 4),
        text: 'The largest single model on the subway, with about 1,660 cars.', src: ['r160', 'roster'] },
      { id: 'r179', name: 'R179', years: '2016 to 2019', builder: 'Bombardier', lines: 'A, C, J, M and Z', art: steel(60, 4),
        text: '318 cars that arrived very late. Welding faults and failed tests put the order almost three years behind.', src: ['r179'] },
      { id: 'r188', name: 'R188', years: '2011 to 2016', builder: 'Kawasaki', lines: '7', art: steel(51, 3),
        text: 'Made for the 7 and its computer signals. Most began as R142A cars that were converted.', src: ['r188', 'ntt'] },
      { id: 'r211', name: 'R211', years: '2021 to now', builder: 'Kawasaki', lines: 'A, B, C, D, G, the Rockaway shuttle and the Staten Island Railway', art: steel(60, 4, { front: '#0f1a2e' }),
        text: 'The newest car, with wider doors. The 1,000th arrived in October 2026. Twenty of them are open inside from car to car, so you can walk the train.', src: ['r211k', 'r211d', 'sir'] },
    ],
  },
  {
    id: 'rail', title: 'On the railroads',
    lede: 'The Long Island Rail Road, Metro-North and PATH run their own cars. Commuter cars are about 85 feet long, with more seats and fewer doors.',
    trains: [
      { id: 'm3', name: 'M3', years: '1984 to 1986', builder: 'Budd', lines: 'Long Island Rail Road and Metro-North', art: rail({ front: '#f2c230' }),
        text: 'The oldest electric cars on both railroads. New M9A cars are meant to replace them.', src: ['lirr', 'm9a'] },
      { id: 'm7', name: 'M7', years: '1999 to 2006', builder: 'Bombardier', lines: 'Long Island Rail Road and Metro-North', art: rail({ stripe: '#1d5fa8' }),
        text: 'The car you are most likely to ride on Long Island, which has 836 of them. The two railroads need different versions, because one picks up power from the top of the third rail and the other from underneath.', src: ['m7', 'lirr'] },
      { id: 'm9', name: 'M9', years: '2019 to now', builder: 'Kawasaki', lines: 'Long Island Rail Road', art: rail({ front: '#15233b', stripe: '#1d5fa8' }),
        text: 'The first new Long Island cars in 17 years, with power sockets at every row. 316 of the follow-up M9A are on order from Alstom.', src: ['m9', 'm9a'] },
      { id: 'm8', name: 'M8', years: '2011 to now', builder: 'Kawasaki', lines: 'Metro-North New Haven Line', art: rail({ stripe: '#c8102e', pole: true }),
        text: 'Built to change power on the move. It takes third rail power between Grand Central and Pelham, then raises an arm to the overhead wire for Connecticut.', src: ['m8'] },
      { id: 'pa5', name: 'PA5', years: '2009 to 2012', builder: 'Kawasaki, in Yonkers', lines: 'PATH', art: steel(51, 3, { stripe: '#d93a30' }),
        text: 'All 350 cars of the PATH fleet were replaced by this one model.', src: ['pa5', 'pa5b'] },
    ],
  },
  {
    id: 'retired', title: 'Gone, but not forgotten',
    lede: 'The New York Transit Museum keeps examples of these and still runs some of them on special trips.',
    trains: [
      { id: 'standard', name: 'BMT Standard', years: 'In service 1914 to 1969', builder: 'American Car and Foundry and Pressed Steel', lines: 'Brooklyn lines', art: { ft: 67, doors: 3, body: '#5b4a35' },
        text: 'A wide steel car with 78 seats, bought when Brooklyn trains were badly crowded. It brought in roll signs that showed where the train was going.', src: ['fleet'] },
      { id: 'lov', name: 'Lo-V', years: 'Built 1916 to 1925, last retired 1969', builder: 'Pressed Steel, American Car and Foundry, and Pullman', lines: 'The numbered lines', art: { ft: 51, doors: 3, body: '#3c4a3e', roof: 'arch' },
        text: 'Named for its low-voltage controls, which were safer for the crew. The last ones ran on the Third Avenue elevated in the Bronx.', src: ['lov'] },
      { id: 'arnine', name: 'R1 to R9, the Arnines', years: 'In service 1932 to 1977', builder: 'American Car and Foundry, Pullman-Standard and Pressed Steel', lines: 'The IND lines', art: { ft: 60, doors: 4, body: '#2f4a3a', roof: 'arch' },
        text: 'Bought for the city’s own subway, the IND. They were longer than the older numbered-line cars and riders could walk between them.', src: ['arnine', 'fleet'] },
      { id: 'redbird', name: 'Redbirds', years: '1959 to 2003', builder: 'American Car and Foundry and others', lines: 'Every numbered line and some lettered ones', art: { ft: 51, doors: 3, body: '#a3262a' },
        text: 'Nine look-alike models that got their name from the deep red paint they wore from 1984. There were nearly 2,000 of them.', src: ['birds'] },
      { id: 'r32', name: 'R32 Brightliner', years: '1964 to 2022', builder: 'Budd', lines: 'Many lettered lines', art: ribbed(60, 4, { bright: true }),
        text: '600 cars with rippled stainless steel sides. They lasted 58 years.', src: ['r32'] },
      { id: 'r42', name: 'R42', years: '1969 to 2020', builder: 'St. Louis Car Company', lines: 'BMT and IND lines', art: steel(60, 4, { stripe: '#1f5fbf', front: '#1f5fbf' }),
        text: 'The first cars delivered with air conditioning in every one. A pair kept by the museum is from the car chase in The French Connection.', src: ['r42'] },
    ],
  },
];
