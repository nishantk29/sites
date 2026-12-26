export default {
  slug: 'power-bank',
  name: 'a power bank',
  title: 'Power bank',
  group: 'phones',
  categories: ['Power bank'],
  label: 'A power bank pulled apart: lid with a button and four lights, three battery cells side by side, circuit board with its sockets, and the tray they sit in.',
  lead: 'It is a phone battery without the phone. The cells inside give about 3.7 volts and a USB plug needs at least 5, so a small circuit has to push it up on the way out.',
  steps: [
    ['Cells', 'Lithium-ion cells, side by side. They are round like these or flat like the one in a phone. Together they hold the charge.'],
    ['Circuit board', 'Raises the voltage, and stops the cells from being filled too full, drained too low or run too hot.'],
    ['Sockets', 'The phone and the power bank talk through the cable first and agree on how fast to charge. The small oval one usually works both ways, to fill it and to empty it.'],
    ['Button and lights', 'Each light is about a quarter of the charge. The button wakes it up if it has gone to sleep.'],
    ['Case', 'Keeps the cells from being bent or pierced, which could start a fire.'],
  ],
  wrong: 'If it will not charge your phone',
  fixes: [
    ['It fills your phone fewer times than you expect', 'That is normal. The number on the box is for the cells. After the voltage is raised, one marked 10,000 mAh gives your phone about 6,000 to 6,500.', 2],
    ['It switches off with small things', 'Earbuds and watches take so little that it thinks nothing is there. Press the button again, or look in its manual for a low-power mode.', 4],
    ['It is swollen, hot or dented', 'Stop using it and do not charge it. Keep it away from anything that burns, and take it to a place that accepts damaged lithium batteries. Never put it in the trash.', 1],
  ],
  history: [
    ['1970s', 'Stanley Whittingham built a rechargeable lithium battery at Exxon. It could catch fire, and the company dropped it.'],
    ['1985', 'Akira Yoshino in Japan made a safer one, with carbon in place of the metal lithium.'],
    ['1991', 'Sony and Asahi Kasei put it on sale. Phones, laptops and power banks all grew from it.'],
    ['2019', 'Whittingham, Yoshino and John Goodenough shared the Nobel Prize in Chemistry.'],
  ],
  others: 'On a plane in the United States it goes in your carry-on, never in a checked bag. Up to 100 watt-hours, about 27,000 mAh, needs no permission, but some airlines have stricter rules, so check yours.',
  sources: [
    ['Anker: why 10,000 mAh is not 10,000 mAh', 'https://www.anker.com/blogs/power-banks/why-10000mah-power-bank-not-actually-10000mah'],
    ['FAA: batteries carried by passengers', 'https://www.faa.gov/hazmat/packsafe/resources/airline-passengers-batteries'],
    ['Wikipedia: history of the lithium-ion battery', 'https://en.wikipedia.org/wiki/History_of_the_lithium-ion_battery'],
  ],
};
