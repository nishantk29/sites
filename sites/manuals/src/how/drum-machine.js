export default {
  slug: 'drum-machine',
  name: 'a drum machine',
  title: 'Drum machine',
  group: 'dj',
  categories: ['Drum machine'],
  label: 'A drum machine with its layers lifted apart: top panel with a screen and knobs, a sheet of eight rubber pads, the sensors under them, the main board, and the case with its sockets.',
  lead: 'It keeps a list of which drum to play at each step of a bar, usually 16 steps. A clock walks along the list and starts again at the end, for as long as you let it.',
  steps: [
    ['Screen and knobs', 'Pick the sound, set the speed in beats a minute, and bend each sound while it plays.'],
    ['Pads', 'One sheet of soft rubber. Tap a pad to play its sound, or to put it into the list.'],
    ['Sensors', 'One under each pad. It feels how hard you hit, so a soft tap plays a soft drum.'],
    ['Main board', 'Holds the clock, the list and the sounds. Some machines play short recordings of real drums. Others build each sound from electric tones and hiss.'],
    ['Case and sockets', 'Sound goes out here to speakers or headphones. Other sockets keep it in time with a second machine.'],
  ],
  wrong: 'If the beat goes wrong',
  fixes: [
    ['A pad plays twice', 'Put it on a hard, steady table, because the sensors also feel shaking. Lift your fingers right off the pads between hits.', 3],
    ['It drifts from your other gear', 'Only one machine should lead. Set one to send the clock and all the others to follow it.', 4],
    ['No sound comes out', 'Turn up the main volume, then plug headphones straight into it. If you hear it there, the fault is in the cable or the speakers.', 5],
  ],
  history: [
    ['1932', 'Leon Theremin showed the Rhythmicon, built for the composer Henry Cowell. It could play 16 rhythms at once.'],
    ['1959', 'Wurlitzer\'s Side Man, the size of a small cabinet, kept time with a spinning disc like a music box.'],
    ['1980', 'The Linn LM-1 was the first on sale to play recordings of real drums. It cost $4,995, and Prince used one on many records.'],
    ['1980', 'Roland\'s TR-808 made its drums from circuits. About 12,000 were built, and its deep bass drum became the sound of hip-hop.'],
  ],
  others: 'A sampler has the same pads but plays anything you record into it. A groovebox adds a bass line and melodies. Music apps do all of this on a screen.',
  sources: [
    ['Wikipedia: drum machine', 'https://en.wikipedia.org/wiki/Drum_machine'],
    ['Akai: stopping pads from triggering twice', 'https://support.akaipro.com/en/support/solutions/articles/69000800911-akai-pro-mpd218-optimizing-performance-and-reducing-double-triggering'],
    ['MusicRadar: a short history of the drum machine', 'https://www.musicradar.com/news/a-short-history-of-the-drum-machine'],
  ],
};
