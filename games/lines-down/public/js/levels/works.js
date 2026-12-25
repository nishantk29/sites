// World four, the Old Works: inside, where the power is made. Water that rises, belts, blades, and wires that are live again.
import { level } from '../core/build.js';

const works = (meta, land, place) => level({ world: 'works', ...meta }, land, place);

const penstock = works({ id: 'penstock', name: 'Penstock', dusk: [0, 0.4] }, [
  [22, 6], [8, 6, 3], [24, 3], [15, 3], [5], [16, 4], [26, 2], [12, 2], [22], [16, 6], [8, 6, 2], [34, 2], [14, 2], [8, 2, 6], [28, 6],
], (p) => {
  p.post(4); p.row(8, 7.2, 6, 1.7); p.snarl(17, 14, 21);
  // the first chamber: two shelves, one valve, all the time in the world
  p.post(27, 4.1); p.sign(33, 'The water is rising. Swing the pole at the valve', 'The water is rising. Swing the pole at the valve with X');
  p.tank(30, 24, 1.6, 8.4, 0.42, 48, 7.2); p.shelf(36, 5, 4, 'grate'); p.shelf(41, 7.2, 9, 'grate'); p.gate(53.3, 3, 14);
  p.row(33, 4.2, 3, 1.4); p.row(36.6, 6.2, 3, 1.3); p.row(42, 8.4, 4, 1.4); p.glass(37.6, 10.4, 'aqua'); p.shelf(36.4, 9, 2.6, 'grate');
  p.row(56, 4.2, 6, 1.7); p.arc(67, 74, 5, 2, 5);
  p.post(76); p.magpie(82, 7.4); p.shelf(80.6, 7.4, 3, 'grate'); p.row(79, 5.2, 5, 1.8);
  // the second: up a stair of shelves with the water behind her
  p.tank(90, 26, 0.6, 13, 0.78, 93, 11.8); p.block(97, 4.6, 3, 2.6); p.shelf(102, 7, 4, 'grate'); p.shelf(108, 9.4, 4, 'grate'); p.shelf(100, 11.8, 6, 'grate'); p.shelf(91.6, 11.8, 5, 'grate'); p.gate(115.3, 2, 18);
  p.row(91, 3.2, 3, 1.5); p.row(97.6, 5.8, 2, 1.3); p.row(102.6, 8.2, 3, 1.2); p.row(108.6, 10.6, 3, 1.2); p.row(101, 13, 4, 1.4); p.glass(112.6, 13.6, 'cobalt');
  p.row(118, 3.2, 5, 1.8);
  p.post(126); p.mover(129, 2, 3, 0, 7, 240); p.mover(135, 9, 3, 6, 0, 260); p.shelf(145.4, 8, 3, 'grate'); p.arc(129, 146, 9.6, 2.4, 9);
  p.post(153); p.row(156, 7.2, 5, 1.7); p.snarl(161, 158, 165);
  // the third: long, with a wire across the top of it
  p.post(167.4, 6);
  p.tank(176, 34, 0.6, 15, 0.66, 207, 11); p.shelf(179, 4.8, 4, 'grate'); p.shelf(185, 7.6, 4, 'grate'); p.shelf(179, 10.4, 4, 'grate'); p.wire(181, 15.4, 203, 13.2, 1.2, 8); p.shelf(202, 11, 7, 'grate'); p.gate(209.3, 2, 20); p.sulk(195, 19, 200, 0, 3);
  p.row(177, 3.2, 1); p.row(179.6, 6, 3, 1.2); p.row(185.6, 8.8, 3, 1.2); p.row(179.6, 11.6, 3, 1.2); p.glass(195, 4.6, 'amber');
  p.row(212, 3.2, 5, 1.8); p.row(226, 4.6, 1); p.row(229, 6, 1);
  p.post(235); p.row(238, 7.2, 5, 1.7); p.end(254);
});

const turbineHall = works({ id: 'turbine-hall', name: 'Turbine Hall', dusk: [0.2, 0.65] }, [
  [18, 4], [16, 4, 4, 'belt'], [5], [14, 4, 4, 'back'], [14, 4], [24, 4], [20], [14, 7], [22, 7, 7, 'belt'], [6], [16, 7, 7, 'back'], [12, 7], [28], [14, 5], [30, 5, 5, 'back'], [12, 5], [6], [30, 6],
], (p) => {
  p.post(4); p.row(8, 5.2, 4, 1.8);
  p.sign(14, 'Belts carry you. Some run the wrong way', 'Belts carry you. Some run the wrong way');
  p.row(20, 5.2, 7, 1.9); p.arc(33.6, 39.6, 5.4, 2, 5); p.row(41, 5.2, 6, 1.8);
  p.post(56); p.sign(59, 'Mind the blades. Go as one passes', 'Mind the blades. Go as one passes');
  p.rotor(70, 8.6, 4, 2, 300); p.rotor(82, 8.6, 4, 3, -420); p.row(63, 5.2, 3, 1.4); p.row(68, 5.2, 4, 1.4); p.row(75, 5.2, 2, 1.4); p.row(80, 5.2, 4, 1.4); p.shelf(74.4, 7.8, 3, 'grate'); p.glass(76, 11.2, 'rose');
  p.post(88.4); p.wheel(101, 4.6, 3.6, 5, 420); p.arc(92, 110, 8, 2.4, 9);
  p.post(114); p.magpie(120, 10.4); p.shelf(118.6, 10.4, 3, 'grate'); p.row(116, 8.2, 5, 1.7);
  p.snarl(134, 126, 143); p.rotor(136, 12, 3.6, 2, 260); p.row(126, 8.2, 9, 1.9); p.arc(146.4, 152.4, 8.4, 2, 5);
  p.row(155, 8.2, 6, 1.9); p.glass(165, 13.4, 'green'); p.shelf(160, 10.4, 3, 'grate');
  p.post(171); p.wire(179.4, 13.8, 206, 10.6, 1.5, 13); p.rotor(193, 4.6, 3.2, 3, 300);
  p.post(210); p.boots(214, 6.4); p.row(212, 6.2, 4, 1.8);
  p.rotor(228, 9.8, 4.2, 2, -280); p.rotor(241, 9.8, 4.2, 2, 280); p.bramble(233, 3, 5); p.row(222, 6.2, 14, 1.9); p.shelf(233, 9, 3, 'grate'); p.glass(234.5, 13, 'violet');
  p.post(254); p.arc(259, 266, 6.6, 2, 5); p.row(270, 7.2, 6, 1.8); p.end(288);
});

const liveSide = works({ id: 'live-side', name: 'Live Side', dusk: [0.45, 0.9] }, [
  [24, 5], [18], [18, 5], [22, 5], [26], [14, 8], [18, 8, 8, 'belt'], [24], [16, 5], [22, 5], [32], [14, 7], [26, 7],
], (p) => {
  p.post(4); p.row(8, 6.2, 5, 1.8);
  p.sign(15, 'This wire goes live and dead. Ride it while it’s dark', 'This wire goes live and dead. Ride it while it’s dark');
  p.wire(21.4, 11, 43, 9.4, 1.4, 10); p.live(300, 90);
  p.post(46); p.row(49, 6.2, 5, 1.7);
  p.sign(61, 'Wait for the spark to stop, then run', 'Wait for the spark to stop, then run');
  p.spark(65, 5, 5, 190, 80); p.spark(71, 5, 5, 190, 80, 95); p.spark(77, 5, 5, 190, 80); p.row(62.6, 6.2, 9, 1.8); p.glass(74, 10.6, 'smoke'); p.shelf(72.6, 8.6, 2.8, 'grate');
  p.wire(80.4, 11.6, 95, 11, 1.2, 6); p.live(320, 100); p.wire(95, 11, 109, 12.6, 1.4, 6); p.live(320, 100, 160); p.glass(95, 14, 'cobalt');
  p.post(111.6); p.magpie(118, 11.2); p.shelf(116.6, 11.2, 3, 'grate'); p.row(113, 9.2, 5, 1.7);
  p.spark(128, 8, 5, 170, 60); p.spark(135, 8, 5, 170, 60, 60); p.row(123, 9.2, 8, 1.9);
  p.mover(141.6, 8, 3, 6, 0, 260); p.spark(150, 6.5, 6, 200, 70); p.mover(152, 8, 3, 6, -2, 260, 130); p.arc(141, 163, 10.4, 1.8, 10);
  p.post(166.4); p.swift(174, 8, 4, 1.4); p.row(169, 6.2, 5, 1.8);
  p.tank(181, 18, 3, 12, 0.5, 197, 9.6); p.shelf(185, 7.2, 3.8, 'grate'); p.shelf(192.6, 9.6, 5.6, 'grate'); p.spark(190, 5, 7, 180, 70); p.gate(199.3, 5, 16); p.row(182, 6.2, 3, 1.5); p.row(193, 10.8, 2, 1.2);
  p.wire(200.8, 11, 220, 9.6, 1.4, 8); p.live(280, 80); p.wire(220, 9.6, 236, 11, 1.6, 7); p.live(280, 80, 140);
  p.post(238); p.shelf(241.6, 10, 3, 'grate'); p.glass(243, 13, 'aqua'); p.row(240, 8.2, 5, 1.8); p.spark(252, 7, 5, 170, 70); p.row(254, 8.2, 4, 1.7); p.end(268);
});

const theCollector = works({ id: 'the-collector', name: 'The Collector', dusk: [0.8, 1] }, [
  [18, 4], [14, 4, 4, 'belt'], [16], [16, 6], [22, 6], [10, 6, 4], [16, 4], [28, 4], [24, 4],
], (p) => {
  p.post(4); p.row(8, 5.2, 4, 1.8); p.glass(2, 7.8, 'rose');
  p.snarl(26, 20, 31); p.row(20, 5.2, 5, 2);
  p.wire(30.4, 11, 48, 9.6, 1.4, 7); p.live(300, 90);
  p.post(51); p.row(54, 7.2, 4, 1.8); p.rotor(74, 10.6, 4, 2, 300); p.row(68, 7.2, 6, 1.9); p.glass(69, 16.4, 'green'); p.shelf(66.6, 9.2, 3, 'grate'); p.shelf(62, 11.8, 3, 'grate'); p.shelf(67.6, 14.2, 3, 'grate');
  p.post(98); p.sign(105, 'It took all the copper. Charge a coil and let it fly through', 'It took all the copper. Charge a coil and let it fly through');
  p.row(100, 5.2, 4, 1.7);
  p.hoard(112, 140, 4, [119, 133]); p.cell(126, 7.4); p.cell(114, 5.2); p.glass(126, 9.4, 'amber');
  p.end(154);
});

export const WORKS = [penstock, turbineHall, liveSide, theCollector];
