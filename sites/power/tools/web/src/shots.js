// One entry per section of the story, in page order. The camera frames a box (half width, half height) round a target,
// from a direction given as turn (az) and height (el), so it fits any screen shape. A shot can carry a second framing,
// tall, for an upright picture (a phone held upright).
// label: [words, part, point on the assembled machine]
export const SHOTS = {
  intro: { target: [-5.2, 3.6, 0], az: -0.62, el: 0.08, box: [18.6, 7.6], cover: 0, apart: 0, flow: 1, plume: 1, focus: null, label: [],
    tall: { target: [-4.2, 3.4, 0], az: -0.98, el: 0.1, box: [11.8, 7.8] } },
  whole: { target: [-3.4, 1.9, 0], az: -0.42, el: 0.24, box: [16.2, 7], cover: 0, apart: 0, flow: 1, plume: 1, focus: null,
    tall: { target: [-4, 2.6, 0], az: -0.95, el: 0.26, box: [12.2, 7.6] },
    label: [['Air inlet', 'inlet', [-6.5, 10.5, 2.3]], ['Turbine casing', 'turb', [2.8, 2.55, 0.6]], ['Generator', 'gen', [-10, 2.1, 1]], ['Stack', 'exhaust', [10.9, 11.5, 2]], ['Transformer', 'grid', [-18.4, 1.3, -0.4]]] },
  apart: { target: [-1.2, 0.6, 0], az: -0.62, el: 0.32, box: [20.5, 9.4], cover: 1, apart: 1, flow: 0, focus: null,
    tall: { target: [-0.6, 0.6, 0], az: -0.86, el: 0.34, box: [14.6, 9.4] },
    label: [['Inlet', 'inlet', [-6, 9, 2.3]], ['Generator', 'gen', [-10, 0, 1.9]], ['Compressor', 'comp', [-0.6, 0.6, 0.9]], ['Combustors', 'comb', [2.6, 0, 2.1]], ['Turbine', 'turb', [5.2, 0.8, 1.2]], ['Exhaust', 'exhaust', [8, 1.6, 1]]] },
  air: { target: [-5.6, 4.2, 0], az: -0.5, el: 0.16, box: [6.2, 6.8], cover: 1, apart: 0, flow: 1, focus: ['inlet'],
    label: [['Filters', 'inlet', [-8.9, 8.6, 2.3]], ['Inlet duct', 'inlet', [-3.9, 4, 1.75]], ['Bellmouth', 'comp', [-2.9, 1.4, 0.6]]] },
  squeeze: { target: [-0.6, 0.1, 0.2], az: 0.12, el: 0.24, box: [2.8, 2.1], cover: 1, apart: 0, flow: 1, focus: ['comp'],
    label: [['Moving blades', 'comp', [-1.7, 0.85, 0.75]], ['Fixed vanes', 'comp', [0.1, -0.75, 0.8]], ['Shaft', 'comp', [1.1, 0.3, 0.8]]] },
  burn: { target: [2.6, 0.5, 0.5], az: 0.5, el: 0.32, box: [2.1, 2.3], cover: 1, apart: 0, flow: 1, focus: ['comb', 'fuel'],
    label: [['Fuel pipe', 'fuel', [1.02, 2.3, 0.7]], ['Combustor', 'comb', [2.4, 1.1, 1.7]], ['To the turbine', 'comb', [3.6, 0.2, 1.25]]] },
  spin: { target: [5.1, 0.2, 0.3], az: 0.55, el: 0.22, box: [2.1, 2.1], cover: 1, apart: 0, flow: 1, focus: ['turb'],
    label: [['Turbine blades', 'turb', [6.02, 0.9, 1.25]], ['Nozzle vanes', 'turb', [4.18, -0.8, 0.8]], ['Disc', 'turb', [5.6, 0.2, 0.9]]] },
  power: { target: [-12.2, 0.6, 0], az: -0.28, el: 0.3, box: [7.6, 3.8], cover: 1, apart: 0, flow: 0, focus: ['gen', 'grid'],
    label: [['Rotor', 'gen', [-9.9, 0.55, 0.55]], ['Copper windings', 'gen', [-8, 0.2, 1.4]], ['To the grid', 'grid', [-18.4, 2.6, -1]]] },
  exhaust: { target: [8.6, 4.4, 0], az: 0.28, el: 0.12, box: [5.6, 8.4], cover: 1, apart: 0, flow: 1, focus: ['exhaust'],
    label: [['Diffuser', 'exhaust', [8, 0.9, 1.4]], ['Silencer', 'exhaust', [10.6, 7, 1.6]], ['Stack', 'exhaust', [12.3, 12, 2]]] },
};

// Where each part goes when the machine comes apart (metres). Casings drop, the cover lifts, sections slide along the shaft.
export const APART_X = { grid: -5, gen: -4.6, shaft: -1.2, inlet: -2.4, comp: 0, fuel: 2.6, comb: 2.6, turb: 5.6, exhaust: 8.6, base: 0 };
export const APART_Y = { core: { inlet: 3.2, fuel: -3.4, base: -5 }, case: -3.2, cover: 4.6, rotor: {}, can: {} };
export const CAN_OUT = 1.0;
