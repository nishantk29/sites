// Sources that cannot be used for auto-rating yet. They make no network calls
// and leave every item that names them unrated, with a note saying what would
// turn them on. Kept here so a criteria entry naming one fails safe, not loudly.

export const DISABLED = {
  'legistar-matter': 'needs a NYC Council Legistar token (free on request from the Council), stored as LEGISTAR_TOKEN',
  gdelt: 'GDELT throttles automated calls too often to rely on; news volume is not evidence of delivery',
  'google-factcheck': 'needs a Google Fact Check Tools API key; fact checks rate claims, not delivery',
  govtrack: 'GovTrack blocks automated calls; use congress-gov-bill instead',
};

export const disabledSource = (name) => async () => ({ ok: false, skipped: true, reason: `source turned off: ${DISABLED[name]}` });
