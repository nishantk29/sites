// World one, the Terraces: four evenings on a farmed hillside. Read a level left to right; p.top(x) is the ground there.
import { level } from '../core/build.js';

const lowTerrace = level({ id: 'low-terrace', name: 'Low Terrace', dusk: [0, 0.55] }, [
  [26, 2], [16, 3], [3], [14, 3], [8, 3, 5], [12, 5], [10, 7], [16], [18, 5], [3], [12, 4], [12, 4, 1], [14, 1], [8, 4], [26], [30, 2],
], (p) => {
  p.post(4);
  p.sign(9, 'Hold an arrow to run', 'Arrow keys to run');
  p.row(12, 3.2, 5);
  p.sign(21, 'Tap Jump. Hold it to go higher', 'Space to jump. Hold it to go higher');
  p.arc(23.5, 28.5, 3.4, 2.4);
  p.block(33, 4.2, 2, 1.2);
  p.row(33.5, 5.6, 2);
  p.arc(41, 46, 4.2, 2);
  p.sign(48, 'Tap Pole to knock a snarl loose', 'X to swing the pole');
  p.snarl(55, 49, 58);
  p.row(68, 6.2, 4, 1.5);
  p.arc(74.5, 78.3, 6.4, 2.8);
  p.sign(82, 'Jump at the wire. The pole hooks on by itself', 'Jump at the wire. The pole hooks on by itself');
  p.wire(85.5, 11.2, 108, 8, 1.3, 11);
  p.post(109);
  p.block(112, 6.5, 1.8, 1.5);
  p.block(114.5, 8.4, 6, 3.4, 'cottage');
  p.row(115.5, 9.8, 4, 1.3);
  p.glass(117.5, 12.6, 'aqua');
  p.arc(122, 127, 6, 2);
  p.snarl(133, 128, 136);
  p.row(140, 4.2, 5, 1.6);
  p.bramble(154, 2);
  p.arc(152.5, 157.5, 2.4, 2.2);
  p.shelf(158, 4.4, 3);
  p.shelf(152.5, 7, 3);
  p.glass(154, 8.4, 'amber');
  p.arc(161, 164.4, 4.4, 1.6, 4);
  p.post(166);
  p.wire(170.5, 8.8, 186, 7, 1.2, 8);
  p.wire(186, 7, 202, 5.2, 1.2, 8);
  p.glass(186, 9.5, 'cobalt');
  p.shelf(211, 5.2, 3);
  p.magpie(212.5, 5.2);
  p.row(207, 3.2, 3);
  p.end(222);
});

const washingDay = level({ id: 'washing-day', name: 'Washing Day', dusk: [0.15, 0.75] }, [
  [20, 3], [14, 8], [12], [12, 8], [30, 6], [22], [24, 5], [4], [10, 5, 8], [10, 8], [16, 16], [14], [5, 7], [17], [40, 4],
], (p) => {
  p.post(4);
  p.sign(9, 'Washing lines throw you. Hold Jump to go higher', 'Washing lines throw you. Hold Space to go higher');
  p.sheet(14.5, 4.2, 3, 0);
  for (const h of [6, 7, 8]) p.row(16, h, 1);
  p.arc(17, 22, 8.8, 1.6, 5);
  p.snarl(28, 24, 32);
  p.sheet(36, 6, 3, 1); p.sheet(41.5, 6, 3, 2);
  p.arc(37.5, 43, 8.5, 2.6, 6);
  p.shelf(53, 11, 2.4); p.magpie(54.2, 11);
  p.row(47, 9.2, 3);
  p.block(61, 9.5, 6, 3.5, 'cottage'); p.block(72, 10.6, 6, 4.6, 'cottage');
  p.sheet(68.1, 7.2, 2.8, 0);
  p.row(62, 10.8, 4, 1.3); p.row(73, 11.9, 4, 1.3);
  p.snarl(82, 79.5, 85);
  p.post(80);
  p.wire(86, 10.4, 112, 7.8, 1.6, 10);
  p.wire(94, 12.4, 118, 10, 1.4, 8);
  p.glass(115.6, 9.1, 'rose');
  p.post(116);
  p.bramble(120.5, 2.5); p.arc(119, 124.5, 6.2, 2.4);
  p.snarl(129, 125, 133);
  p.arc(133, 139, 6, 2.2);
  p.sheet(151, 9.2, 3, 1);
  p.shelf(155.8, 13, 2.2);
  for (const h of [11, 12.5, 14]) p.row(152.5, h, 1);
  p.shelf(150.4, 17.2, 3); p.glass(151.8, 18.6, 'smoke');
  p.post(161);
  p.row(163, 17.2, 6, 1.4);
  p.wire(172.5, 20.4, 196, 14, 1.6, 10); p.wire(196, 14, 216, 8, 1.4, 9);
  p.magpie(196, 14.2, 7);
  p.sheet(189, 8.2, 3, 2); p.glass(192, 8.4, 'aqua');
  p.post(217);
  p.block(222, 5.4, 2, 1.4); p.snarl(229, 225, 233); p.row(224.5, 5.2, 6, 1.4);
  p.shelf(235, 7.2, 2.6); p.magpie(236.3, 7.2);
  p.end(243);
});

const millRace = level({ id: 'mill-race', name: 'The Mill Race', dusk: [0.35, 0.9] }, [
  [18, 4], [14], [16, 5], [16], [10, 7], [22, 6], [12, 8], [26], [14, 11], [40], [20, 4], [18], [26, 5],
], (p) => {
  p.post(4);
  p.sign(8, 'Wait for a sulk to strike, then go', 'Wait for a sulk to strike, then go');
  p.sulk(13, 11, 170);
  p.row(11, 5.2, 4, 1.4);
  p.wheel(25, 4, 3.4, 6, 460); p.arc(21, 29, 8.6, 1.4, 6);
  p.snarl(41, 35, 46); p.sulk(45, 12, 180, 60);
  p.row(34, 6.2, 4, 1.4);
  p.mover(49.5, 5, 3, 0, 3, 240); p.mover(56, 6.5, 3, 4, 0, 260);
  p.row(50, 9.4, 3); p.row(57.5, 8, 5, 1.2);
  p.post(66);
  p.sign(70, 'Rubber boots: brambles can’t hurt you for a while', 'Rubber boots: brambles can’t hurt you for a while');
  p.boots(71.5, 8.2);
  p.bramble(76, 5); p.bramble(83, 5); p.bramble(90, 4.5);
  p.row(77, 7.2, 12, 1.5);
  p.wire(72.8, 12, 97, 11, 1.4, 6); p.glass(94.6, 12.6, 'green');
  p.sulk(102.5, 15, 190, 0, 3);
  p.post(98);
  p.wheel(115, 8, 3.6, 6, 500); p.wheel(126, 10, 3.6, 6, 500);
  p.arc(111, 119, 13, 1, 5); p.arc(122, 130, 15, 1, 5);
  p.post(137);
  p.shelf(141.5, 14, 2.6); p.magpie(142.8, 14);
  p.wire(146.8, 15.4, 170, 11, 1.5, 9); p.wire(170, 11, 191, 7.6, 1.4, 8);
  p.sulk(159, 20, 190, 0); p.sulk(180, 17, 190, 95);
  p.glass(170, 13.6, 'cobalt');
  p.post(194);
  p.block(199, 5.4, 2, 1.4); p.snarl(204, 201.5, 207);
  p.mover(209, 4, 3, 5.5, 0, 260); p.mover(219.5, 5, 3, 0, 4, 220);
  p.row(211, 5.4, 6, 1.3); p.glass(221, 12.2, 'amber');
  p.post(228);
  p.snarl(235, 231, 239); p.sulk(238, 12.5, 180);
  p.row(231, 6.2, 5, 1.6);
  p.end(246);
});

const theBailiff = level({ id: 'the-bailiff', name: 'The Bailiff', dusk: [0.6, 1], storm: 1 }, [
  [14, 3], [10, 3, 6], [12, 6], [4], [10, 7], [18], [16, 4], [8, 4, 6], [44, 6],
], (p) => {
  p.post(4);
  p.glass(1.6, 6.4, 'violet');
  p.row(15, 4.8, 5, 1.6);
  p.snarl(29, 25.5, 33); p.shelf(31.5, 9.4, 2.6); p.magpie(32.8, 9.4);
  p.arc(35, 41, 7.4, 2.2);
  p.sulk(45, 14, 170);
  p.wire(48.8, 11.4, 71, 8, 1.4, 10);
  p.glass(60, 10.7, 'aqua');
  p.post(72);
  p.sulk(78, 11, 170); p.snarl(81, 76, 83.5);
  p.row(85, 6.2, 5, 1.4);
  p.post(95);
  p.sign(99, 'Stand by a post. When he calls, get clear. Then use the pole', 'Stand by a post. When he calls, get clear. Then use the pole');
  p.arena(100, 126, 6, [106, 113, 120]);
  p.cell(103, 7.2); p.cell(123.5, 7.2);
  p.shelf(111.5, 9.6, 3); p.glass(113, 13, 'rose');
  p.end(132);
});

export const TERRACES = [lowTerrace, washingDay, millRace, theBailiff];
