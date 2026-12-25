export default {
  slug: 'mixer',
  name: 'a mixer',
  title: 'Mixer',
  group: 'dj',
  categories: ['DJ mixer', 'Mixing console'],
  label: 'A two-channel mixer in layers: knobs and sliders lifted off the panel, the panel with its meters, the circuit board, and the case with its sockets.',
  lead: 'Every sound gets its own column of controls. You set how loud each one is and how it sounds, and the mixer adds them together and sends the sum to the speakers.',
  steps: [
    ['Sockets', 'Turntables, players and microphones plug in here. They differ a lot in strength, so each kind has its own socket or switch.'],
    ['Knobs', 'The top one, gain, brings a weak or strong sound to the same level. The others turn the treble, middle and bass up or down.'],
    ['Channel sliders', 'How much of each sound goes into the mix. People call them faders. Inside, a small metal finger slides along a track, and where it stops sets the level.'],
    ['Crossfader', 'Slides from one record to the other. In the middle you hear both. Desks for bands do not have one.'],
    ['Meters', 'Columns of lights that show how strong the sound is. Green and yellow are fine. Red means it is too strong and will come out rough.'],
    ['Circuit board', 'Each knob moves a part on this board. Chips add the channels into one signal, or turn them into numbers and do it with math.'],
  ],
  wrong: 'If it sounds wrong',
  fixes: [
    ['It is rough and harsh', 'A light is probably red. Turn down the gain knob at the top of that column, not the slider.', 2],
    ['There is hiss behind the music', 'The gain is too low and the slider is making up for it. Turn the gain up and bring the slider back to its 0 mark.', 3],
    ['A slider crackles', 'Dust has got onto the track. Move it end to end a few dozen times. If that fails, use a spray made for faders, with the power off. Many DJ mixers let you swap the crossfader.', 4],
  ],
  history: [
    ['Early 1970s', 'Alex Rosner built a red mixer called Rosie for the New York DJ Francis Grasso. He could hear the next record in headphones before anyone else did.'],
    ['1970s', 'Rudy Bozak turned a mixer for public address systems into one for clubs. It was the standard for most of the decade.'],
    ['1977', 'The Citronic SMP101, sold in Britain, was the first on sale with a crossfader.'],
  ],
  others: 'A DJ mixer has two to four columns and a crossfader. A desk for a band has the same column repeated for each microphone. A controller looks the same but only sends your moves to a computer.',
  sources: [
    ['Yamaha: setting the gain', 'https://hub.yamaha.com/gain-staging'],
    ['MusicRadar: how to use a mixing console', 'https://www.musicradar.com/tutorials/music-production-tutorials/if-you-understand-the-workings-of-a-single-channel-then-youve-got-the-basics-of-the-entire-desk-how-to-use-a-mixing-console'],
    ['Red Bull Music Academy: the evolution of DJ mixers', 'https://daily.redbullmusicacademy.com/2019/06/evolution-of-dj-mixers'],
  ],
};
