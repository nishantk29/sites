// World three, the Pass: above the trees, in snow. Ice, drifts, the cold itself, and not being able to see.
import { level } from '../core/build.js';

const pass = (meta, land, place) => level({ world: 'pass', ...meta }, land, place);

const snowFence = pass({ id: 'snow-fence', name: 'Snow Fence', dusk: [0, 0.45] }, [
  [20, 3], [14, 3, 3, 'ice'], [3], [12, 3], [16, 3, 7], [10, 7], [22, 7, 2, 'ice'], [6], [16, 4], [5], [18, 4, 4, 'ice'], [20], [12, 6], [16, 6, 10], [14, 10], [24, 10, 3, 'ice'], [7], [28, 5],
], (p) => {
  p.post(4);
  p.sign(13, 'Ice. Let go early, you’ll slide', 'Ice. Let go early, you’ll slide');
  p.row(9, 4.2, 5, 1.5); p.row(21, 4.2, 6, 1.8); p.arc(33, 38, 4.4, 1.8);
  p.block(28, 4.6, 1, 1.6, 'fence');
  p.sign(39, 'Deep snow. Clear it with the pole', 'Deep snow. Clear it with X');
  p.drift(41, 6); p.row(41.5, 4.3, 4, 1.5); p.stoat(47);
  p.row(52, 5.6, 1); p.row(55, 6.4, 1); p.row(58, 7.1, 1); p.row(61, 7.9, 1); p.glass(63.4, 12, 'smoke'); p.shelf(61.8, 10.4, 3); p.shelf(66, 9.2, 2.4);
  p.post(68);
  p.row(77, 7.6, 1); p.row(80, 6.9, 1); p.row(83, 6.2, 1); p.row(86, 5.5, 1); p.row(89, 4.9, 1); p.row(92, 4.2, 1); p.arc(96, 102.5, 4.2, 2.6, 5);
  p.post(105); p.drift(108, 5); p.stoat(114); p.row(108.5, 5.3, 4, 1.4);
  p.arc(117.5, 123.5, 5.4, 1.9);
  p.icicle(128, 9.4); p.icicle(132, 9.4); p.icicle(136, 9.4); p.shelf(123.4, 6.7, 2.2); p.shelf(126, 9.5, 13, 'ledge'); p.row(126, 5.2, 7, 1.7); p.glass(132, 11.2, 'aqua');
  p.wire(141.4, 10.2, 161, 8.6, 1.4, 10);
  p.post(164); p.snarl(168, 165.5, 172); p.block(171, 7.6, 1, 1.6, 'fence');
  p.row(176, 8, 1); p.row(179, 8.8, 1); p.row(182, 9.6, 1); p.row(185, 10.4, 1);
  p.post(191); p.magpie(200, 13.4); p.shelf(198.6, 13.4, 3); p.row(195, 11.2, 4, 1.6);
  for (let i = 0; i < 7; i++) p.row(206 + i * 3, 10.6 - i * 0.87, 1);
  p.arc(228.5, 234, 5.2, 1.8, 5); p.glass(231.4, 8.4, 'rose');
  p.post(239); p.drift(243, 4); p.stoat(249); p.row(243.5, 6.3, 6, 1.6);
  p.end(258);
});

const hutToHut = pass({ id: 'hut-to-hut', name: 'Hut to Hut', dusk: [0.25, 0.8] }, [
  [22, 4], [18, 4, 8], [16, 8], [18], [14, 8], [22, 8, 3, 'ice'], [16, 3], [22], [14, 6], [16, 6, 6, 'ice'], [4], [18, 6, 11], [12, 11], [28], [28, 6],
], (p) => {
  p.cold(13);
  p.post(4); p.stove(7);
  p.sign(9, 'It’s bitter out. Warm up at a stove before you freeze', 'It’s bitter out. Warm up at a stove before you freeze');
  p.row(12, 5.2, 5, 1.6); p.drift(24, 3, 4.6); p.row(27, 6.4, 1); p.row(31, 7.2, 1); p.row(35, 8.1, 1);
  p.post(42); p.stove(45); p.block(47.6, 10.8, 5, 2.8, 'hut'); p.row(48.4, 12, 4, 1.2);
  p.wire(56.4, 12.6, 74, 11, 1.4, 9); p.swift(65, 7, 3, 1.4); p.glass(65.2, 12.8, 'violet');
  p.stoat(79); p.row(76, 9.2, 5, 1.6);
  p.stove(86); p.post(83.6);
  for (let i = 0; i < 6; i++) p.row(91 + i * 3, 8.7 - i * 0.68, 1);
  p.icicle(112, 8.6); p.icicle(116, 8.6); p.icicle(120, 8.6); p.shelf(107.2, 5.9, 2.4); p.shelf(110.4, 8.7, 11.4, 'ledge'); p.row(111, 4.2, 6, 1.7); p.glass(116, 10.4, 'green');
  p.stove(123.6); p.post(124.6);
  p.mover(127.4, 4, 3, 5, 1, 240); p.mover(138, 5, 3, 0, 4, 220); p.shelf(143.4, 7.4, 2.4); p.arc(128, 143, 7.4, 2.2, 8);
  p.post(150); p.stove(153); p.block(155, 8.8, 5.6, 2.8, 'hut'); p.magpie(158, 8.8); p.glass(157.8, 13, 'amber');
  p.row(163, 7.2, 7, 1.8); p.snarl(170, 165, 176); p.arc(176, 181.5, 7.4, 2);
  p.drift(186, 4, 7.1); p.row(184, 8.2, 1); p.row(188, 9.2, 1); p.row(192, 10.3, 1); p.row(196, 11.4, 1);
  p.post(201.6); p.stove(204.4); p.sulk(209, 18, 180);
  p.wire(212.4, 15.6, 238, 10.4, 1.6, 12);
  p.post(241); p.stove(244); p.row(247, 7.2, 5, 1.6); p.stoat(252);
  p.end(262);
});

const whiteout = pass({ id: 'whiteout', name: 'Whiteout', dusk: [0.5, 0.95], storm: 1 }, [
  [24, 5], [4], [14, 5], [4], [16, 5, 9], [12, 9], [20], [14, 9], [18, 9, 4, 'ice'], [6], [16, 5], [24], [14, 9], [20, 9, 9, 'ice'], [22], [28, 6],
], (p) => {
  p.fog(5.2);
  p.post(4);
  p.sign(10, 'You can’t see far. The bulbs mark the way', 'You can’t see far. The bulbs mark the way');
  p.row(8, 6.2, 9, 1.8); p.arc(23.6, 28.6, 6.4, 1.8); p.row(30, 6.2, 6, 1.9); p.stoat(36); p.arc(41.6, 46.6, 6.4, 1.8);
  for (let i = 0; i < 6; i++) p.row(48 + i * 2.6, 6.8 + i * 0.65, 1);
  p.post(65); p.drift(67, 4); p.row(67, 10.3, 4, 1.6); p.glass(70, 14.4, 'cobalt'); p.shelf(68.8, 12.6, 2.6);
  p.wire(74.2, 13.6, 94, 12, 1.4, 12); p.wind(78, 12, 6, 20, -1.2, 0, 200, 70);
  p.post(97); p.snarl(102, 99, 106); p.row(99, 10.2, 5, 1.7);
  for (let i = 0; i < 6; i++) p.row(109 + i * 2.8, 9.7 - i * 0.78, 1);
  p.arc(125.4, 132.4, 5.8, 2.7, 6);
  p.post(134.6); p.kite(139, 6.3); p.icicle(143, 8.7); p.shelf(141.6, 8.8, 3, 'ledge'); p.glass(143, 10.8, 'rose');
  p.wind(150, 5, 0, 15, 0, 3.8); p.wind(161, 5, 0, 16, 0, 3.8); for (const h of [6, 7.6, 9.2, 10.8, 12.4]) p.row(152, h, 2, 1.1); p.row(156, 11.8, 4, 1.4); for (const h of [8, 9.6, 11.2]) p.row(163, h, 2, 1.1); p.row(166.4, 11.6, 3, 1.4);
  p.post(174); p.row(178, 10.2, 11, 1.9); p.stoat(181); p.block(190, 10.6, 1, 1.6, 'fence');
  p.ferry(203.4, 222, 12.4, 320); p.row(206, 11.2, 7, 2.4); p.glass(214, 14.6, 'green'); p.wind(208, 10, 5, 20, 1, 0, 180, 60);
  p.post(229); p.row(232, 7.2, 8, 1.7); p.stoat(240); p.drift(235, 3);
  p.end(248);
});

const auditor = pass({ id: 'the-auditor', name: 'The Auditor', dusk: [0.8, 1], storm: 1 }, [
  [16, 4], [14, 4, 8, 'ice'], [10, 8], [16], [14, 8], [18, 8, 4, 'ice'], [16, 4], [8, 4], [8, 4, 4, 'ice'], [6, 4], [6, 4, 4, 'ice'], [20, 4],
], (p) => {
  p.post(4);
  p.glass(1.4, 7.8, 'aqua');
  p.row(8, 5.2, 4, 1.6); p.row(20, 6.4, 1); p.row(24, 7.4, 1); p.row(28, 8.6, 1);
  p.post(32); p.icicle(36, 12.4); p.shelf(34.6, 12.5, 3, 'ledge');
  p.rope(44, 16.4, 4.8); p.rope(51.6, 16, 4.8); p.arc(41, 47, 10.6, -1, 4); p.glass(47.8, 14, 'violet');
  p.post(58.6); p.stoat(64); p.row(61, 9.2, 4, 1.6);
  for (let i = 0; i < 5; i++) p.row(72 + i * 3, 8.8 - i * 0.7, 1);
  p.post(91); p.drift(94, 3);
  p.sign(98, 'Knock on the lamps while it counts. Stand still when it looks', 'Knock on the lamps while it counts. Stand still when it looks');
  p.audit(104, 131, 4, [110, 117.5, 125]); p.cell(106.4, 5.2); p.cell(129.4, 5.2); p.glass(107.4, 8, 'amber');
  p.end(142);
});

export const PASS = [snowFence, hutToHut, whiteout, auditor];
