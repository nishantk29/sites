// Writes public/data/sample.json from the list below. Run once after editing the list:
//   node scripts/make-sample.mjs
// Genres are approximate and there are no ratings, so the built-in list never claims TMDB numbers.
import fs from 'node:fs';

const TITLES = [
  ['movie', 'Inception', 2010, ['Action', 'Science Fiction', 'Adventure']],
  ['movie', 'The Dark Knight', 2008, ['Drama', 'Action', 'Crime', 'Thriller']],
  ['movie', 'Spirited Away', 2001, ['Animation', 'Family', 'Fantasy']],
  ['movie', 'Paddington 2', 2017, ['Comedy', 'Family', 'Adventure']],
  ['movie', 'Heat', 1995, ['Crime', 'Drama', 'Thriller']],
  ['movie', 'Knives Out', 2019, ['Mystery', 'Comedy', 'Crime']],
  ['movie', 'Arrival', 2016, ['Science Fiction', 'Drama', 'Mystery']],
  ['movie', 'Hunt for the Wilderpeople', 2016, ['Comedy', 'Adventure', 'Drama']],
  ['movie', 'Mad Max: Fury Road', 2015, ['Action', 'Science Fiction', 'Adventure']],
  ['movie', 'Whiplash', 2014, ['Drama', 'Music']],
  ['movie', 'Get Out', 2017, ['Horror', 'Mystery', 'Thriller']],
  ['movie', 'Before Sunrise', 1995, ['Romance', 'Drama']],
  ['movie', 'The Grand Budapest Hotel', 2014, ['Comedy', 'Drama', 'Adventure']],
  ['movie', 'The Fellowship of the Ring', 2001, ['Adventure', 'Fantasy', 'Action']],
  ['movie', 'Coco', 2017, ['Animation', 'Family', 'Music', 'Fantasy']],
  ['movie', 'Chef', 2014, ['Comedy', 'Drama']],
  ['movie', 'The Matrix', 1999, ['Action', 'Science Fiction']],
  ['movie', 'Jaws', 1975, ['Thriller', 'Horror', 'Adventure']],
  ['movie', 'Hidden Figures', 2016, ['Drama', 'History']],
  ['tv', 'Breaking Bad', 2008, ['Drama', 'Crime']],
  ['tv', 'The Bear', 2022, ['Drama', 'Comedy']],
  ['tv', 'Severance', 2022, ['Drama', 'Mystery', 'Sci-Fi & Fantasy']],
  ['tv', 'Ted Lasso', 2020, ['Comedy', 'Drama']],
  ['tv', 'Dark', 2017, ['Crime', 'Mystery', 'Sci-Fi & Fantasy', 'Drama']],
  ['tv', 'Fleabag', 2016, ['Comedy', 'Drama']],
  ['tv', 'Avatar: The Last Airbender', 2005, ['Animation', 'Action & Adventure', 'Sci-Fi & Fantasy']],
  ['tv', 'Only Murders in the Building', 2021, ['Comedy', 'Mystery']],
  ['tv', 'Succession', 2018, ['Drama']],
  ['tv', 'Attack on Titan', 2013, ['Animation', 'Action & Adventure', 'Sci-Fi & Fantasy']],
  ['tv', 'Parks and Recreation', 2009, ['Comedy']],
  ['tv', 'Chernobyl', 2019, ['Drama', 'History']],
  ['tv', 'Mare of Easttown', 2021, ['Crime', 'Drama', 'Mystery']],
  ['tv', "Schitt's Creek", 2015, ['Comedy']],
  ['tv', 'Stranger Things', 2016, ['Drama', 'Mystery', 'Sci-Fi & Fantasy']],
];

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const items = TITLES.map(([type, title, year, genres]) => ({
  id: `sample:${type}:${slug(title)}`, type, title, year, genres, rating: null, poster: null,
}));
fs.writeFileSync('public/data/sample.json', JSON.stringify(items, null, 2) + '\n');
console.log(`wrote ${items.length} titles`);
