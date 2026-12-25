// Four in the morning: lamps, shutters, and the first four tracks. pts are [x, z, height, half the width], in metres.
// at: a place between two of those points, so 3.5 is halfway from point 3 to point 4. wake: the third of the race in
// which a thing first appears. RULES.md lists what each kind of thing does.
export const FIRST = [
  { id: 'dairy', name: 'Dairy Lane', hour: 0, wide: 6.4, par: 80, line: 'Wide bends and an early start. Learn to slide here.', look: { walls: ['#B6573F', '#D9C6A3', '#8E4A3B', '#C98B5B'], high: 2, tree: 0.25, mark: 'dairy' },
    pts: [[0, 0], [60, 0], [120, 4], [160, 30], [168, 75], [140, 110], [95, 112], [60, 92], [20, 88], [-15, 110], [-60, 108], [-88, 76], [-84, 34], [-50, 6]],
    things: [{ k: 'stall', at: 7.6, side: 1, out: 3.4, len: 5, wake: 2, of: 'churns' }, { k: 'stall', at: 1.3, side: -1, out: 3.6, len: 6, wake: 3, of: 'cart' }, { k: 'ground', at: 7, len: 62, made: 'cobble' }] },
  { id: 'market', flip: true, name: 'Flower Market', hour: 0.1, wide: 6.2, par: 78, line: 'The stalls open as you pass, and so does an alley.', look: { walls: ['#5C7F6E', '#D8B9A2', '#B9685A', '#E2D3B4'], high: 2, tree: 0.2, mark: 'market' },
    pts: [[0, 0], [50, 0], [100, 4], [126, 34], [116, 72], [78, 84], [48, 104], [38, 142], [4, 160], [-36, 142], [-46, 100], [-80, 78], [-96, 42], [-78, 8], [-38, 0]],
    ways: [{ from: 4.35, to: 7.75, wide: 3.6, wake: 2, name: 'alley', pts: [[96, 112], [68, 142]] }],
    things: [{ k: 'stall', at: 0.9, side: 1, out: 4, len: 6, wake: 2, of: 'flowers' }, { k: 'stall', at: 1.35, side: -1, out: 3.6, len: 6, wake: 3, of: 'flowers' }, { k: 'stall', at: 5.6, side: -1, out: 4.2, len: 6, wake: 2, of: 'flowers' }, { k: 'stall', at: 10.4, side: 1, out: 4.4, len: 6, wake: 2, of: 'flowers' }, { k: 'stall', at: 11.6, side: -1, out: 3.8, len: 6, wake: 3, of: 'flowers' }, { k: 'stall', at: 14.2, side: 1, out: 3.6, len: 6, wake: 3, of: 'flowers' }, { k: 'ground', at: 9.5, len: 80, made: 'wet' }] },
  { id: 'crescent', name: 'The Crescent', hour: 0.18, wide: 6, par: 76, line: 'One long bend on cobbles. Start the slide early and hold it.', look: { walls: ['#E3D8C3', '#D9CDB6', '#CFC2AB'], high: 3, tree: 0.12, mark: 'crescent' }, made: 'cobble',
    pts: [[-106, 0], [-98, -46], [-62, -84], [0, -100], [62, -84], [98, -46], [106, 4], [102, 44], [78, 66], [54, 46], [40, 8], [0, -16], [-40, 8], [-54, 46], [-78, 66], [-102, 44]],
    things: [{ k: 'post', at: 2.5, d: -4.4, r: 0.45, wake: 2 }, { k: 'post', at: 3.5, d: 4.4, r: 0.45, wake: 2 }, { k: 'post', at: 11.0, d: 0, r: 0.9, wake: 1 }, { k: 'stall', at: 4.6, side: 1, out: 3, len: 5, wake: 3, of: 'cart' }] },
  { id: 'canal', name: 'Canal Side', hour: 0.26, wide: 6.2, par: 84, line: 'Two bridges that lift for the boats. Go fast or go in.', look: { walls: ['#7A5148', '#93644D', '#A98663', '#5F6B70'], high: 3, tree: 0.15, mark: 'canal', canal: 72 },
    pts: [[0, 0], [60, 0], [106, 6], [128, 34], [128, 70], [128, 106], [102, 136], [50, 140], [0, 130], [-46, 142], [-92, 136], [-114, 106], [-114, 70], [-114, 34], [-92, 6], [-46, 0]],
    things: [{ k: 'lift', at: 4.05, len: 24, up: 2.4, beat: 9, off: 0.1 }, { k: 'lift', at: 11.95, len: 24, up: 2.6, beat: 8, off: 0.45, wake: 2 }, { k: 'stall', at: 8, side: 1, out: 3.6, len: 5, wake: 3, of: 'crates' }, { k: 'ground', at: 7, len: 100, made: 'wet' }] },
];
