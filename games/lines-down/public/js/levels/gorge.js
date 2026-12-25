// World two, the Gorge: the valley narrows and the river takes the bottom of it. Hooks, cable cars, wind and ropes.
import { level } from '../core/build.js';

const gorge = (meta, land, place) => level({ world: 'gorge', ...meta }, land, (p) => { p.water(0); place(p); });

const ferryCable = gorge({ id: 'ferry-cable', name: 'Ferry Cable', dusk: [0, 0.5] }, [
  [22, 3], [18], [14, 3], [8, 3, 5], [10, 5], [26], [16, 6], [24], [12, 10], [20], [20, 7], [32], [26, 4],
], (p) => {
  p.post(4);
  p.sign(12, 'Jump for the ferry hook and ride it across', 'Jump for the ferry hook and ride it across');
  p.row(8, 4.2, 5, 1.4);
  p.ferry(20.4, 41.2, 7.5, 330); p.row(24.5, 6.3, 5, 3);
  p.snarl(48, 44.5, 53); p.arc(44, 50, 5.4, 1.4);
  p.post(64);
  p.sign(67, 'On a hanging line, hold an arrow to swing. Jump lets go', 'On a hanging line, hold an arrow to swing. Jump lets go');
  p.ferry(70.4, 83, 9.5, 280); p.row(74, 8.3, 3, 3); p.glass(80, 11.6, 'aqua');
  p.rope(89.6, 14.6, 5); p.arc(85.8, 93.4, 9.4, -1.4, 5);
  p.post(100);
  p.block(103, 8.6, 5.4, 2.6, 'hut'); p.row(103.8, 9.8, 4, 1.3);
  p.sign(107, 'A kite. Hold Jump as you fall and it carries you', 'A kite. Hold Space as you fall and it carries you');
  p.kite(111, 7.3);
  p.wind(118, 5, 0, 16.5, 0, 3.8); p.wind(128.5, 5, 0, 16.5, 0, 3.8);
  for (const h of [8, 10, 12, 14]) { p.row(120, h, 2, 1.2); p.row(130.4, h, 2, 1.2); }
  p.glass(125.7, 14.4, 'rose');
  p.post(139.5); p.swift(145.5, 12.4, 3, 0.9);
  p.wire(151.4, 15, 169, 11.5, 1.3, 9); p.wind(154, 12, 4, 18, -1.5, 0, 210, 80);
  p.post(172);
  p.snarl(178, 175, 183); p.bramble(184, 2.2); p.arc(182.4, 188, 8.6, 1.6);
  p.ferry(188.6, 200, 11.4, 260); p.row(192, 10.2, 3, 3);
  p.swift(202.4, 9.4, 1.6, 2.2, 190); p.glass(202.4, 13.4, 'amber');
  p.ferry(219.4, 205, 10.4, 300); p.row(208, 9.2, 4, 3);
  p.post(224);
  p.magpie(231.2, 6.4); p.shelf(230, 6.4, 2.6); p.row(227, 5.2, 5, 1.6);
  p.end(243);
});

const cableCars = gorge({ id: 'cable-cars', name: 'Cable Cars', dusk: [0.2, 0.75] }, [
  [18, 4], [30], [10, 8], [34], [14, 12], [26], [16, 6], [30], [12, 10], [16], [26, 8],
], (p) => {
  p.post(4);
  p.sign(11, 'A cable car sinks while you stand on it. Don’t wait', 'A cable car sinks while you stand on it. Don’t wait');
  p.row(8, 5.2, 5, 1.4);
  p.car(20.5, 5, 3, 4); p.car(26.6, 6, 3, 4); p.car(32.7, 7, 3, 4); p.car(38.8, 8, 3, 4); p.car(44, 8.4, 2.6, 4);
  p.arc(23, 27.5, 7, 1.6, 4); p.arc(29.2, 33.6, 8, 1.6, 4); p.arc(35.4, 39.6, 9, 1.6, 4); p.glass(34.2, 11.4, 'violet');
  p.post(50); p.snarl(54, 51.5, 57);
  p.car(60, 8.8, 3, 4, 8, 0, 320); p.row(62, 10.4, 4, 2.4);
  p.car(73.4, 9.6, 3, 4, 0, 3.4, 260); p.row(74.9, 11.2, 3, 0.01);
  p.car(80, 12, 3, 5, 7.6, 0, 300); p.row(82, 13.6, 4, 2.2); p.glass(83.5, 8.2, 'green');
  p.post(94); p.sulk(99, 19.5, 180); p.block(97, 13.6, 2, 1.6);
  p.kite(103.4, 13.3);
  p.wind(110, 7, 0, 21, -1.5, 0, 220, 100); p.wind(121, 4, 0, 13, 0, 3.6);
  for (let i = 0; i < 7; i++) p.row(108 + i * 1.6, 14 - i * 0.55, 1); p.car(114.4, 7.4, 3, 3); p.row(115, 8.8, 2, 1.6); for (const h of [8, 9.6, 11.2]) p.row(122.4, h, 2, 1.1);
  p.post(134); p.shelf(139.6, 9.2, 3); p.magpie(141, 9.2); p.row(137, 7.2, 5, 1.6);
  p.wire(148.6, 11.6, 164, 10, 1.3, 7); p.glass(157.4, 11.8, 'cobalt'); p.swift(156, 5.6, 3, 1.4);
  p.car(166, 7.6, 3, 3.4); p.car(172, 8.8, 3, 3.4); p.arc(168.6, 172.8, 9.6, 1.4, 4);
  p.post(180); p.swift(185.5, 12.2, 3.2, 1);
  p.car(192, 10.4, 3, 4, 0, -3, 220); p.car(198.6, 9, 3, 4, 0, 3, 220, 60); p.row(193, 12.4, 2, 1); p.row(199.6, 11.6, 2, 1);
  p.post(208); p.snarl(216, 212, 220); p.row(212, 9.2, 5, 1.6);
  p.end(227);
});

const underBridge = gorge({ id: 'under-the-bridge', name: 'Under the Bridge', dusk: [0.45, 0.95] }, [
  [16, 5], [40], [8, 6], [36], [10, 5], [30], [12, 9], [28], [26, 7],
], (p) => {
  p.span(6, 152, 16);
  p.post(4);
  p.sign(10, 'Get a good swing up before you let go', 'Get a good swing up before you let go');
  p.row(8, 6.2, 4, 1.5);
  for (const x of [19.4, 28, 36.6, 45.2]) { p.rope(x, 16, 6.6); p.arc(x - 3.4, x + 3.4, 9, -1, 4); }
  p.glass(32.3, 12.2, 'smoke');
  p.shelf(50.6, 7.6, 3); p.row(51.2, 9, 2, 1.6);
  p.post(57.6); p.swift(61, 8.6, 2.4, 0.8);
  p.rope(67.4, 16, 5.8); p.arc(64.6, 70.6, 9.8, -1, 4); p.swift(72, 7.4, 2, 1.8, 180);
  p.rope(76.4, 16, 5.8); p.arc(73.4, 79.4, 9.8, -1, 4);
  p.ferry(82.4, 94, 10, 280); p.row(85, 8.8, 4, 2.6); p.glass(90.5, 12.6, 'aqua');
  p.post(102); p.snarl(106, 103.5, 109);
  p.rope(113.4, 16, 6.4); p.arc(110.4, 116.4, 9.2, -1, 4);
  p.shelf(119.4, 8.6, 3.2); p.magpie(121, 8.6);
  p.rope(126.2, 16, 5.2); p.rope(134.6, 16, 4.8); p.arc(123.4, 129, 10.4, -1, 4); p.arc(131.8, 137.4, 10.8, -1, 4);
  p.post(141.4); p.sulk(146, 14.6, 190); p.kite(150, 10.3);
  p.rope(156, 17.6, 4.2); p.row(157.6, 12.4, 3, 1.1);
  p.wind(161.5, 5, 0, 17, 0, 3.8); for (const h of [10, 12, 14]) p.row(163.4, h, 2, 1.2); p.glass(164, 17.6, 'amber');
  p.wind(167, 7, 0, 20, -1.2, 0, 200, 70); p.wind(174.4, 4, 0, 14, 0, 3.8); p.row(169, 13, 4, 1.6); for (const h of [8.6, 10.6]) p.row(175.8, h, 2, 1.2);
  p.post(182); p.bramble(187, 2.4); p.arc(185.4, 191, 7.6, 2); p.snarl(195, 192, 199);
  p.end(203);
});

const theToll = gorge({ id: 'the-toll', name: 'The Toll', dusk: [0.7, 1], storm: 1 }, [
  [14, 4], [16], [10, 5], [22], [12, 6], [38, 6, 6, 'deck'], [16, 6],
], (p) => {
  p.span(58, 116, 16);
  p.post(4);
  p.glass(1.4, 7.6, 'cobalt');
  p.ferry(12.6, 28.4, 8.4, 290); p.row(16, 7.2, 5, 2.4);
  p.post(32); p.sulk(36, 12, 170); p.row(33.6, 6.2, 4, 1.5);
  p.rope(43.6, 14.8, 5); p.rope(52.2, 15.6, 5); p.arc(40.8, 46.4, 9, -1, 4); p.arc(49.4, 55, 9.8, -1, 4); p.glass(48, 12.4, 'rose');
  p.post(64); p.snarl(69, 66, 72); p.row(66, 7.2, 4, 1.6);
  p.post(75);
  p.sign(78, 'Get up on a rope when the neck comes down, then swing at the head', 'Get up on a rope when the neck comes down, then swing at the head');
  p.toll(80, 104, 6); p.rope(87.6, 16, 5); p.rope(96.4, 16, 5);
  p.cell(81.6, 7.2); p.cell(92, 7.2); p.glass(92, 13.4, 'green');
  p.end(120);
});

export const GORGE = [ferryCable, cableCars, underBridge, theToll];
