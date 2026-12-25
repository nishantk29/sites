export default {
  slug: 'door-sensor',
  name: 'a door sensor',
  title: 'Door sensor',
  group: 'smarthome',
  categories: ['Contact sensor', 'Home security', 'Z-Wave sensor'],
  label: 'A door sensor in layers beside its magnet: cover, circuit board with a small glass switch, chip and antenna, coin battery, and the back with its sticky pad.',
  lead: 'One piece goes on the frame and a magnet goes on the door. As long as the magnet is close, all is well. When it moves away, the sensor sends a message.',
  steps: [
    ['Magnet', 'The smaller piece. It has no wires and no battery, and it never wears out.'],
    ['Glass switch', 'Two thin strips of metal sealed in a glass tube, not quite touching. The magnet pulls them together. Open the door and they spring apart. It is called a reed switch.'],
    ['Chip and antenna', 'Asleep nearly all the time. When the strips part, it wakes, sends a few words by radio and goes back to sleep.'],
    ['Battery', 'A coin cell. It lasts a year or more, because the sensor is only awake for a moment at a time.'],
    ['Sticky back', 'Holds it to the frame with no drilling. Some have a second switch behind the cover, which tells you if someone pulls it open.'],
  ],
  wrong: 'If it gets it wrong',
  fixes: [
    ['It says open when the door is shut', 'The magnet is too far away. Shut the door and look at the gap. Most want half an inch or less, and many have a line on the side that should face the magnet.', 1],
    ['It says nothing at all', 'Change the battery and put the new one in the same way up. If it still does not answer, bring it closer to the hub to see if it is out of range.', 4],
    ['It keeps falling off', 'Clean the paint with rubbing alcohol, let it dry, and use a fresh pad. Press hard for half a minute.', 5],
  ],
  history: [
    ['1853', 'Augustus Pope, a minister near Boston, patented a door alarm. Opening the door closed a circuit, and a bell rang.'],
    ['1858', 'Edwin Holmes had bought the patent and started to sell the alarms. At first people did not trust electricity to do the job.'],
    ['1941', 'Walter Ellwood of Bell Labs was granted a patent for the switch in a glass tube. It was meant for telephone exchanges.'],
  ],
  others: 'Motion, water and temperature sensors are built the same way. Only the part that does the feeling is different.',
  sources: [
    ['Alarm Grid: how a door sensor works', 'https://www.alarmgrid.com/faq/how-does-a-door-contact-sensor-work'],
    ['Brinks Home: when a door sensor goes wrong', 'https://brinkshome.com/help-center/articles/Sensor_troubleshooting'],
    ['Wikipedia: Edwin Holmes and the Pope patent', 'https://en.wikipedia.org/wiki/Edwin_Holmes_(inventor)'],
    ['Google Patents: Ellwood\'s switch', 'https://patents.google.com/patent/US2264746A'],
  ],
};
