export default {
  slug: 'smart-display',
  name: 'a smart display',
  title: 'Smart display',
  group: 'tv',
  categories: ['Smart display'],
  label: 'A smart display pulled apart from front to back: touch screen, strip with microphones and camera, circuit board, speaker, and a cloth-covered body with a switch on top.',
  lead: 'It listens all day for one word and ignores the rest. When it hears that word it records your question, sends it off to a big computer, and shows you what comes back.',
  steps: [
    ['Screen', 'A small tablet screen that feels your finger. A sensor beside it dims the picture when the room gets dark.'],
    ['Microphones', 'Several of them, spread apart. Your voice reaches each one at a slightly different moment, so the chip can tell which way it came from and turn down the rest of the room. The round part is the camera, if it has one.'],
    ['Circuit board', 'Listens for the wake word right here. Only when it thinks it has heard it does it send sound out over Wi-Fi.'],
    ['Speaker', 'Points backward or down in many of them, and uses the table or the wall to spread the sound.'],
    ['Body and switch', 'The switch on top turns the microphones off. On some it slides a cover over the camera too.'],
  ],
  wrong: 'If it does not listen',
  fixes: [
    ['It does not hear you', 'Look for a red light or a crossed-out microphone, and press the switch on top. Then move it away from the TV and at least a hand\'s width from the wall.', 5],
    ['It answers when nobody asked', 'Words that sound like the wake word set it off. "A lesson" can pass for "Alexa". Pick another wake word in the app if it lets you.', 2],
    ['The screen is frozen', 'Pull the plug, wait ten seconds and put it back in. If it happens again, wait longer before you plug it in.', 1],
  ],
  history: [
    ['2014', 'Amazon brought out the Echo, a speaker that answers questions. It had no screen.'],
    ['2017', 'The Echo Show added one, seven inches across, with eight microphones to hear a voice across the room.'],
    ['2020', 'Researchers played hours of TV to 11 smart speakers and logged more than 1,000 phrases that woke them by mistake.'],
  ],
  others: 'A smart speaker is the same thing with no screen. A tablet on a stand does much the same, but its microphones are made for a voice close by.',
  sources: [
    ['TechCrunch: Amazon announces the Echo Show', 'https://techcrunch.com/2017/05/09/amazon-unveils-the-230-echo-show-with-a-screen-for-calls-shipping-june-28/'],
    ['What wakes a smart speaker by mistake (paper)', 'https://arxiv.org/pdf/2008.00508'],
    ['iFixit: Echo Show 8 troubleshooting', 'https://www.ifixit.com/Wiki/Amazon_Echo_Show_8_2nd_Gen_Troubleshooting'],
  ],
};
