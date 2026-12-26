// Adwa, 1 March 1896 (Yekatit 23, 1888 in the Ethiopian calendar). North is -z, east is +x. One unit is roughly
// 130 m, but the field is a schematic: the Italian staff's own sketch map was wrong, the sources disagree about
// hours and about who fought where, and no one measured the Ethiopian positions. Sources are listed on the page.
// One figure stands for about 100 soldiers. `w` is a unit's extent east to west and `d` north to south.

export const MEN_PER_FIGURE = 100;
export const DURATION = 112;

// Places the art and the tests both use. Heights are in the art; these are only where things are.
export const PLACES = {
  adwa: [-61, 5], abbaGarima: [-42, 46], shelloda: [-37, -7], endaKidaneMeret: [-24, 19], semayata: [3, 45],
  kidaneMeretPass: [15, 25], raio: [24, 10], belah: [10, -6], belahSpur: [2, -16], rebbiArienni: [23, -13],
  eshasho: [31, -35], mariamShavitu: [-20, -38], gundapta: [46, 3],
};

export const CHAPTERS = [
  { t: 0, focus: ['albertone', 'court'], title: 'A night march', text: 'About three in the morning. Short of food, General Baratieri moves his army forward by moonlight to a line of passes about ten kilometres east of Adwa. Three brigades march side by side and a fourth follows. He hopes Menelik will either attack him there or go home. Around Adwa lies the largest army Ethiopia has ever gathered.' },
  { t: 12, focus: ['albertone', 'gebeyehu', 'court'], title: 'Albertone goes too far', text: 'About six. The sketch map is wrong. Albertone’s brigade of Eritrean soldiers reaches the pass marked Kidane Meret, is told the real one lies further on, and keeps going for another six kilometres. His leading battalion runs into the Ethiopian outposts close to Adwa and is thrown back. The camps are already awake: scouts had reported the march to Ras Alula.' },
  { t: 26, focus: ['albertone', 'gebeyehu', 'court'], title: 'The guns on the saddle', text: 'Eight to half past nine. Albertone lines up on the western slope of Mount Semayata. His fourteen mountain guns break charge after charge coming down from Abba Garima. Fitawrari Gebeyehu, who leads the vanguard, is killed in front of his men. Some accounts say Menelik thought of pulling back, and that Empress Taytu and Ras Mengesha urged him to send in the reserve.' },
  { t: 42, focus: ['albertone', 'shewa', 'court'], title: 'The reserve comes in', text: 'Half past nine to eleven. Menelik sends in the Shewan reserve. Quick-firing guns open from the slopes above. One mass keeps pressing the front while another goes round the south side of Semayata. Surrounded, the brigade breaks. Albertone is taken prisoner and his guns, out of shells, are overrun.' },
  { t: 56, focus: ['dabormida', 'arimondi', 'mikael', 'mengesha', 'makonnen', 'oromo'], title: 'The wrong valley', text: 'Meanwhile, to the north. Ordered to move left and support Albertone, Dabormida’s brigade follows the ground down into the valley of Mariam Shavitu instead and meets the Ethiopian left wing. A gap of about three kilometres opens between him and the centre. Ethiopian columns pour into it and climb the empty spur of Mount Belah.' },
  { t: 68, focus: ['arimondi', 'shewa', 'oromo'], title: 'The centre breaks', text: 'Eleven to half past twelve. Arimondi’s brigade on Mount Belah is attacked from the front, the left and now the right. Ellena’s reserve is fed in piece by piece and swept away. Arimondi is killed. Baratieri orders a retreat, and Ras Mikael’s Oromo horsemen ride into the men streaming east.' },
  { t: 84, focus: ['dabormida', 'mikael', 'makonnen'], title: 'Dabormida alone', text: 'One to four in the afternoon. Dabormida has beaten off every attack and does not know the rest of the army is gone. Then the victors of the centre arrive behind him. Pressed on three sides, he orders a last charge to win room, and then a retreat north-east. He is killed in the valley; how is not known.' },
  { t: 100, focus: ['court'], title: 'Evening', text: 'By nightfall about 6,000 of Baratieri’s men are dead, a little over half of them Italian and the rest Eritrean, and 3,000 to 4,000 are prisoners. Between 4,000 and 7,000 Ethiopians are dead and thousands more are wounded. Seven months later, in the Treaty of Addis Ababa, Italy recognises Ethiopia as an independent state.' },
];

// The deciding moment, drawn a second time close up (engine/moment.js, notes/moments.md): when, what one figure stands
// for in that picture, and the sentence shown beside it.
export const MOMENT = {
  from: 56, to: 68, scale: '100 to 370',
  says: 'You look west here, so north is on the right. Each army weaves the ground it walks over: pale grass for Baratieri’s brigades, bright grass for Menelik’s army. Bare straw is ground nobody has crossed yet.',
};

// side: ethiopia | italy. kind picks how a figure is painted. A unit's `figures` times 100 is close to the strength
// the sources give it; the Ethiopian shares are rough (see "What is uncertain" on the page).
export const UNITS = [
  // --- Baratieri's army: 14,519 men and 56 guns by the official count -----------------------------------------
  { id: 'turitto', side: 'italy', kind: 'askari', figures: 9, through: true, keys: [
    { t: 0, x: 22, z: 24, w: 7, d: 2 }, { t: 4, x: 13, z: 25 }, { t: 12, x: -27, z: 16, w: 3, d: 7 },
    { t: 16, x: -37, z: 11 }, { t: 19, x: -38, z: 11, wild: 1, alive: 0.83 }, { t: 25, x: -20, z: 23, alive: 0.57 },
    { t: 30, x: -13, z: 25, wild: 0.4 }, { t: 50, alive: 0.49, wild: 1 }, { t: 60, x: 6, z: 27, alive: 0.41 },
    { t: 74, x: 40, z: 32 }, { t: 86, x: 70, z: 36 } ] },
  { id: 'albertone', side: 'italy', kind: 'askari', figures: 32, through: true, label: 'Native Brigade', who: 'Albertone', tag: [0, 0], keys: [
    { t: 0, x: 33, z: 23, w: 14, d: 3 }, { t: 4, x: 22, z: 24 }, { t: 6 }, { t: 13, x: -12, z: 28, w: 5, d: 17 },
    { t: 28, x: -11, z: 28, wild: 0.2 }, { t: 42, alive: 0.9, wild: 0.3 }, { t: 50, x: -9, z: 29, w: 7, d: 13, alive: 0.7, wild: 0.8 },
    { t: 56, x: -3, z: 30, w: 9, d: 9, alive: 0.55, wild: 1 }, { t: 64, x: 14, z: 27, w: 12, d: 6, alive: 0.5 },
    { t: 76, x: 44, z: 31 }, { t: 90, x: 70, z: 37, w: 6, d: 8 } ] },
  { id: 'gunsA', side: 'italy', kind: 'gun', figures: 4, through: true, keys: [
    { t: 0, x: 40, z: 23, w: 6, d: 1 }, { t: 4, x: 29, z: 24 }, { t: 6 }, { t: 14, x: -14, z: 24, w: 13, a: 90 }, { t: 18 }, { t: 20, wild: 0.4 },
    { t: 52 }, { t: 56, alive: 0 } ] },
  { id: 'arimondi', side: 'italy', kind: 'italian', figures: 25, through: true, label: '1st Brigade', who: 'Arimondi', tag: [0, 0], keys: [
    { t: 0, x: 52, z: 5, w: 12, d: 3 }, { t: 3, x: 43, z: 6 }, { t: 8 }, { t: 20, x: 27, z: -9, w: 6, d: 8 }, { t: 26 },
    { t: 32, x: 13, z: -5, w: 4, d: 15 }, { t: 58, wild: 0.2 }, { t: 68, alive: 0.9, wild: 0.6 },
    { t: 78, x: 15, z: -5, w: 7, d: 11, alive: 0.62, wild: 1 }, { t: 84, x: 26, z: -10, alive: 0.5 },
    { t: 94, x: 52, z: -26, w: 12, d: 8 }, { t: 106, x: 68, z: -44, w: 6, d: 8 } ] },
  { id: 'gunsB', side: 'italy', kind: 'gun', figures: 2, through: true, keys: [
    { t: 0, x: 60, z: 5, w: 4, d: 1 }, { t: 3, x: 50, z: 6 }, { t: 8 }, { t: 20, x: 30, z: -7 }, { t: 26 },
    { t: 32, x: 15, z: -3, w: 10, a: 90 }, { t: 78 }, { t: 82, alive: 0 } ] },
  { id: 'staff', side: 'italy', kind: 'staff', figures: 2, through: true, label: 'Baratieri', tag: [0, 0], keys: [
    { t: 0, x: 64, z: 9, w: 3, d: 1 }, { t: 22, x: 34, z: -4 }, { t: 30, x: 24, z: 1 }, { t: 78 },
    { t: 88, x: 46, z: -16, wild: 0.6 }, { t: 100, x: 70, z: -34 } ] },
  { id: 'galliano', side: 'italy', kind: 'askari', figures: 8, through: true, keys: [
    { t: 0, x: 71, z: 12, w: 5, d: 2 }, { t: 24, x: 48, z: 8 }, { t: 40, x: 20, z: 17, w: 3, d: 7 }, { t: 64, wild: 0.3 },
    { t: 72, alive: 0.75, wild: 1 }, { t: 80, x: 23, z: 15, alive: 0.4 }, { t: 92, x: 50, z: 16 }, { t: 104, x: 71, z: 20 } ] },
  { id: 'ellena', side: 'italy', kind: 'italian', figures: 33, through: true, label: 'Reserve', who: 'Ellena', tag: [0, 0], keys: [
    { t: 0, x: 66, z: 4, w: 14, d: 4 }, { t: 6 }, { t: 24, x: 46, z: 2, w: 9, d: 7 }, { t: 34, x: 31, z: -8, w: 7, d: 9 },
    { t: 62, wild: 0.2 }, { t: 70, x: 25, z: -5, w: 7, d: 15, wild: 0.6, alive: 0.96 }, { t: 82, x: 28, z: -5, alive: 0.79, wild: 1 },
    { t: 94, x: 56, z: -14, w: 12, d: 9, alive: 0.75 }, { t: 106, x: 68, z: -24, w: 8, d: 10 } ] },
  { id: 'gunsD', side: 'italy', kind: 'gun', figures: 2, through: true, keys: [
    { t: 0, x: 72, z: 1, w: 3, d: 1 }, { t: 6 }, { t: 24, x: 52, z: 0 }, { t: 34, x: 33, z: -4, w: 8, a: 90 }, { t: 80 }, { t: 84, alive: 0 } ] },
  { id: 'dabormida', side: 'italy', kind: 'italian', figures: 38, through: true, label: '2nd Brigade', who: 'Dabormida', tag: [0, 0], keys: [
    { t: 0, x: 58, z: -19, w: 14, d: 3 }, { t: 14, x: 25, z: -15, w: 6, d: 8 }, { t: 26 }, { t: 32, x: 14, z: -22, w: 12, d: 4 },
    { t: 44, x: -8, z: -34, w: 5, d: 15 }, { t: 50, wild: 0.3 }, { t: 84, alive: 0.92, wild: 0.4 },
    { t: 90, x: -7, z: -35, w: 8, d: 13, alive: 0.84, wild: 0.8 }, { t: 94, x: -13, z: -36, alive: 0.76, wild: 1 },
    { t: 100, x: 2, z: -43, w: 10, d: 8, alive: 0.66 }, { t: 106, x: 26, z: -56, w: 12, d: 6, alive: 0.6 }, { t: 112, x: 48, z: -64 } ] },
  { id: 'gunsC', side: 'italy', kind: 'gun', figures: 3, through: true, keys: [
    { t: 0, x: 67, z: -19, w: 5, d: 1 }, { t: 14, x: 29, z: -13 }, { t: 26 }, { t: 32, x: 20, z: -20 },
    { t: 44, x: -4, z: -32, w: 13, a: 90 }, { t: 94 }, { t: 98, alive: 0 } ] },

  // --- Menelik's army: about 100,000 fighting men; the shares between the lords are rough ----------------------
  { id: 'court', side: 'ethiopia', kind: 'court', figures: 8, through: true, label: 'Menelik and Taytu', who: 'with the clergy', tag: [0, 0], keys: [
    { t: 0, x: -64, z: 14, w: 7, d: 3 }, { t: 12 }, { t: 22, x: -47, z: 27, d: 7 }, { t: 36 }, { t: 41, x: -42, z: 30 }, { t: 60 }, { t: 72, x: -36, z: 24, d: 8 } ] },
  { id: 'gebeyehu', side: 'ethiopia', kind: 'foot', figures: 20, through: true, label: 'Vanguard', who: 'Fitawrari Gebeyehu', tag: [0, 0], keys: [
    { t: 0, x: -50, z: 12, w: 4, d: 8 }, { t: 12 }, { t: 17, x: -40, z: 12, w: 4, d: 10, wild: 0.6 }, { t: 24, x: -30, z: 17, wild: 1 },
    { t: 31, x: -19, z: 24, alive: 0.77 }, { t: 34, x: -18, z: 24, alive: 0.44 }, { t: 39, x: -29, z: 19, alive: 0.4, wild: 0.5 },
    { t: 46, x: -22, z: 22 }, { t: 60, x: -14, z: 25, wild: 0.2 } ] },
  { id: 'makonnen', side: 'ethiopia', kind: 'foot', figures: 150, through: true, label: 'Men of Harar', who: 'Ras Makonnen', tag: [0, 0], keys: [
    { t: 0, x: -58, z: 3, w: 9, d: 16 }, { t: 13 }, { t: 20, x: -37, z: 14, w: 8, d: 22, wild: 0.5 }, { t: 25, x: -27, z: 18, wild: 0.9 },
    { t: 28, x: -32, z: 15, alive: 0.98 }, { t: 31, x: -25, z: 19 }, { t: 34, x: -31, z: 16, alive: 0.96 }, { t: 37, x: -25, z: 19 },
    { t: 40, x: -30, z: 16, alive: 0.94 }, { t: 46, x: -22, z: 20 }, { t: 54, x: -15, z: 24, alive: 0.93 },
    { t: 60, x: -14, z: 4, w: 10, d: 14, wild: 0.5 }, { t: 68, x: 0, z: -15, w: 9, d: 12 }, { t: 78, x: 8, z: -14, wild: 0.9, alive: 0.92 },
    { t: 88, x: 6, z: -27, w: 14, d: 8 }, { t: 96, x: 0, z: -31, alive: 0.91 }, { t: 106, x: 14, z: -42, wild: 0.5 } ] },
  { id: 'atikem', side: 'ethiopia', kind: 'foot', figures: 80, through: true, label: 'Men of Gondar and Wag', tag: [0, 0], keys: [
    { t: 0, x: -68, z: 33, w: 7, d: 14 }, { t: 14 }, { t: 23, x: -36, z: 25, w: 6, d: 13, wild: 0.5 }, { t: 30, x: -28, z: 27, wild: 0.9 },
    { t: 35, x: -32, z: 25, alive: 0.98 }, { t: 42, x: -26, z: 28 }, { t: 52, x: -17, z: 31, alive: 0.96 }, { t: 58, x: -5, z: 29 },
    { t: 68, x: 9, z: 15, w: 7, d: 12 }, { t: 80, x: 17, z: 13, alive: 0.95, wild: 1 }, { t: 92, x: 30, z: 18, wild: 0.5 }, { t: 104, x: 44, z: 19 } ] },
  { id: 'tekle', side: 'ethiopia', kind: 'foot', figures: 60, through: true, label: 'Men of Gojjam', who: 'King Tekle Haymanot', tag: [0, 0], keys: [
    { t: 0, x: -57, z: 27, w: 8, d: 9 }, { t: 14 }, { t: 22, x: -36, z: 33, w: 6, d: 10, wild: 0.4 }, { t: 34, x: -27, z: 37, wild: 0.7 },
    { t: 46, x: -15, z: 42, w: 10, d: 6, alive: 0.98 }, { t: 54, x: -4, z: 35, w: 9, d: 8, alive: 0.96, wild: 1 },
    { t: 66, x: 8, z: 32, wild: 0.5 }, { t: 80, x: 17, z: 24 }, { t: 94, x: 28, z: 26, wild: 0.3 } ] },
  { id: 'taytu', side: 'ethiopia', kind: 'foot', figures: 50, through: true, label: 'Taytu’s men', tag: [0, 0], keys: [
    { t: 0, x: -66, z: 3, w: 5, d: 10 }, { t: 14 }, { t: 24, x: -43, z: 5, w: 5, d: 11 }, { t: 42, wild: 0.3 },
    { t: 49, x: -19, z: 13, w: 9, d: 6, wild: 1 }, { t: 55, x: -12, z: 17, alive: 0.96 }, { t: 66, x: -14, z: 18, wild: 0.3 },
    // In the evening they go back to the camps with their prisoners.
    { t: 82, wild: 0 }, { t: 98, x: -43, z: 1, w: 4, d: 20 }, { t: 112, x: -44, z: 27 } ] },
  { id: 'shewa', side: 'ethiopia', kind: 'foot', figures: 160, through: true, label: 'Shewan reserve', who: 'the emperor’s army', tag: [0, 0], keys: [
    { t: 0, x: -65, z: 18, w: 9, d: 16 }, { t: 14 }, { t: 24, x: -45, z: 17, w: 7, d: 20 }, { t: 42, wild: 0.3 },
    { t: 49, x: -25, z: 22, w: 7, d: 19, wild: 1 }, { t: 55, x: -15, z: 26, alive: 0.98 }, { t: 60, x: -12, z: 6, w: 9, d: 14, wild: 0.6 },
    { t: 70, x: 1, z: -15, w: 8, d: 10, wild: 0.9 }, { t: 78, x: 6, z: -6, w: 7, d: 16, alive: 0.97, wild: 1 },
    { t: 86, x: 15, z: -6, alive: 0.96 }, { t: 96, x: 30, z: -8, w: 10, d: 14, wild: 0.5 }, { t: 108, x: 42, z: -8 } ] },
  { id: 'guard', side: 'ethiopia', kind: 'foot', figures: 140, through: true, label: 'Shewans', tag: [0, 0], keys: [
    { t: 0, x: -70, z: -8, w: 6, d: 20 }, { t: 14 }, { t: 25, x: -46, z: 33, w: 7, d: 12 }, { t: 42, wild: 0.3 },
    { t: 49, x: -29, z: 32, wild: 1 }, { t: 56, x: -12, z: 33, w: 8, d: 12, alive: 0.98 }, { t: 64, x: 2, z: 30, wild: 0.6 },
    { t: 72, x: 12, z: 19, w: 6, d: 14, wild: 1 }, { t: 82, x: 19, z: 6, alive: 0.97 }, { t: 92, x: 34, z: 4, w: 10, d: 12, wild: 0.5 }, { t: 104, x: 50, z: 4 } ] },
  { id: 'wale', side: 'ethiopia', kind: 'foot', figures: 80, through: true, label: 'Men of Yejju', who: 'Ras Wale', tag: [0, 0], keys: [
    { t: 0, x: -69, z: -25, w: 6, d: 13 }, { t: 15 }, { t: 26, x: -49, z: -3, w: 6, d: 11 }, { t: 40, x: -29, z: 8, wild: 0.6 },
    { t: 50, x: -16, z: 9, w: 9, d: 6, wild: 1 }, { t: 56, x: -8, z: 12, alive: 0.98 }, { t: 66, x: -2, z: 0, w: 6, d: 12 },
    { t: 76, x: 5, z: 1, alive: 0.95 }, { t: 86, x: 16, z: 1, wild: 0.6 }, { t: 98, x: 38, z: -2 } ] },
  { id: 'mikael', side: 'ethiopia', kind: 'foot', figures: 60, through: true, label: 'Men of Wollo', who: 'Ras Mikael', tag: [0, 0], keys: [
    { t: 0, x: -57, z: -12, w: 8, d: 9 }, { t: 15 }, { t: 30, x: -40, z: -18, w: 6, d: 10 }, { t: 44, x: -24, z: -27, w: 5, d: 11, wild: 0.4 },
    { t: 50, x: -17, z: -30, wild: 0.9 }, { t: 55, x: -22, z: -28, alive: 0.98 }, { t: 62, x: -16, z: -30 }, { t: 68, x: -21, z: -28, alive: 0.96 },
    { t: 76, x: -16, z: -30 }, { t: 84, x: -20, z: -29, alive: 0.95 }, { t: 96, x: -15, z: -31, alive: 0.94, wild: 1 }, { t: 104, x: -4, z: -38, wild: 0.4 } ] },
  { id: 'oromo', side: 'ethiopia', kind: 'horse', figures: 60, through: true, label: 'Oromo horsemen', tag: [0, 0], keys: [
    { t: 0, x: -63, z: -17, w: 9, d: 8, wild: 0.2 }, { t: 16 }, { t: 36, x: -37, z: 6, w: 6, d: 9 }, { t: 42 }, { t: 48, x: -25, z: -2 },
    { t: 54, x: -28, z: -20, w: 8, d: 7 }, { t: 66, x: -13, z: -15, w: 10, d: 6 }, { t: 76, x: 2, z: -22, wild: 0.5 },
    { t: 84, x: 26, z: -17, w: 12, d: 7, wild: 1 }, { t: 92, x: 46, z: -22, alive: 0.97 }, { t: 100, x: 60, z: -31 }, { t: 108, x: 64, z: -40, wild: 0.4 } ] },
  { id: 'mengesha', side: 'ethiopia', kind: 'foot', figures: 70, through: true, label: 'Men of Tigray', who: 'Ras Mengesha', tag: [0, 0], keys: [
    { t: 0, x: -52, z: -29, w: 8, d: 10 }, { t: 15 }, { t: 40, x: -27, z: -40, w: 5, d: 12, wild: 0.3 }, { t: 48, x: -19, z: -41, wild: 0.9 },
    { t: 54, x: -24, z: -40, alive: 0.98 }, { t: 60, x: -18, z: -41 }, { t: 66, x: -23, z: -40, alive: 0.96 }, { t: 74, x: -18, z: -41 },
    { t: 82, x: -22, z: -40, alive: 0.94 }, { t: 96, x: -17, z: -42, alive: 0.93, wild: 1 }, { t: 106, x: -2, z: -47, wild: 0.4 } ] },
  { id: 'alula', side: 'ethiopia', kind: 'foot', figures: 30, through: true, label: 'Ras Alula', tag: [0, 0], keys: [
    { t: 0, x: -41, z: -49, w: 6, d: 6 }, { t: 30 }, { t: 56, x: -24, z: -52 }, { t: 84, x: -12, z: -50, w: 9, d: 4, wild: 0.5 },
    { t: 94, x: -4, z: -47, wild: 1, alive: 0.95 }, { t: 106, x: 10, z: -51, wild: 0.4 } ] },
];

// People who are in the picture but not in the count: women of the camps bringing water in the evening, and prisoners, who are counted
// among the brigades above. They walk by the same rules as a unit.
export const FOLK = [
  { id: 'water1', side: 'ethiopia', kind: 'water', figures: 1, through: true, keys: [{ t: 0, x: -52, z: 34, w: 1, d: 1 }, { t: 97 }, { t: 105, x: -33, z: 30.5 }, { t: 112, x: -29, z: 29.5 }] },
  { id: 'water2', side: 'ethiopia', kind: 'water', figures: 1, through: true, keys: [{ t: 0, x: -50, z: 12, w: 1, d: 1 }, { t: 96 }, { t: 108, x: -32, z: 17.5 }, { t: 112, x: -30.5, z: 18 }] },
  { id: 'prisoners', side: 'italy', kind: 'captive', figures: 14, through: true, keys: [{ t: 0, x: -20, z: -4, w: 2, d: 9 }, { t: 82 }, { t: 98, x: -39.5, z: 0 }, { t: 112, x: -40.5, z: 27 }] },
];

// The strategy this battle teaches: one short line a side for each chapter, written for someone new to military history.
export const STRATEGY = "Catch them divided";
export const LESSONS = [
  { ethiopia: "Fight before the food runs out.", italy: "Take the passes before dawn, and strike first.", why: "Neither army could wait. The Italians went forward at night over ground they knew only from a sketch map." },
  { ethiopia: "Catch the nearest brigade on its own.", italy: "Stop at the pass marked on the map.", why: "The map was wrong. Albertone’s brigade went on another six kilometres, far in front of the rest." },
  { ethiopia: "Charge the guns again and again.", italy: "Hold the slope with mountain guns.", why: "The guns broke every charge, but Albertone was alone and no other brigade was near enough to help." },
  { ethiopia: "Bring in fresh men, and go round the side.", italy: "Hold on until help comes.", why: "Menelik’s reserve hit the front and the south side together. The brigade was surrounded." },
  { ethiopia: "Get between the brigades.", italy: "Move left and join Albertone.", why: "Dabormida took the wrong valley. A gap of about three kilometres opened, and Ethiopian columns poured into it." },
  { ethiopia: "Hit the middle while it stands alone.", italy: "Hold the middle with the reserve.", why: "Arimondi’s brigade was attacked from three sides. Its reserve was fed in a piece at a time and swept away." },
  { ethiopia: "Finish the last brigade.", italy: "Fall back to the pass.", why: "Dabormida did not know the rest of the army was gone. The winners of the centre came up behind him." },
  { ethiopia: "Hold the field.", italy: "Get away.", why: "No Italian brigade had ever fought beside another. Seven months later Italy recognised Ethiopia as independent." },
];
export const IDEA = "Beat an army one piece at a time, before the pieces can help each other.";
