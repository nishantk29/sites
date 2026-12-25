export default {
  slug: 'air-purifier',
  name: 'an air purifier',
  title: 'Air purifier',
  group: 'cleaning',
  categories: ['Air purifier', 'Air Purifier'],
  label: 'A round air purifier stacked apart: vents and buttons, fan, a filter in three layers, and a base with slots.',
  lead: 'It is a fan and a filter. The fan pulls the air of the room through a wall of folded paper, over and over, and each pass leaves more dust, smoke and pollen behind.',
  steps: [
    ['Vents and buttons', 'Clean air leaves at the top. Keep it clear, because anything that blocks it slows the whole machine down.'],
    ['Fan', 'Pulls air up through the middle of the filter. The higher the speed, the more air it cleans and the more noise it makes.'],
    ['Outer mesh', 'Stops hair and lint before they clog the paper. This is the only layer that you should clean.'],
    ['Paper filter', 'A mat of very thin fibers, folded to fit a lot of it in a small space. One that meets the HEPA standard catches 99.97 percent of particles 0.3 microns wide.'],
    ['Carbon', 'Smells are gases, so they slip through the paper. Grains of carbon are full of tiny holes that hold on to some of them until they fill up.'],
    ['Base', 'Dusty air comes in through the slots, all the way round. Leave space on every side.'],
  ],
  wrong: 'If the air does not improve',
  fixes: [
    ['The filter light comes on', 'Vacuum the mesh and look at the paper. If the paper is gray, put in a new filter. Washing ruins paper and carbon.', 4],
    ['The room still smells', 'The carbon is full, or there is too little of it for a strong smell. A new filter helps for a while. Finding the cause helps more.', 5],
    ['It runs all day and the room is still dusty', 'It may be too small for the room. Check its clean air rate (CADR) against the size of the room, shut the door, and pull it away from the curtains.', 6],
  ],
  history: [
    ['1940s', 'Paper from a German gas mask turned out to be very good at stopping smoke. The United States used the idea to catch radioactive dust while building the first atomic bomb.'],
    ['1950s', 'The filter was no longer secret, and it went on sale under the name HEPA.'],
    ['1960s', 'Nuclear plants and factories making electronics began to buy it in large numbers.'],
  ],
  others: 'Some machines charge the dust and collect it on metal plates, with no paper to replace. Those can give off ozone, which hurts your lungs, and the Environmental Protection Agency says to avoid any machine that makes ozone on purpose.',
  sources: [
    ['Environmental Protection Agency: guide to air cleaners in the home', 'https://www.epa.gov/indoor-air-quality-iaq/guide-air-cleaners-home'],
    ['Camfil: history and facts about HEPA filters', 'https://camfil.com/en/insights/life-science-and-healthcare/history-and-facts-about-hepa-filters'],
  ],
};
