// The prompt deck. Each line helps a storyteller think of three statements.
// Keep lines short, specific and free of exclamation marks. Ids are built from the category order,
// so add new prompts at the end of a category, not in the middle, to keep saved logs readable.
const DECK = {
  'Childhood': [
    'Something you did before you were ten',
    'A rule you broke as a kid and never admitted',
    'A toy you were far too attached to',
    'Your worst haircut and how it happened',
    'A job you wanted at age eight',
    'Something you were scared of as a child',
    'A school trip that went badly',
    'The first money you ever earned',
    'A food you hated as a kid and love now',
    'A nickname from childhood and where it came from',
  ],
  'Travel': [
    'A place you got lost, and how',
    'A flight, train or bus that went wrong',
    'Something you ate abroad that you still think about',
    'Three phrases you can say in a language you do not speak',
    'The strangest place you have slept',
    'A country you have visited twice',
    'A souvenir you regret buying',
    'A time someone mistook you for a local',
    'A place you would move to tomorrow',
    'A trip you planned perfectly, then ruined',
  ],
  'Food': [
    'A dish you can cook from memory',
    'A food you have eaten on purpose only once',
    'The worst meal you have paid good money for',
    'A food trend you tried and gave up on',
    'A food you swore you hated until you tried it',
    'A recipe that came from a relative',
    'The most food you have eaten in one sitting',
    'Something you put on everything',
    'A drink you ordered by accident',
    'A kitchen disaster you survived',
  ],
  'Work and school': [
    'A job you got fired from, or nearly did',
    'The worst presentation you have given',
    'A class or course you never finished',
    'Something you have pretended to know at work',
    'A teacher who changed your mind about something',
    'Your first paid job',
    'A habit you secretly copied from a colleague',
    'A test you studied for in the wrong way',
    'A meeting you were not supposed to be at',
    'The strangest thing you have kept at your desk',
  ],
  'Weird skills': [
    'A party trick nobody asked you to show',
    'Something you can fix that most people pay someone for',
    'A card trick or magic trick you know',
    'A useless fact you can recite on demand',
    'A way you can fall asleep anywhere',
    'An instrument you can play badly',
    'A sport you are unexpectedly good at',
    'Something you can do with only one hand',
    'A word you can spell that most people get wrong',
    'A skill you taught yourself from a video',
  ],
  'Close calls': [
    'A near miss on the road or on foot',
    'A time you almost missed something big',
    'A moment you nearly got caught out',
    'A storm, flood or fire you came close to',
    'A time a friend stopped you from a bad plan',
    'A phone call that changed your week',
    'A time your luck ran out, then came back',
    'A choice you almost made differently',
    'An animal that came too close',
    'The closest you have come to winning something',
  ],
};

export const CATEGORIES = Object.freeze(Object.keys(DECK));

const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');

// Each prompt: { id, category, text }. Ids never change once a game has been logged.
export const PROMPTS = Object.freeze(
  CATEGORIES.flatMap((category) =>
    DECK[category].map((text, i) => Object.freeze({
      id: `${slug(category)}-${String(i + 1).padStart(2, '0')}`,
      category,
      text,
    }))
  )
);
