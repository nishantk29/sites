export default {
  slug: 'keyboard',
  name: 'a keyboard',
  title: 'Keyboard',
  group: 'computers',
  categories: ['Keyboard'],
  label: 'A slice of a mechanical keyboard with one key pulled up out of it: cap, stem, spring and housing, then the circuit board and the case with its battery.',
  lead: 'Each key is a small switch on a spring. A chip checks all of them many times a second, and when it finds one pressed it sends the computer a number for that key.',
  steps: [
    ['Cap', 'The part you touch. It only sits on the stem, so it pulls straight up and off for cleaning.'],
    ['Stem', 'Slides down when you press. Its shape decides the feel: smooth all the way, a bump halfway, or a bump with a click.'],
    ['Spring', 'Pushes the key back up. A stiffer spring makes a heavier key.'],
    ['Housing', 'Holds two bits of springy metal apart. The stem lets them touch partway down, so a key works before it hits the bottom.'],
    ['Circuit board', 'The switches are wired in rows and columns. The chip checks one line at a time, so it needs far fewer wires than there are keys.'],
    ['Case and battery', 'A wireless keyboard has a battery and a radio in here. One with a cable needs neither.'],
  ],
  wrong: 'If a key misbehaves',
  fixes: [
    ['One key sticks', 'Pull the cap off and blow the crumbs out from around the stem. Wash the cap in soapy water and let it dry before you put it back.', 1],
    ['One key types twice or not at all', 'The metal inside the switch is dirty or worn. On a board where the switches pull out, put in a new one, with its two pins straight.', 4],
    ['Nothing works', 'Charge it, or plug in the cable. Then check the small switch on the back or side, because many keyboards have one for cable, Bluetooth and off.', 6],
  ],
  history: [
    ['1868', 'Christopher Latham Sholes and three partners in Milwaukee patented a typewriter. Its keys were in alphabetical order.'],
    ['1878', 'A Sholes patent shows the QWERTY layout for the first time. Nobody is sure why he chose it. The story that it was meant to stop jams is disputed.'],
    ['1981', 'IBM put a spring that buckles with a loud snap under every key. People still look for those keyboards today.'],
  ],
  others: 'Most cheap keyboards have a sheet of soft rubber domes in place of the switches. A laptop uses the same idea, with a tiny folding frame to keep each key level.',
  sources: [
    ['Cherry: how a mechanical key switch works', 'https://www.cherry.de/en-us/company/cherry-technologies/mechanical-technology'],
    ['Smithsonian Magazine: the legend of the QWERTY keyboard', 'https://www.smithsonianmag.com/arts-culture/fact-of-fiction-the-legend-of-the-qwerty-keyboard-49863249/'],
    ['Tom\'s Hardware: history of mechanical keyboards', 'https://www.tomshardware.com/picturestory/736-history-of-mechanical-keyboards.html'],
  ],
};
