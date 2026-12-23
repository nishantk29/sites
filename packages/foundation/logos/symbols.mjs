// One symbol per site, game and helper, drawn with the kit in geometry.mjs. docs/logo-family.md has the rules.
// Every symbol is our own drawing from a plain idea (a hat, a ladder, a lock). Nothing is traced from a published logo,
// game piece or character. Keep each one to a few strokes: it has to read at 16px.
// Coordinates are the centre line of the stroke, inside 13..51. The stroke adds 3 on every side.
import { line, poly, circle, rrect, dot, solid, path, turn } from './geometry.mjs';

const BIG = 6.5; // the bigger solid dot, for heads and bulbs

export const SYMBOLS = {
  // ---- sites -------------------------------------------------------------------------------------------------------
  sites: () => [circle(32, 32, 19), path('M32 13C24 22 24 42 32 51C40 42 40 22 32 13Z'), line(13, 32, 51, 32)],
  battles: () => turn([solid('M32 8L37 16V36H27V16Z'), line(22, 40, 42, 40), line(32, 40, 32, 49), dot(32, 54)], 45),
  manuals: () => [path('M32 21C27 16 20 15 13 17V47C20 45 27 46 32 51C37 46 44 45 51 47V17C44 15 37 16 32 21Z'), line(32, 21, 32, 51)],
  trains: () => [rrect(13, 13, 38, 24, 8), line(22, 25, 42, 25), dot(23, 43), dot(41, 43), line(13, 51, 51, 51)],
  power: () => [poly([[35, 13], [19, 35], [30, 35], [28, 51], [45, 27], [34, 27]], true)],
  receipts: () => [path('M19 13H45V51L40 47L35 51L30 47L25 51L19 47Z'), poly([[26, 29], [31, 34], [39, 24]])],
  reelmap: () => [path('M32 51C24 41 19 35 19 27a13 13 0 0 1 26 0C45 35 40 41 32 51Z'), dot(32, 27, 4.5)],
  watchnext: () => [rrect(13, 15, 38, 28, 7), solid('M28 23L28 35L38 29Z'), line(24, 51, 40, 51)],
  arcade: () => [dot(32, 18, BIG), line(32, 24, 32, 38), rrect(15, 38, 34, 13, 5)],

  // ---- games -------------------------------------------------------------------------------------------------------
  gamenight: () => [dot(32, 17, 7), line(24, 31, 40, 31), path('M26 31C27 39 24 45 20 51H44C40 45 37 39 38 31')],
  mafia: () => [path('M41 14.5C28 15 18 24 18 35C18 44 25 50.5 34.5 50.5C41 50.5 46.5 47 49.5 42C40 43 31 36 31 26C31 21.5 35 17 41 14.5Z')],
  gilded: () => [poly([[13, 26], [32, 13], [51, 26]], true), line(22, 36, 22, 44), line(42, 36, 42, 44), line(13, 51, 51, 51)],
  quest: () => [path('M32 51C21 46 15 38 15 27V18L32 13L49 18V27C49 38 43 46 32 51Z'), line(32, 14, 32, 50)],
  imposter: () => [poly([[16, 49], [19, 37], [41, 15], [49, 23], [27, 45]], true), line(34, 22, 42, 30)],
  bluff: () => [rrect(14, 14, 36, 36, 9), dot(23, 23), dot(32, 32), dot(41, 41)],
  feint: () => [path('M16 15H48V29C48 41 41 49 32 51C23 49 16 41 16 29Z'), dot(25, 28), dot(39, 28)],
  brass: () => [rrect(13, 19, 38, 30, 7), path('M51 30H40a5 5 0 0 0 0 10h11')],
  // Top Rung: a stack of rungs, the top one crowned by a dot
  clue: () => [line(13, 49, 51, 49), line(19, 37, 45, 37), line(25, 25, 39, 25), dot(32, 13.5, 4)],
  // Running Order: two cars swap places
  breaker: () => [path('M15 24H49M41 16L49 24L41 32'), path('M49 42H15M23 34L15 42L23 50')],
  duel: () => [poly([[13, 20], [25, 32], [13, 44]]), poly([[51, 20], [39, 32], [51, 44]])],
  deduce: () => [circle(27, 27, 13), line(37, 37, 50, 50)],
  // False Alibi: a floor plan of rooms with one dot, the liar
  whodunit: () => [rrect(13, 13, 38, 38, 5), line(13, 32, 32, 32), line(32, 13, 32, 51), dot(42, 41.5, 3.5)],
  // Threestep: three steps up, one ribbon; the dot is the circle that starts it
  numberpath: () => [path('M15 50H27V38H39V26H49'), dot(49, 14, 5)],
  // Gather: five dots drawn into one bunch
  fourgroups: () => [dot(32, 17, 6.5), dot(47, 28, 6.5), dot(41, 46, 6.5), dot(23, 46, 6.5), dot(17, 28, 6.5)],
  wordladder: () => [line(20, 13, 20, 51), line(44, 13, 44, 51), line(20, 20, 44, 20), line(20, 32, 44, 32), line(20, 44, 44, 44)],
  lastletter: () => [rrect(13, 22, 26, 20, 10), rrect(25, 22, 26, 20, 10)],
  oddoneout: () => [circle(21, 23, 8), circle(43, 23, 8), dot(32, 44, 7)],
  spark: () => [path('M33 13C34 21 46 26 46 38C46 45.7 39.7 51 32 51C24.3 51 18 45.7 18 38C18 31 22 27 25 23C26 27 28 30 30 31C31 25 31 19 33 13Z')],
  hearts: () => [path('M32 50C14 38 13 27 15 22C18 15 28 15 32 24C36 15 46 15 49 22C51 27 50 38 32 50Z')],
  spades: () => [path('M32 13C41 24 51 29 51 37C51 43 46 47 41 46C38 46 35 45 33 43C34 47 35 49 38 51H26C29 49 30 47 31 43C29 45 26 46 23 46C18 47 13 43 13 37C13 29 23 24 32 13Z')],
  gin: () => [poly([[32, 13], [49, 32], [32, 51], [15, 32]], true)],
  cribbage: () => [rrect(13, 19, 38, 26, 7), dot(23, 27), dot(32, 27), dot(41, 27), dot(23, 37), dot(32, 37), dot(41, 37)],
  eightswild: () => [rrect(15, 13, 34, 38, 6), line(32, 24, 32, 40), line(25.1, 28, 38.9, 36), line(25.1, 36, 38.9, 28)],
  odd: () => [rrect(13, 21, 19, 28, 5)].concat(turn([solid('M34 19H48V41H34Z')], 14, 41, 30)),
  // Rooftops: two roofs, one raised above the other
  property: () => [poly([[13, 33], [32, 15], [51, 33]]), poly([[18, 50], [32, 37], [46, 50]])],
  rentday: () => [circle(24, 24, 9), line(31, 31, 49, 49), line(42, 42, 48, 36)],
  tablequestions: () => [rrect(13, 15, 38, 26, 8), path('M23 41L21 51L32 41')],
  twotruths: () => [dot(18, 32, 6.5), dot(32, 32, 6.5), circle(45.5, 32, 5.5)],
  waystone: () => [poly([[32, 13], [49, 22.5], [49, 41.5], [32, 51], [15, 41.5], [15, 22.5]], true), dot(32, 32, 4.5)],
  // ---- helpers and games being built ---------------------------------------------------------------------------------
  tabletools: () => [line(19, 13, 45, 13), line(19, 51, 45, 51), path('M22 13C22 25 30 29 32 32C30 35 22 39 22 51'), path('M42 13C42 25 34 29 32 32C34 35 42 39 42 51')],
  scorekeeper: () => [poly([[32.0, 14.0], [37.1, 26.0], [50.1, 27.1], [40.2, 35.7], [43.2, 48.4], [32.0, 41.6], [20.8, 48.4], [23.8, 35.7], [13.9, 27.1], [26.9, 26.0]], true)],
  firstplayer: () => [circle(32, 32, 19), line(32, 32, 42, 22), dot(32, 32, 3.5)],
  slacktide: () => [path('M13 25Q19.25 17 25.5 25T38 25T51 25'), path('M13 40Q19.25 32 25.5 40T38 40T51 40')],
  answeringroom: () => [dot(18, 32, BIG), path('M30 22a14 14 0 0 1 0 20'), path('M40 15a24 24 0 0 1 0 34')],
  heldpane: () => [rrect(18, 13, 28, 38, 5), line(26, 33, 37, 22), line(26, 42, 42, 26)],
};
