// The CSP hash of the shared light/dark script (packages/foundation/theme.mjs), for sites whose Content-Security-Policy
// allows only hashed inline scripts. Each Worker pastes the value (a Worker bundle has no business importing node:crypto);
// the root theme test fails when a pasted value drifts from this one.
import { createHash } from 'node:crypto';
import { THEME_SCRIPT } from './theme.mjs';

export const THEME_SCRIPT_HASH = `'sha256-${createHash('sha256').update(THEME_SCRIPT).digest('base64')}'`;
