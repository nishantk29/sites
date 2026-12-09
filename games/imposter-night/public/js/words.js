// Secret words for Imposter Night: 12 categories of 12 things that are easy to draw and easy to recognise.
// The crew sees the category and the word; the imposter sees only the category. Everything here is family friendly.
export const WORDS = {
  Animals: ['Elephant', 'Penguin', 'Giraffe', 'Octopus', 'Butterfly', 'Kangaroo', 'Turtle', 'Owl', 'Dolphin', 'Spider', 'Rabbit', 'Crab'],
  Food: ['Pizza', 'Banana', 'Hamburger', 'Ice cream', 'Pancake', 'Pretzel', 'Popcorn', 'Taco', 'Cupcake', 'Watermelon', 'Sandwich', 'Carrot'],
  Places: ['Beach', 'Castle', 'Library', 'Airport', 'Zoo', 'Farm', 'Lighthouse', 'Playground', 'Museum', 'Island', 'Bakery', 'Campsite'],
  Vehicles: ['Bicycle', 'Helicopter', 'Submarine', 'Train', 'Hot air balloon', 'Fire truck', 'Sailboat', 'Scooter', 'Tractor', 'Rocket', 'School bus', 'Skateboard'],
  Sports: ['Basketball', 'Tennis', 'Swimming', 'Bowling', 'Archery', 'Golf', 'Surfing', 'Soccer', 'Skiing', 'Boxing', 'Baseball', 'Gymnastics'],
  'Around the house': ['Toaster', 'Umbrella', 'Lamp', 'Bookshelf', 'Bathtub', 'Clock', 'Ladder', 'Candle', 'Mirror', 'Fridge', 'Teapot', 'Doorbell'],
  Clothes: ['Sweater', 'Sunglasses', 'Cowboy hat', 'Sneakers', 'Scarf', 'Backpack', 'Pajamas', 'Raincoat', 'Mittens', 'Necktie', 'Crown', 'Flip flops'],
  Nature: ['Volcano', 'Rainbow', 'Waterfall', 'Cactus', 'Mushroom', 'Snowman', 'Tornado', 'Sunflower', 'Cave', 'Iceberg', 'Forest', 'Moon'],
  Jobs: ['Firefighter', 'Chef', 'Astronaut', 'Pilot', 'Dentist', 'Farmer', 'Pirate', 'Mail carrier', 'Magician', 'Plumber', 'Painter', 'Lifeguard'],
  Music: ['Guitar', 'Piano', 'Drum', 'Trumpet', 'Violin', 'Microphone', 'Headphones', 'Harp', 'Saxophone', 'Tambourine', 'Orchestra', 'Concert'],
  School: ['Eraser', 'Pencil', 'Globe', 'Calculator', 'Scissors', 'Lunchbox', 'Chalkboard', 'Microscope', 'Ruler', 'Notebook', 'Trophy', 'Recess'],
  'Fun and games': ['Kite', 'Jigsaw puzzle', 'Birthday cake', 'Treasure map', 'Yo-yo', 'Chess', 'Fireworks', 'Pinata', 'Carousel', 'Snow globe', 'Balloon', 'Campfire'],
};
export const CATEGORIES = Object.keys(WORDS);
export const WORD_COUNT = CATEGORIES.reduce((n, c) => n + WORDS[c].length, 0);
