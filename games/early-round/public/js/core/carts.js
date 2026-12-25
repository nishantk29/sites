// The six carts and what each one carries. A load is spent, never found: everybody starts with six and what is left
// weighs the cart down. top: metres a second with an empty cart. pull: how hard it sets off. turn: how sharply it steers.
// mass: how much it weighs empty, against 1 for an ordinary cart.
export const LOAD = 6;
export const CARTS = [
  { id: 'milk', name: 'Milk float', driver: 'Dot', item: 'Milk', what: 'leaves a slick behind you', top: 26.4, pull: 11.4, turn: 0.97, mass: 1.16 },
  { id: 'flowers', name: 'Flower cart', driver: 'Ines', item: 'Petals', what: 'throws up a cloud nobody can see through', top: 26.0, pull: 12.6, turn: 1.04, mass: 0.94 },
  { id: 'ice', name: 'Ice van', driver: 'Magnus', item: 'Ice', what: 'freezes the road ahead. Your own tyres have studs', top: 26.8, pull: 10.6, turn: 0.93, mass: 1.28 },
  { id: 'papers', name: 'Paper trike', driver: 'Tolly', item: 'Papers', what: 'are thrown at whoever is in front', top: 25.6, pull: 13.4, turn: 1.08, mass: 0.82 },
  { id: 'coffee', name: 'Coffee cart', driver: 'Amara', item: 'Coffee', what: 'is for you. Drink it and go', top: 25.9, pull: 12.0, turn: 1.0, mass: 1.0 },
  { id: 'oranges', name: 'Fruit barrow', driver: 'Benno', item: 'Oranges', what: 'roll away behind you, downhill if there is a hill', top: 26.3, pull: 11.8, turn: 0.99, mass: 1.06 },
];
export const cartOf = (id) => Math.max(0, CARTS.findIndex((c) => c.id === id));
