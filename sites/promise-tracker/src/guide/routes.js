import { renderSettings } from '../render.js';
import { GUIDE_SITE, renderAbout, renderGuideCredits, renderHome, renderPart, renderPolicy } from './render.js';

const TEXT_PAGES = { '/about': renderAbout, '/credits': renderGuideCredits, '/settings': () => renderSettings(GUIDE_SITE) };

/** { body } for a guide page, { to } for an address that moved, or null to let the app carry on. */
export function guideRoute(guide, path) {
  if (path === '/') return { body: renderHome(guide) };
  const bare = path.replace(/\/$/, '');
  if (TEXT_PAGES[bare]) return path.endsWith('/') ? { body: TEXT_PAGES[bare]() } : { to: `${bare}/` };
  const m = /^\/(government|policies)\/([a-z0-9-]+)(\/?)$/.exec(path);
  if (m) {
    const body = (m[1] === 'government' ? renderPart : renderPolicy)(guide, m[2]);
    if (!body) return null;
    return m[3] ? { body } : { to: `${path}/` };
  }
  if (bare === '/methodology' || bare === '/about-the-score' || bare === '/help') return { to: '/about/' };
  // The promise tracker's addresses lead to the policy that covers the same promise.
  const old = /^\/[a-z-]+(?:\/([A-Za-z0-9-]+))?\/?$/.exec(path);
  if (old && guide.people.includes(path.split('/')[1])) {
    const policy = guide.policies.find((p) => p.promises.includes(old[1]));
    return { to: policy && guide.policyPages[policy.id] ? `/policies/${policy.id}/` : '/' };
  }
  return null;
}
