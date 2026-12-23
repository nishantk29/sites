// The battery page's camera and clock, one entry per section of the story, in page order. Same form as shots.js, with
// the hour of the day, how full the battery is, whether power is flowing in or out, and the town's lights.
export const SHOTS = {
  intro: { target: [1, 0, -4], az: -0.42, el: 0.2, box: [20, 14], cover: 0, apart: 0, flow: 1, day: 16.6, fill: 0.85, city: 0.5, send: 1, focus: null, label: [],
    tall: { target: [2, 0, -3], az: -0.6, el: 0.3, box: [15, 20] } },
  night: { target: [0, -0.4, -2], az: -0.3, el: 0.26, box: [17, 11], cover: 1, apart: 0, flow: 0, day: 3, fill: 0, city: 0.25, focus: null,
    tall: { target: [1, -0.4, -1], az: -0.5, el: 0.34, box: [13, 17] },
    label: [['Empty, waiting', 'cells', [-3, 0.6, 2.8]], ['Containers', 'racks', [-6, 2, -9]], ['Inverter', 'inverter', [13.4, 1, 0]]] },
  charge: { target: [-4, 0, -2], az: -0.16, el: 0.3, box: [23, 14], cover: 1, apart: 0, flow: 1, day: 12, fill: 1, charge: 1, focus: ['solar', 'cable', 'cells', 'inverter', 'racks', 'cooling'],
    tall: { target: [-4, 0, -2], az: -0.5, el: 0.42, box: [19, 24] },
    label: [['Cheap midday solar', 'solar', [-24, -0.6, -9]], ['Racks fill up', 'cells', [1, 1.2, 2.8]]] },
  hold: { target: [0, 1, -2], az: -0.34, el: 0.46, box: [14, 9.5], cover: 1, apart: 0, flow: 0, day: 15.5, fill: 1, focus: ['cells', 'racks', 'cooling'],
    tall: { target: [0, 1, -1], az: -0.55, el: 0.5, box: [11, 13] },
    label: [['Full', 'cells', [-3, 0.4, 2.8]], ['Cooling units', 'cooling', [0, 2.2, -3.6]]] },
  peak: { target: [8, 1.5, -8], az: -0.3, el: 0.22, box: [22, 14], cover: 1, apart: 0, flow: 1, day: 17.6, fill: 0.08, city: 1, send: 1, focus: ['cells', 'cable', 'inverter', 'grid', 'town'],
    tall: { target: [10, 2, -8], az: -0.45, el: 0.3, box: [17, 23] },
    label: [['Racks empty out', 'cells', [-3, -0.6, 2.8]], ['Inverter', 'inverter', [13.4, 1, 0]], ['Transformer', 'grid', [18.5, 0.5, -9]], ['Evening demand', 'town', [24, 4, -31]]] },
  round: { target: [3, 0, -3], az: -0.5, el: 0.3, box: [21, 14], cover: 1, apart: 0, flow: 1, day: 21, fill: 0, city: 1, send: 0.35, focus: null,
    tall: { target: [4, 0, -3], az: -0.66, el: 0.4, box: [16, 21] },
    label: [['100 MWh went in', 'cable', [-11, -2.4, 3]], ['About 82 MWh came out', 'grid', [18.5, 2, -9]]] },
};
