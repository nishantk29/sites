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
  { id: 'joke', from: 3.8, to: 6.9, pace: 0.8, eye: [[3.8, -1.3, 5.8, -4.3, 0.2, 5.05, 1.5], [6.9, -1.45, 5.8, -4.05, 0.2, 5.05, 1.5]] },
  // Hannibal's riders come past the reader's right hand. The line ends before they get down to fight on foot, which Dig deeper tells.
  { id: 'river', from: 23, to: 26.3, pace: 0.9, eye: [[23, 0.8, 2.9, 12.8, 0.9, 1.3, -4], [26.3, 1.2, 2.7, 11, 1.1, 1.3, -4]] },
  // The last of them seen from behind, going away over the plain.
  { id: 'gone', from: 65.2, to: 70, eye: [[65.2, -3.5, 2.3, 5, 8, 1.4, -1.5], [70, -3.5, 2.3, 5, 14, 1.4, -1.5]] },
  { id: 'stands', from: 42, to: 47.9, eye: [[42, -0.9, 3.25, 8.4, -0.9, 1.5, -10], [48, -1.2, 3.3, 7.4, -0.9, 1.3, -10]] },
  { id: 'bends', from: 37, to: 47.5, pace: 1.6, above: true },
  { id: 'ends', from: 48, to: 55.9 },
  { id: 'behind', from: 72, to: 76.9 },
  { id: 'inside', from: 56, to: 83, pace: 3.4, above: true },
  { id: 'packed', from: 77, to: 81.9 },
  { id: 'evening', from: 88, to: 91.2, pace: 0.7 },
  { id: 'cannae', from: 91.2, to: 100, pace: 1.2 },
  // Out past the dead, beside the few Roman riders who got away and are looking back. The one with the red crest is a tribune, as Scipio was.
  { id: 'scipio', from: 91, to: 97, eye: [[91, 0, 2.5, -114, 0, 1.7, -134], [97, 16, 2.5, -127, 16, 1.7, -147]] },
];
