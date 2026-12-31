// What the picture does while each line of Cannae's story is read (engine/story.js). The words are on the page, in this order.
// Most lines are seen from among the men (stages.js). The ones where the shape of the battle matters are seen from above, on the
// floor (pocket.js, lay.js), so that the reader sees the middle bend and the ring close. `eye` stands the reader somewhere else in
// the same picture (stages.js, `along`).
export const BEATS = [
  { id: 'more', from: 0, to: 6.9 },
  { id: 'block', from: 7, to: 11.5, pace: 0.8 },
  { id: 'ask', from: 11.5, to: 13.9, pace: 0.3, ask: true },
  { id: 'reply', from: 24, to: 30.5, above: true },
  { id: 'gisco', from: 0.6, to: 3.8, pace: 0.8, eye: [[0.6, 0.3, 5.75, 7.2, 0.25, 5.2, -4], [3.8, 0.3, 5.7, 6.4, 0.3, 5.2, -4]] },
  { id: 'joke', from: 3.8, to: 6.9, pace: 0.8, eye: [[3.8, -3.1, 5.85, 4.3, 1.6, 5.2, 0.6], [6.9, -2.8, 5.8, 3.8, 1.7, 5.2, 0.6]] },
  { id: 'river', from: 26.4, to: 30.9, pace: 0.8, still: 29.5 },
  { id: 'hits', from: 31, to: 36.9 },
  { id: 'bends', from: 37, to: 47.5, pace: 1.6, above: true },
  { id: 'ends', from: 48, to: 55.9 },
  { id: 'behind', from: 72, to: 76.9 },
  { id: 'inside', from: 50, to: 72, pace: 2.8, above: true },
  { id: 'packed', from: 77, to: 81.9 },
  { id: 'evening', from: 88, to: 93 },
  { id: 'cannae', from: 93, to: 100 },
  // Back in front of the Roman ranks, close to the young officer with his sword up, for the Roman who got away.
  { id: 'scipio', from: 8, to: 13, pace: 0.6, eye: [[8, 1.8, 1.8, 5.2, 2.15, 1.55, 0], [13, 1.5, 1.8, 4.5, 2.2, 1.6, 0]] },
];
