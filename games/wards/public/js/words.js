// The words of the game that are not part of a lock's plan: what each tool is for, how each warden is beaten, what the
// hint says, and the labels on the thirty-six keys Odo finds.
export const TOOLS = {
  bar: ['The bar', 'Hold Tool to block a blow. Face a floor plate and press it to wedge the plate down.'],
  lamp: ['The lamp', 'It lights the way. Face a brass bowl and press Tool to light it.'],
  magnet: ['The magnet', 'Face an iron block from a distance and press Tool to pull it to you.'],
  file: ['The file', 'Face a set of bars and press Tool to cut them.'],
  mirror: ['The mirror', 'Stand in a beam, face where the light should go, and press Tool.'],
};
export const TIPS = {
  doorman: 'Let him charge into a wall. Strike while the latch hangs out.',
  weigher: 'Pull all three levers to bring it down to the floor. Then strike.',
  usher: 'Look at the mark on its face. Take the key with the same mark and it bows to you.',
  sisters: 'One comes up at a time. Strike her before she sinks, until all five are set.',
  combination: 'Only the red notch can be struck. Step over the hand as it comes round, or guard.',
  shackle: 'Turn the valve that glows to drain the floor. It can’t swim on dry land.',
  clerk: 'Wait for the clock to run down. Strike while the clerk is asleep, and step back before it wakes.',
  joiner: 'Three drawers shoot out and one side is open. Strike the open side.',
  reader: 'Step on the letters in order to spell what the sign says. Then strike.',
  lodestone: 'Shove a block at it while it pulls. The block sticks and it stops to shake it off.',
  copyist: 'It mirrors every step you take. Walk so that it treads in the glue.',
  founder: 'It fights three ways: like the Doorman, then the Usher, then the Joiner.',
};
export const DEEDS = {
  lever: 'Pull this lever.', post: 'Turn this mirror.', stand: 'Take this key. It swaps with the one you carry.', clasp: 'Unlock this clasp with a small key.', lift: 'Pick the bar up again.', wedge: 'Wedge this plate down with the bar.',
  file: 'File through these bars.', light: 'Light this bowl.', aim: 'Hold the mirror here and turn the beam.', draw: 'Stand here and pull the iron block to you.', push: 'Push this block.', step: 'Step off the plate this way.', enter: 'Step here.', wait: 'Wait here for the lock to turn.', walk: 'Go through here. The warden is waiting.',
};
export const LABELS = {
  latch: ['Garden gate. The garden has gone.', 'Coal shed. Also fits the vicarage.', 'Do not lend to Edmund.'],
  levers: ['Left-hand scale, assay office. It was never the scale that lied.', 'Pantry, before Lent.', 'Pantry, after Lent.'],
  warded: ['Row seven, seat four. She always came late.', 'Cloakroom. One umbrella, still waiting.', 'Stage door. Knock anyway.'],
  pins: ['Number one, Sister Street.', 'Number two, Sister Street. They aren’t speaking.', 'Music box. Plays when it wants to.'],
  wheel: ['Safe, top shelf. Contents: one smaller safe.', 'Smaller safe. Contents: this key.', 'Bicycle, somewhere in the east.'],
  padlock: ['Boat shed. The boat left without it.', 'Diver’s locker. Wet inside.', 'Harbour bell. Ring twice for fog.'],
  timelock: ['Night desk, bottom drawer. Biscuits.', 'Station clock. Seven minutes slow, and loved for it.', 'Calendar case. Opens on Thursdays.'],
  box: ['Jewel box, tray two. A milk tooth and a receipt.', 'The drawer that sticks. Lift, then pull.', 'Doll’s house, front door.'],
  letters: ['Diary, 1871. Private.', 'Diary, 1872. Nothing happened.', 'Letterbox. We keep the ones with no address.'],
  magnet: ['Compass case. It points at the kettle.', 'Tool chest. If found, it was Priya’s first.', 'Shop door. The bell still works.'],
  skeleton: ['Fits nothing. Kept for company.', 'Fits everything on Tanner’s Row. Tell no one on Tanner’s Row.', 'Copy of a copy. Turns, but doesn’t mean it.'],
  master: ['My father’s bench. O.', 'Front door, Hasp. Leave it on the latch.', 'The first lock I ever opened. O.'],
};
export const ENDING = 'Every lock in Hasp is open for the first time in two hundred years. By Monday people were asking Odo to close a few.';
