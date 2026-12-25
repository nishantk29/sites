export default {
  slug: 'scanner',
  name: 'a scanner',
  title: 'Scanner',
  group: 'computers',
  categories: ['Scanner'],
  label: 'A flatbed scanner opened up: the lid and the glass, a light bar, two long mirrors with a lens, a thin row of light sensors, and the tray with its motor and belt.',
  lead: 'A scanner is a camera that sees one thin line at a time. It slides under the page, takes thousands of lines, and stacks them into a picture.',
  steps: [
    ['Glass and lid', 'The page lies face down on the glass, and the lid holds it flat. Under the edge is a white strip. The scanner looks at that first, to learn what white should look like.'],
    ['Light bar', 'Lights up the thin line of the page that is about to be read. White paper sends back a lot of light, and black ink sends back very little.'],
    ['Mirrors and lens', 'The mirrors fold the light\'s path so it fits in a shallow box. The lens shrinks a line as wide as the page down to the size of the sensor.'],
    ['Sensor', 'A row of tiny light meters, thousands of them side by side. Each one reads one dot. In a color scanner there are three rows, behind red, green and blue filters.'],
    ['Motor and belt', 'Pull the whole carriage along in tiny, equal steps, 300 or more to the inch. A steady bar keeps it straight, because a wobble would bend the picture.'],
  ],
  wrong: 'If a scan looks bad',
  fixes: [
    ['A line runs down every scan', 'Look for a speck or smear on the glass. Unplug the scanner and wipe the glass with a soft cloth. If the line stays, look in your manual for how to calibrate it.', 1],
    ['Part of the page is blurry', 'The paper is not touching the glass there. Many thin scanners only see sharply right at the glass. Press the page flat, above all near the spine of a book.', 4],
    ['The file is huge, but no sharper', 'You may have asked for more dots than the scanner can see. It makes up the extra ones by averaging. For most papers, 300 dots per inch is plenty.', 5],
  ],
  history: [
    ['1957', 'A team led by Russell Kirsch at the US National Bureau of Standards built the first scanner to store pictures in a computer. It could manage 176 dots across.'],
    ['1977', 'Raymond Kurzweil\'s company sold a machine that read books aloud to blind people. Its flatbed scanner was the first to use a light-sensing chip.'],
    ['1987', 'Hewlett-Packard\'s ScanJet brought flatbed scanning to ordinary offices, in 16 shades of gray.'],
  ],
  others: 'Thin, light scanners have no mirrors. Tiny red, green and blue lights sit beside a row of sensors as wide as the page, just under the glass.',
  sources: [
    ['HowStuffWorks: how scanners work', 'https://computer.howstuffworks.com/scanner.htm/printable'],
    ['Wikipedia: image scanner', 'https://en.wikipedia.org/wiki/HP_pstc3100'],
    ['Scanner driver project: the white strip', 'https://sm3600.sourceforge.net/technical.html'],
    ['Epson: a line in every scan', 'https://epson.com/faq/SPT_B11B206201~faq-205957'],
  ],
};
