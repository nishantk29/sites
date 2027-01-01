// Screens that a script draws, so no HTML file names them. An app that routes in the browser lists them from its own
// data, so a new word or fix is checked without anyone adding it here.
export async function extraPages(app) {
  if (app !== 'sites/phone-help') return [];
  const { WORDS } = await import('../sites/phone-help/public/js/words.js');
  const fixed = ['words', 'subjects', 'shortcuts', 'about', 'privacy', 'ask', 'place', 'told', 'good', 'danger'];
  return [...fixed, ...Object.keys(WORDS).map((id) => `word-${id}`)].map((h) => `/#${h}`);
}
